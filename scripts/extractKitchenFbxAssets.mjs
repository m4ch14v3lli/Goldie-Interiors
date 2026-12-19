import fs from 'node:fs/promises';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, draco, prune } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

// Minimal stubs so Three.js FBXLoader parses binary FBX cleanly in Node.js
globalThis.window = { innerWidth: 1280, innerHeight: 720 };
THREE.TextureLoader.prototype.load = () => new THREE.Texture();

const SOURCE_FBX = path.resolve('Kitchen.fbx');
const OUT_DIR = path.resolve('public/models/extracted');
const MANIFEST_PATH = path.resolve('public/models/extracted/manifest.json');

await MeshoptSimplifier.ready;
await fs.mkdir(OUT_DIR, { recursive: true });

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.decoder': await draco3d.createDecoderModule(),
    'draco3d.encoder': await draco3d.createEncoderModule(),
  });

/**
 * Calibrated PBR material palette for Kitchen.fbx parts (since source FBX had external
 * Windows texture links that were not embedded).
 */
function resolvePbrStyle(matName, partName) {
  const n = (matName || '').toLowerCase();

  // Glass / clear carafe
  if (n.includes('glass')) {
    return { color: [0.85, 0.91, 0.93, 0.36], metalness: 0.05, roughness: 0.08, alphaMode: 'BLEND', doubleSided: true };
  }
  // Fridge
  if (n === 'fridge') {
    return { color: [0.16, 0.17, 0.19, 1], metalness: 0.72, roughness: 0.28 };
  }
  if (n.includes('water dispense')) {
    return { color: [0.06, 0.06, 0.07, 1], metalness: 0.45, roughness: 0.38 };
  }
  if (n === 'metal') {
    return { color: [0.76, 0.77, 0.79, 1], metalness: 0.92, roughness: 0.22 };
  }
  if (n === 'material.006') {
    return { color: [0.05, 0.05, 0.06, 1], metalness: 0.15, roughness: 0.28 };
  }
  if (n === 'material.007') {
    return { color: [0.22, 0.23, 0.25, 1], metalness: 0.65, roughness: 0.32 };
  }
  if (n === 'material.008') {
    return { color: [0.85, 0.72, 0.22, 1], metalness: 0.85, roughness: 0.24 };
  }

  // Stand mixer cluster
  if (n === 'material.009') {
    return { color: [0.68, 0.08, 0.08, 1], metalness: 0.12, roughness: 0.28 }; // brand badge red
  }
  if (n === 'material.021') {
    return { color: [0.86, 0.86, 0.88, 1], metalness: 0.9, roughness: 0.18 }; // stainless bowl / chrome
  }
  if (n === 'material.025' || n === 'material.033' || n === 'material.034') {
    return { color: [0.06, 0.06, 0.07, 1], metalness: 0.2, roughness: 0.38 }; // dark trim/knobs
  }
  if (n === 'material.028' || n === 'material.031') {
    return { color: [0.78, 0.8, 0.82, 1], metalness: 0.88, roughness: 0.2 }; // brushed chrome
  }
  if (n === '__default' || !n) {
    if (partName === 'kfbx-stand-mixer') {
      return { color: [0.82, 0.16, 0.16, 1], metalness: 0.25, roughness: 0.22 }; // iconic enamel red stand mixer body
    }
    return { color: [0.76, 0.76, 0.78, 1], metalness: 0.15, roughness: 0.42 };
  }

  // Tea set & ceramic plate stack
  if (n === 'tea_set_01') {
    return { color: [0.94, 0.92, 0.88, 1], metalness: 0.04, roughness: 0.18 };
  }
  if (n === 'material.036') {
    return { color: [0.92, 0.91, 0.88, 1], metalness: 0.03, roughness: 0.22 };
  }

  // Espresso cups & saucers
  if (n === 'material.010') {
    return { color: [0.12, 0.12, 0.13, 1], metalness: 0.08, roughness: 0.32 }; // matte charcoal saucer
  }
  if (n === 'material.011') {
    return { color: [0.93, 0.91, 0.87, 1], metalness: 0.04, roughness: 0.2 }; // cream ceramic cup
  }

  // Spice canisters & storage jars
  if (n === 'material.012' || n === 'material.013' || n === 'material.015') {
    return { color: [0.46, 0.31, 0.19, 1], metalness: 0.02, roughness: 0.62 }; // warm walnut lid
  }
  if (n === 'material.014') {
    return { color: [0.84, 0.88, 0.89, 0.45], metalness: 0.05, roughness: 0.1, alphaMode: 'BLEND', doubleSided: true }; // glass jar body
  }
  if (n === 'material.016' || n === 'material.017') {
    return { color: [0.94, 0.93, 0.9, 1], metalness: 0.02, roughness: 0.22 }; // white ceramic jar
  }
  if (n === 'material.018') {
    return { color: [0.11, 0.09, 0.08, 1], metalness: 0.06, roughness: 0.4 }; // espresso dark lid
  }

  // Blender / carafe
  if (n === 'material.020') {
    return { color: [0.14, 0.15, 0.17, 1], metalness: 0.65, roughness: 0.24 };
  }

  // Cooktop & pot
  if (n === 'material.037') {
    return { color: [0.04, 0.04, 0.05, 1], metalness: 0.35, roughness: 0.14 }; // sleek black glass hob
  }
  if (n === 'material.038') {
    return { color: [0.76, 0.77, 0.79, 1], metalness: 0.9, roughness: 0.22 }; // brushed stainless pot
  }
  if (n === 'material.039') {
    return { color: [0.08, 0.08, 0.09, 1], metalness: 0.12, roughness: 0.42 }; // pot handle
  }

  // Potted plants
  if (n === 'potted_plant_02_pot') {
    if (partName === 'kfbx-potted-plant') {
      return { color: [0.69, 0.45, 0.32, 1], metalness: 0.0, roughness: 0.78 }; // warm terracotta
    }
    return { color: [0.22, 0.16, 0.11, 1], metalness: 0.0, roughness: 0.95 };
  }
  if (n === 'potted_plant_02_leaves' || n === 'pottedplant_04') {
    return { color: [0.18, 0.36, 0.17, 1], metalness: 0.0, roughness: 0.56, doubleSided: true };
  }

  // Fruit & vegetables
  if (n === 'red pepper') {
    return { color: [0.78, 0.1, 0.08, 1], metalness: 0.0, roughness: 0.24 };
  }
  if (n === 'yellow pepper') {
    return { color: [0.92, 0.72, 0.1, 1], metalness: 0.0, roughness: 0.25 };
  }
  if (n === 'green pepper') {
    return { color: [0.14, 0.44, 0.14, 1], metalness: 0.0, roughness: 0.28 };
  }
  if (n === 'apple' || n === 'apple.001') {
    return { color: [0.72, 0.14, 0.12, 1], metalness: 0.0, roughness: 0.26 };
  }
  if (n === 'material.019' || n === 'material.035') {
    return { color: [0.3, 0.2, 0.1, 1], metalness: 0.0, roughness: 0.78 };
  }

  return { color: [0.78, 0.78, 0.8, 1], metalness: 0.1, roughness: 0.45 };
}

