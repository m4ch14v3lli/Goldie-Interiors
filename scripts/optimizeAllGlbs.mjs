import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, draco, prune, simplify, weld } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import { MeshoptSimplifier } from 'meshoptimizer';

await MeshoptSimplifier.ready;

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
      if (idx) {
        tris += Math.floor(idx.getCount() / 3);
      } else {
        const pos = prim.getAttribute('POSITION');
        if (pos) tris += Math.floor(pos.getCount() / 3);
      }
    }
  }
  return tris;
}

function transcodeImageToWebP(buf, maxDim, quality) {
  try {
    return execFileSync(
      'convert',
      ['-', '-resize', `${maxDim}x${maxDim}>`, '-quality', String(quality), 'webp:-'],
      { input: buf, maxBuffer: 64 * 1024 * 1024 }
    );
  } catch (err) {
    console.warn('ImageMagick WebP transcode failed, keeping original buffer:', err?.message);
    return null;
  }
}

async function optimizeGlbFile(filePath, targetMaxTris = 28000, skipAlreadyTextured = false) {
  const beforeBytes = (await fs.stat(filePath)).size;
  const doc = await io.read(filePath);
  const beforeTris = getMeshTriCount(doc);

  // Strip unused specularGlossinessTexture (Three.js custom loader only uses diffuseTexture)
  for (const mat of doc.getRoot().listMaterials()) {
    const sg = mat.getExtension('KHR_materials_pbrSpecularGlossiness');
    if (sg && typeof sg.setSpecularGlossinessTexture === 'function') {
      sg.setSpecularGlossinessTexture(null);
    }
  }

  await doc.transform(dedup(), prune());

  const primaryTexSet = new Set();
  for (const mat of doc.getRoot().listMaterials()) {
    const bc = mat.getBaseColorTexture();
    if (bc) primaryTexSet.add(bc);
    const sg = mat.getExtension('KHR_materials_pbrSpecularGlossiness');
    if (sg && typeof sg.getDiffuseTexture === 'function') {
      const df = sg.getDiffuseTexture();
      if (df) primaryTexSet.add(df);
    }
  }

  const textures = doc.getRoot().listTextures();
  if (textures.length > 0) {
    doc.createExtension(EXTTextureWebP).setRequired(false);
    for (const tex of textures) {
      const img = tex.getImage();
      if (!img) continue;
      const isPrimary = primaryTexSet.has(tex);
      const maxDim = isPrimary ? 512 : 256;
      const quality = isPrimary ? 82 : 70;
      const curMime = tex.getMimeType();
      if (!skipAlreadyTextured && (curMime !== 'image/webp' || img.byteLength > 45 * 1024)) {
        const webpBuf = transcodeImageToWebP(Buffer.from(img), maxDim, quality);
        if (webpBuf && webpBuf.length < img.byteLength) {
          tex.setImage(new Uint8Array(webpBuf));
          tex.setMimeType('image/webp');
        }
      }
    }
  }

  const transforms = [weld({ tolerance: 0.0002 })];
  if (beforeTris > targetMaxTris) {
    const ratio = Math.max(0.18, targetMaxTris / beforeTris);
    transforms.push(
      simplify({
        simplifier: MeshoptSimplifier,
        ratio,
        error: 0.02,
        lockBorder: false,
      })
    );
  }
  transforms.push(dedup(), prune(), draco());

  await doc.transform(...transforms);

  const glbBytes = await io.writeBinary(doc);
  if (glbBytes.byteLength < 12 || Buffer.from(glbBytes.subarray(0, 4)).toString('ascii') !== 'glTF') {
    throw new Error(`Invalid binary GLB header generated for ${path.basename(filePath)}`);
  }

  const verifyDoc = await io.readBinary(glbBytes);
  const afterTris = getMeshTriCount(verifyDoc);

  await fs.writeFile(filePath, glbBytes);
  return {
    file: path.basename(filePath),
    beforeKB: Math.round(beforeBytes / 1024),
    afterKB: Math.round(glbBytes.byteLength / 1024),
    beforeTris,
    afterTris,
  };
}

const extractedDir = path.resolve('public/models/extracted');
const chairFiles = [
  'public/models/eames_chair.glb',
  'public/models/elegant_chair.glb',
  'public/models/taburete_stool.glb',
  'public/models/vitra_eames_plastic_chair.glb',
].map((p) => path.resolve(p));

// First finalize the 4 standalone chairs back into binary GLBs from their external assets, then clean stray files
for (const cp of chairFiles) {
  const doc = await io.read(cp);
  const glbBytes = await io.writeBinary(doc);
  await fs.writeFile(cp, glbBytes);
}
for (const f of await fs.readdir(path.resolve('public/models'))) {
  if (f.endsWith('.bin') || f.endsWith('.webp')) {
    await fs.unlink(path.join(path.resolve('public/models'), f));
  }
}

const extractedEntries = (await fs.readdir(extractedDir))
  .filter((f) => f.endsWith('.glb'))
  .sort()
  .map((f) => path.join(extractedDir, f));

const results = [];
for (const fp of [...extractedEntries, ...chairFiles]) {
  try {
    const isSims = path.basename(fp).startsWith('sims4-');
    const r = await optimizeGlbFile(fp, isSims ? 30000 : 28000, false);
    results.push(r);
    console.log(
      `✓ ${r.file}: ${r.beforeKB}KB -> ${r.afterKB}KB (${Math.round((1 - r.afterKB / Math.max(1, r.beforeKB)) * 100)}% saved), tris ${r.beforeTris} -> ${r.afterTris}`
    );
  } catch (err) {
    console.error(`✗ ${path.basename(fp)} failed:`, err);
    process.exitCode = 1;
  }
}

// Update manifest.json (object keyed by model id)
const manifestPath = path.join(extractedDir, 'manifest.json');
const manifestRaw = await fs.readFile(manifestPath, 'utf8');
const manifest = JSON.parse(manifestRaw);
const byUrl = new Map(results.map((r) => [`/models/extracted/${r.file}`, r]));
for (const [key, entry] of Object.entries(manifest)) {
  if (!entry || typeof entry !== 'object') continue;
  const res = byUrl.get(entry.url);
  if (res) {
    const st = await fs.stat(path.join(extractedDir, res.file));
    entry.bytes = st.size;
    entry.triCount = res.afterTris;
  }
}
await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

const totalBefore = results.reduce((s, r) => s + r.beforeKB, 0);
const totalAfter = results.reduce((s, r) => s + r.afterKB, 0);
console.log(`\nTOTAL OPTIMIZED: ${totalBefore}KB -> ${totalAfter}KB (${(totalBefore / Math.max(1, totalAfter)).toFixed(1)}x smaller!)`);
