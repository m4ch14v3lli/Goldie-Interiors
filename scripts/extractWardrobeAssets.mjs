import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, draco, prune, simplify, weld } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';

const SOURCE_GLB = path.resolve(
  'optimized-557952ad-22b0-41c1-a9b9-e680a681146e-wardrobe.glb'
);
const OUT_DIR = path.resolve('public/models/extracted');
const MANIFEST_PATH = path.resolve('public/models/extracted/manifest.json');

const INCH_TO_M = 0.0254;

// Node indices correspond 1:1 with source GLB json.nodes[] (0 = Sketchfab_model, 1 = group, 2..142 = meshes).
// All wireframe edge nodes (edge_color000255) are automatically skipped.
const PARTS = [
  {
    name: 'wardrobe-hanging-shirts',
    nodes: Array.from({ length: 20 }, (_, i) => 9 + i), // 9..28
    targetTris: 26000,
    maxTexDim: 512,
  },
  {
    name: 'wardrobe-hanging-coats',
    nodes: [45, 46, 47, 69, 80, 81, 90, 91, 92, 93, 94, 95, 96, 97, 98],
    targetTris: 30000,
    maxTexDim: 512,
  },
  {
    name: 'wardrobe-hanging-suits-long',
    nodes: [31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 65, 67],
    targetTris: 34000,
    maxTexDim: 512,
  },
  {
    name: 'wardrobe-folded-knitwear',
    nodes: [129, 132, 133, 134, 135, 136, 140],
    targetTris: 22000,
    maxTexDim: 512,
  },
  {
    name: 'wardrobe-folded-drawer-stack',
    nodes: [51, 52, 70, 71, 72, 73],
    targetTris: 20000,
    maxTexDim: 512,
  },
  {
    name: 'wardrobe-boxes-and-bags',
    nodes: [121, 122, 124, 125, 126, 127, 128], // skips edge node 123
    targetTris: 16000,
    maxTexDim: 512,
  },
  {
    name: 'wardrobe-top-hatboxes',
    nodes: [3, 4, 5, 6, 7, 29],
    targetTris: 14000,
    maxTexDim: 512,
  },
  {
    name: 'wardrobe-woven-basket',
    nodes: [8, 30],
    targetTris: 12000,
    maxTexDim: 512,
  },
  {
    name: 'wardrobe-top-storage-box',
    nodes: [137, 141],
    targetTris: 8000,
    maxTexDim: 512,
  },
  {
    name: 'wardrobe-boutique-floral',
    nodes: [101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 113, 116, 117, 118, 119, 120],
    targetTris: 20000,
    maxTexDim: 512,
  },
];

await MeshoptSimplifier.ready;
await fs.mkdir(OUT_DIR, { recursive: true });

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.decoder': await draco3d.createDecoderModule(),
    'draco3d.encoder': await draco3d.createEncoderModule(),
  });

function getMeshTriCount(doc) {
  let tris = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices();
      if (idx) tris += Math.floor(idx.getCount() / 3);
      else {
        const pos = prim.getAttribute('POSITION');
        if (pos) tris += Math.floor(pos.getCount() / 3);
      }
    }
  }
  return tris;
}

function resizeWebP(buf, maxDim = 512, quality = 80) {
  try {
    return execFileSync(
      'convert',
      ['-', '-resize', `${maxDim}x${maxDim}>`, '-quality', String(quality), 'webp:-'],
      { input: buf, maxBuffer: 64 * 1024 * 1024 }
    );
  } catch {
    return null;
  }
}