function getDocTris(doc) {
  let tris = 0;
  for (const m of doc.getRoot().listMeshes()) {
    for (const p of m.listPrimitives()) {
      const idx = p.getIndices();
      if (idx) tris += Math.floor(idx.getCount() / 3);
      else tris += Math.floor((p.getAttribute('POSITION')?.getCount() || 0) / 3);
    }
  }
  return tris;
}

function simplifyAndCompact(posArr, normArr, idxArr, targetTris) {
  const curTris = Math.floor(idxArr.length / 3);
  if (curTris <= targetTris * 1.15) return { posArr, normArr, idxArr };
  const targetIdxCount = Math.max(3, Math.floor(targetTris) * 3);
  const [newIdx] = MeshoptSimplifier.simplifySloppy(
    idxArr,
    posArr,
    3,
    null,
    targetIdxCount,
    0.04
  );
  if (!newIdx || newIdx.length < 3 || newIdx.length >= idxArr.length) {
    return { posArr, normArr, idxArr };
  }
  const [remap, uniqueVerts] = MeshoptSimplifier.compactMesh(newIdx);
  const outPos = new Float32Array(uniqueVerts * 3);
  const outNorm = normArr ? new Float32Array(uniqueVerts * 3) : null;
  for (let oldV = 0; oldV < remap.length; oldV++) {
    const nv = remap[oldV];
    if (nv === 0xffffffff) continue;
    outPos[nv * 3] = posArr[oldV * 3];
    outPos[nv * 3 + 1] = posArr[oldV * 3 + 1];
    outPos[nv * 3 + 2] = posArr[oldV * 3 + 2];
    if (outNorm && normArr) {
      outNorm[nv * 3] = normArr[oldV * 3];
      outNorm[nv * 3 + 1] = normArr[oldV * 3 + 1];
      outNorm[nv * 3 + 2] = normArr[oldV * 3 + 2];
    }
  }
  return { posArr: outPos, normArr: outNorm, idxArr: new Uint32Array(newIdx) };
}

function extractMeshGroups(mesh) {
  const geom = mesh.geometry;
  const posAttr = geom.attributes.position;
  if (!posAttr || posAttr.count === 0) return [];
  const normAttr = geom.attributes.normal;
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  const worldMat = mesh.matrixWorld;
  const normalMat = new THREE.Matrix3().getNormalMatrix(worldMat);

  const indexArr = geom.index
    ? Array.from(geom.index.array)
    : Array.from({ length: posAttr.count }, (_, i) => i);

  const groups =
    geom.groups && geom.groups.length > 0
      ? geom.groups
      : [{ start: 0, count: indexArr.length, materialIndex: 0 }];

  const v = new THREE.Vector3();
  const results = [];

  for (const grp of groups) {
    const mat = mats[grp.materialIndex ?? 0] || mats[0];
    const matName = mat?.name || '__DEFAULT';
    const rawIndices = indexArr.slice(grp.start, grp.start + grp.count);
    if (rawIndices.length < 3) continue;

    // Remap subset of vertices referenced by this material group
    const vertMap = new Map();
    const outPos = [];
    const outNorm = normAttr ? [] : null;
    const outIdx = new Uint32Array(rawIndices.length);

    for (let i = 0; i < rawIndices.length; i++) {
      const oldV = rawIndices[i];
      let nv = vertMap.get(oldV);
      if (nv === undefined) {
        nv = vertMap.size;
        vertMap.set(oldV, nv);
        v.fromBufferAttribute(posAttr, oldV).applyMatrix4(worldMat);
        outPos.push(v.x, v.y, v.z);
        if (outNorm && normAttr) {
          v.fromBufferAttribute(normAttr, oldV).applyMatrix3(normalMat).normalize();
          outNorm.push(v.x, v.y, v.z);
        }
      }
      outIdx[i] = nv;
    }

    results.push({
      meshName: mesh.name,
      matName,
      pos: new Float32Array(outPos),
      norm: outNorm ? new Float32Array(outNorm) : null,
      idx: outIdx,
    });
  }

  return results;
}