async function main() {
  console.log('Reading source wardrobe GLB once...');
  const srcBytes = await fs.readFile(SOURCE_GLB);
  const srcDoc = await io.readBinary(srcBytes);
  const srcRootNodes = srcDoc.getRoot().listNodes();
  console.log(`Source loaded: ${srcRootNodes.length} nodes, ${getMeshTriCount(srcDoc)} tris`);

  // Bake root transform from node 0 (Z-up -> Y-up) + inch -> meter scale
  const rootRot = srcRootNodes[0]?.getRotation?.() || [0, 0, 0, 1];
  const worldMat = new THREE.Matrix4().compose(
    new THREE.Vector3(0, 0, 0),
    new THREE.Quaternion(rootRot[0], rootRot[1], rootRot[2], rootRot[3]),
    new THREE.Vector3(INCH_TO_M, INCH_TO_M, INCH_TO_M)
  );
  const normalMat = new THREE.Matrix3().getNormalMatrix(worldMat);

  let manifest = {};
  try {
    manifest = JSON.parse(await fs.readFile(MANIFEST_PATH, 'utf8'));
  } catch {
    manifest = {};
  }

  for (const part of PARTS) {
    const t0 = Date.now();
    // Re-read from in-memory buffer so every part gets an isolated clean graph
    const doc = await io.readBinary(srcBytes);
    const root = doc.getRoot();
    const nodes = root.listNodes();
    const scene = root.getDefaultScene() || root.listScenes()[0];
    const keepSet = new Set(part.nodes);

    // Collect kept mesh nodes and detach from parent so node 0 rotation is baked cleanly
    const keptNodes = [];
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (!keepSet.has(i)) continue;
      const mesh = node.getMesh();
      if (!mesh) continue;
      // Drop line primitives or SketchUp wireframe edge materials
      for (const prim of [...mesh.listPrimitives()]) {
        const matName = prim.getMaterial()?.getName() || '';
        const mode = prim.getMode();
        if (mode !== 4 || matName === 'edge_color000255') {
          prim.dispose();
        }
      }
      if (mesh.listPrimitives().length === 0) continue;
      keptNodes.push(node);
    }

    // Bake worldMat into kept primitives & compute bounding box
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    const tmp = new THREE.Vector3();
    const touchedPos = new Set();
    const touchedNorm = new Set();

    for (const node of keptNodes) {
      const mesh = node.getMesh();
      for (const prim of mesh.listPrimitives()) {
        const pos = prim.getAttribute('POSITION');
        if (pos && !touchedPos.has(pos)) {
          touchedPos.add(pos);
          const arr = pos.getArray();
          const out = new Float32Array(arr.length);
          for (let k = 0; k < pos.getCount(); k++) {
            tmp.set(arr[k * 3], arr[k * 3 + 1], arr[k * 3 + 2]).applyMatrix4(worldMat);
            out[k * 3] = tmp.x;
            out[k * 3 + 1] = tmp.y;
            out[k * 3 + 2] = tmp.z;
            if (tmp.x < min[0]) min[0] = tmp.x;
            if (tmp.y < min[1]) min[1] = tmp.y;
            if (tmp.z < min[2]) min[2] = tmp.z;
            if (tmp.x > max[0]) max[0] = tmp.x;
            if (tmp.y > max[1]) max[1] = tmp.y;
            if (tmp.z > max[2]) max[2] = tmp.z;
          }
          pos.setArray(out);
        }
        const norm = prim.getAttribute('NORMAL');
        if (norm && !touchedNorm.has(norm)) {
          touchedNorm.add(norm);
          const arr = norm.getArray();
          const out = new Float32Array(arr.length);
          for (let k = 0; k < norm.getCount(); k++) {
            tmp.set(arr[k * 3], arr[k * 3 + 1], arr[k * 3 + 2]).applyMatrix3(normalMat).normalize();
            out[k * 3] = tmp.x;
            out[k * 3 + 1] = tmp.y;
            out[k * 3 + 2] = tmp.z;
          }
          norm.setArray(out);
        }
      }
    }

    const cx = (min[0] + max[0]) / 2;
    const minY = min[1];
    const cz = (min[2] + max[2]) / 2;

    // Ground bottom-center at (0, 0, 0)
    for (const pos of touchedPos) {
      const arr = pos.getArray();
      for (let k = 0; k < pos.getCount(); k++) {
        arr[k * 3] -= cx;
        arr[k * 3 + 1] -= minY;
        arr[k * 3 + 2] -= cz;
      }
      pos.setArray(arr);
    }

    // Re-attach ONLY kept nodes directly under scene with identity transforms
    for (const child of [...scene.listChildren()]) {
      scene.removeChild(child);
    }
    for (const node of keptNodes) {
      node.setTranslation([0, 0, 0]);
      node.setRotation([0, 0, 0, 1]);
      node.setScale([1, 1, 1]);
      scene.addChild(node);
    }

    // Prune unused nodes, meshes, materials, and textures
    await doc.transform(dedup(), prune());

    // Resize textures gently to keep downloads instant
    const textures = root.listTextures();
    if (textures.length > 0) {
      doc.createExtension(EXTTextureWebP).setRequired(false);
      for (const tex of textures) {
        const img = tex.getImage();
        if (!img) continue;
        if (img.byteLength > 40 * 1024) {
          const webp = resizeWebP(Buffer.from(img), part.maxTexDim, 80);
          if (webp && webp.length < img.byteLength) {
            tex.setImage(new Uint8Array(webp));
            tex.setMimeType('image/webp');
          }
        }
      }
    }

    // Make materials doubleSided where alphaMode === BLEND (e.g., open garment hems, petals)
    for (const mat of root.listMaterials()) {
      if (mat.getAlphaMode() === 'BLEND') {
        mat.setDoubleSided(true);
      }
    }

    const beforeTris = getMeshTriCount(doc);
    const transforms = [weld({ tolerance: 0.0005 })];
    if (beforeTris > part.targetTris) {
      const ratio = Math.max(0.025, part.targetTris / beforeTris);
      transforms.push(
        simplify({
          simplifier: MeshoptSimplifier,
          ratio,
          error: 0.025,
          lockBorder: false,
        })
      );
    }
    transforms.push(dedup(), prune(), draco());
    await doc.transform(...transforms);

    const outPath = path.join(OUT_DIR, `${part.name}.glb`);
    const outBytes = await io.writeBinary(doc);
    await fs.writeFile(outPath, outBytes);

    const verifyDoc = await io.readBinary(outBytes);
    const afterTris = getMeshTriCount(verifyDoc);
    const widthM = +(max[0] - min[0]).toFixed(2);
    const heightM = +(max[1] - min[1]).toFixed(2);
    const depthM = +(max[2] - min[2]).toFixed(2);

    manifest[part.name] = {
      url: `/models/extracted/${part.name}.glb`,
      bytes: outBytes.byteLength,
      triCount: afterTris,
      widthM,
      heightM,
      depthM,
    };

    console.log(
      `✓ ${part.name}.glb | ${(outBytes.byteLength / 1024).toFixed(0)} KB | ${beforeTris} -> ${afterTris} tris | ${widthM}x${heightM}x${depthM}m | ${Date.now() - t0}ms`
    );
  }

  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
  console.log('Updated manifest.json successfully.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