const PART_SPECS = [
  {
    name: 'kfbx-stand-mixer',
    targetTris: 26000,
    maxHeightM: 0.36,
    filter: (m, c) =>
      c.x > -220 && c.x < -190 && c.y > 100 && c.y < 160 && !/(apple|pepper)/i.test(m.name),
  },
  {
    name: 'kfbx-tea-set',
    targetTris: 22000,
    maxHeightM: 0.22,
    filter: (m) => m.name.startsWith('tea_set_01'),
  },
  {
    name: 'kfbx-fruit-bowl',
    targetTris: 28000,
    maxHeightM: 0.22,
    filter: (m, c) => m.name === 'Cylinder084' || (/(apple|pepper)/i.test(m.name) && c.x < -225),
  },
  {
    name: 'kfbx-espresso-cup-trio',
    targetTris: 20000,
    maxHeightM: 0.11,
    filter: (m) => /^Cylinder0(26|27|28|29|30|31)$/.test(m.name),
  },
  {
    name: 'kfbx-canister-set',
    targetTris: 18000,
    maxHeightM: 0.24,
    filter: (m) => /^Cylinder0(32|40|41)$/.test(m.name),
  },
  {
    name: 'kfbx-plate-stack',
    targetTris: 16000,
    maxHeightM: 0.18,
    filter: (m) => /^Cylinder0(8[6-9]|9[0-5])$/.test(m.name),
  },
  {
    name: 'kfbx-potted-plant',
    targetTris: 24000,
    maxHeightM: 0.34,
    filter: (m) => m.name.startsWith('potted_plant_02'),
  },
  {
    name: 'kfbx-carafe-blender',
    targetTris: 14000,
    maxHeightM: 0.38,
    filter: (m) => m.name === 'Cylinder045',
  },
  {
    name: 'kfbx-cooktop-pot',
    targetTris: 8000,
    maxHeightM: 0.24,
    filter: (m) => m.name === 'Cylinder096' || m.name === 'Cylinder097',
  },
  {
    name: 'kfbx-fridge-dispenser',
    targetTris: 10000,
    maxHeightM: 2.08,
    filter: (m) => m.name === 'Cube002',
  },
];

async function main() {
  console.log('Parsing Kitchen.fbx...');
  const raw = await fs.readFile(SOURCE_FBX);
  const group = new FBXLoader().parse(
    raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
    ''
  );
  group.updateMatrixWorld(true);

  const allMeshes = [];
  const tmpBox = new THREE.Box3();
  group.traverse((obj) => {
    if (!obj.isMesh) return;
    tmpBox.setFromObject(obj);
    const ctr = new THREE.Vector3();
    tmpBox.getCenter(ctr);
    allMeshes.push({ mesh: obj, center: ctr });
  });
  console.log(`Loaded ${allMeshes.length} meshes from Kitchen.fbx`);

  let manifest = {};
  try {
    manifest = JSON.parse(await fs.readFile(MANIFEST_PATH, 'utf8'));
  } catch {
    manifest = {};
  }

  for (const spec of PART_SPECS) {
    const t0 = Date.now();
    const matched = allMeshes.filter(({ mesh, center }) => spec.filter(mesh, center));
    if (matched.length === 0) {
      console.warn(`⚠ No meshes matched for ${spec.name}`);
      continue;
    }

    // Collect geometry primitives grouped by material
    const buckets = new Map();
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    let rawTris = 0;

    for (const { mesh } of matched) {
      const subPrims = extractMeshGroups(mesh);
      for (const sp of subPrims) {
        const key =
          spec.name === 'kfbx-potted-plant' && sp.meshName === 'potted_plant_02_dirt'
            ? 'potted_plant_02_dirt'
            : spec.name === 'kfbx-fruit-bowl' && sp.meshName.includes('green_apple') && sp.matName === 'apple.001'
            ? 'green_apple_skin'
            : sp.matName;
        let b = buckets.get(key);
        if (!b) {
          b = { matKey: key, pos: [], norm: [], idx: [], vertBase: 0, hasNorm: true };
          buckets.set(key, b);
        }
        const pCount = sp.pos.length / 3;
        for (let i = 0; i < pCount; i++) {
          const x = sp.pos[i * 3];
          const y = sp.pos[i * 3 + 1];
          const z = sp.pos[i * 3 + 2];
          if (x < min[0]) min[0] = x;
          if (y < min[1]) min[1] = y;
          if (z < min[2]) min[2] = z;
          if (x > max[0]) max[0] = x;
          if (y > max[1]) max[1] = y;
          if (z > max[2]) max[2] = z;
          b.pos.push(x, y, z);
        }
        if (sp.norm) {
          for (let i = 0; i < sp.norm.length; i++) b.norm.push(sp.norm[i]);
        } else {
          b.hasNorm = false;
        }
        for (let i = 0; i < sp.idx.length; i++) {
          b.idx.push(sp.idx[i] + b.vertBase);
        }
        b.vertBase += pCount;
        rawTris += Math.floor(sp.idx.length / 3);
      }
    }

    const sizeX = max[0] - min[0];
    const sizeY = max[1] - min[1];
    const sizeZ = max[2] - min[2];
    const scale = sizeY > 1e-4 ? spec.maxHeightM / sizeY : 0.01;
    const cx = (min[0] + max[0]) / 2;
    const minY = min[1];
    const cz = (min[2] + max[2]) / 2;

    const doc = new Document();
    const buf = doc.createBuffer();
    const scene = doc.createScene(spec.name);
    const gltfMesh = doc.createMesh(spec.name);
    const node = doc.createNode(spec.name).setMesh(gltfMesh);
    scene.addChild(node);

    for (const b of buckets.values()) {
      const posArr = new Float32Array(b.pos.length);
      for (let i = 0; i < b.pos.length; i += 3) {
        posArr[i] = (b.pos[i] - cx) * scale;
        posArr[i + 1] = (b.pos[i + 1] - minY) * scale;
        posArr[i + 2] = (b.pos[i + 2] - cz) * scale;
      }
      const normArr = b.hasNorm && b.norm.length === b.pos.length ? new Float32Array(b.norm) : null;
      const idxArr = new Uint32Array(b.idx);

      const pTris = Math.floor(idxArr.length / 3);
      const bucketTarget = Math.max(400, Math.round((pTris / Math.max(1, rawTris)) * spec.targetTris));
      const { posArr: sPos, normArr: sNorm, idxArr: sIdx } = simplifyAndCompact(
        posArr,
        normArr,
        idxArr,
        bucketTarget
      );

      let style = resolvePbrStyle(b.matKey, spec.name);
      if (b.matKey === 'potted_plant_02_dirt') {
        style = { color: [0.22, 0.16, 0.11, 1], metalness: 0.0, roughness: 0.96 };
      } else if (b.matKey === 'green_apple_skin') {
        style = { color: [0.32, 0.62, 0.16, 1], metalness: 0.0, roughness: 0.25 };
      }

      const mat = doc
        .createMaterial(b.matKey)
        .setBaseColorFactor(style.color)
        .setMetallicFactor(style.metalness)
        .setRoughnessFactor(style.roughness);
      if (style.alphaMode) mat.setAlphaMode(style.alphaMode);
      if (style.doubleSided) mat.setDoubleSided(true);

      const prim = doc
        .createPrimitive()
        .setMaterial(mat)
        .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(sPos).setBuffer(buf))
        .setIndices(doc.createAccessor().setType('SCALAR').setArray(sIdx).setBuffer(buf));
      if (sNorm) {
        prim.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(sNorm).setBuffer(buf));
      }
      gltfMesh.addPrimitive(prim);
    }

    await doc.transform(dedup(), prune(), draco());
    const outPath = path.join(OUT_DIR, `${spec.name}.glb`);
    const outBytes = await io.writeBinary(doc);
    await fs.writeFile(outPath, outBytes);

    const afterTris = getDocTris(await io.readBinary(outBytes));
    const widthM = +(sizeX * scale).toFixed(2);
    const heightM = +(sizeY * scale).toFixed(2);
    const depthM = +(sizeZ * scale).toFixed(2);

    manifest[spec.name] = {
      url: `/models/extracted/${spec.name}.glb`,
      bytes: outBytes.byteLength,
      triCount: afterTris,
      widthM,
      heightM,
      depthM,
    };

    console.log(
      `✓ ${spec.name}.glb | ${(outBytes.byteLength / 1024).toFixed(0)} KB | ${rawTris} -> ${afterTris} tris | ${widthM}x${heightM}x${depthM}m | ${Date.now() - t0}ms`
    );
  }

  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
  console.log('Updated manifest.json successfully.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
