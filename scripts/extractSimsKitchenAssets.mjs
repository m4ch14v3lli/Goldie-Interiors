import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

const SOURCE_GLB = path.resolve('low_poly_kitchen_assets_-_the_sims_4_style.glb');
const OUT_DIR = path.resolve('public/models/extracted');
const MANIFEST_PATH = path.resolve('public/models/extracted/manifest.json');

fs.mkdirSync(OUT_DIR, { recursive: true });

// 1. Parse source GLB
const srcBuf = fs.readFileSync(SOURCE_GLB);
const jsonLen = srcBuf.readUInt32LE(12);
const srcJson = JSON.parse(srcBuf.subarray(20, 20 + jsonLen).toString('utf8'));
const binHeaderOffset = 20 + jsonLen;
const binLen = srcBuf.readUInt32LE(binHeaderOffset);
const srcBin = srcBuf.subarray(binHeaderOffset + 8, binHeaderOffset + 8 + binLen);

function getSrcBufferViewSlice(bvIdx) {
  const bv = srcJson.bufferViews[bvIdx];
  const offset = bv.byteOffset || 0;
  return srcBin.subarray(offset, offset + bv.byteLength);
}

// 2. Node world matrix helpers (static rest pose without skeletal animation)
const parentMap = new Map();
(srcJson.nodes || []).forEach((node, idx) => {
  (node.children || []).forEach((childIdx) => parentMap.set(childIdx, idx));
});

function getLocalMatrix(node) {
  const m = new THREE.Matrix4();
  if (node.matrix) {
    m.fromArray(node.matrix);
  } else {
    const t = node.translation ? new THREE.Vector3(...node.translation) : new THREE.Vector3();
    const q = node.rotation ? new THREE.Quaternion(...node.rotation) : new THREE.Quaternion();
    const s = node.scale ? new THREE.Vector3(...node.scale) : new THREE.Vector3(1, 1, 1);
    m.compose(t, q, s);
  }
  return m;
}

function getWorldMatrix(nodeIdx) {
  const chain = [];
  let cur = nodeIdx;
  while (cur !== undefined) {
    chain.push(cur);
    cur = parentMap.get(cur);
  }
  const m = new THREE.Matrix4();
  for (let i = chain.length - 1; i >= 0; i--) {
    m.multiply(getLocalMatrix(srcJson.nodes[chain[i]]));
  }
  return m;
}

function readAccessorFloat(accIdx, worldMat, isNormal = false) {
  const acc = srcJson.accessors[accIdx];
  const bv = srcJson.bufferViews[acc.bufferView];
  const compCount = acc.type === 'VEC3' ? 3 : 2;
  const stride = bv.byteStride || compCount * 4;
  const baseOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const out = new Float32Array(acc.count * compCount);
  const v = new THREE.Vector3();
  const normalMat = isNormal && worldMat ? new THREE.Matrix3().getNormalMatrix(worldMat) : null;

  for (let i = 0; i < acc.count; i++) {
    const off = baseOffset + i * stride;
    if (compCount === 3) {
      const x = srcBin.readFloatLE(off);
      const y = srcBin.readFloatLE(off + 4);
      const z = srcBin.readFloatLE(off + 8);
      if (isNormal && normalMat) {
        v.set(x, y, z).applyMatrix3(normalMat).normalize();
      } else if (worldMat) {
        v.set(x, y, z).applyMatrix4(worldMat);
      } else {
        v.set(x, y, z);
      }
      out[i * 3] = v.x;
      out[i * 3 + 1] = v.y;
      out[i * 3 + 2] = v.z;
    } else {
      out[i * 2] = srcBin.readFloatLE(off);
      out[i * 2 + 1] = srcBin.readFloatLE(off + 4);
    }
  }
  return out;
}

function readIndices(accIdx, vertexCount) {
  if (accIdx === undefined) {
    const seq = new Uint32Array(vertexCount);
    for (let i = 0; i < vertexCount; i++) seq[i] = i;
    return seq;
  }
  const acc = srcJson.accessors[accIdx];
  const bv = srcJson.bufferViews[acc.bufferView];
  const baseOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const out = new Uint32Array(acc.count);
  for (let i = 0; i < acc.count; i++) {
    if (acc.componentType === 5123) {
      out[i] = srcBin.readUInt16LE(baseOffset + i * 2);
    } else if (acc.componentType === 5125) {
      out[i] = srcBin.readUInt32LE(baseOffset + i * 4);
    } else {
      out[i] = srcBin.readUInt8(baseOffset + i);
    }
  }
  return out;
}

function buildBucketsForNodes(nodeIndices) {
  const bucketMap = new Map();

  for (const nIdx of nodeIndices) {
    const node = srcJson.nodes[nIdx];
    if (!node || node.mesh === undefined) continue;
    const worldMat = getWorldMatrix(nIdx);
    const meshDef = srcJson.meshes[node.mesh];

    for (const prim of meshDef.primitives || []) {
      const matIdx = prim.material ?? 0;
      const matName = srcJson.materials?.[matIdx]?.name || `mat_${matIdx}`;
      if (matName === 'Drop_Shadows') continue;

      const positions = readAccessorFloat(prim.attributes.POSITION, worldMat, false);
      const normals =
        prim.attributes.NORMAL !== undefined
          ? readAccessorFloat(prim.attributes.NORMAL, worldMat, true)
          : null;
      const uvs =
        prim.attributes.TEXCOORD_0 !== undefined
          ? readAccessorFloat(prim.attributes.TEXCOORD_0, null, false)
          : null;
      const indices = readIndices(prim.indices, positions.length / 3);

      let bucket = bucketMap.get(matIdx);
      if (!bucket) {
        bucket = { matIdx, tris: [] };
        bucketMap.set(matIdx, bucket);
      }

      for (let t = 0; t + 2 < indices.length; t += 3) {
        const tri = [indices[t], indices[t + 1], indices[t + 2]].map((vi) => ({
          p: [positions[vi * 3], positions[vi * 3 + 1], positions[vi * 3 + 2]],
          n: normals ? [normals[vi * 3], normals[vi * 3 + 1], normals[vi * 3 + 2]] : null,
          uv: uvs ? [uvs[vi * 2], uvs[vi * 2 + 1]] : null,
        }));
        bucket.tris.push(tri);
      }
    }
  }

  return [...bucketMap.values()];
}

function writeStandaloneGlb(outPath, buckets, yawDeg = 0) {
  const yawRad = THREE.MathUtils.degToRad(yawDeg);
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);

  const rotPos = (p) => [p[0] * cosY + p[2] * sinY, p[1], -p[0] * sinY + p[2] * cosY];
  const rotNorm = (n) => [n[0] * cosY + n[2] * sinY, n[1], -n[0] * sinY + n[2] * cosY];

  const bbox = new THREE.Box3();
  const rotatedBuckets = [];
  for (const bucket of buckets) {
    if (bucket.tris.length === 0) continue;
    const tris = bucket.tris.map((tri) =>
      tri.map((v) => {
        const rp = rotPos(v.p);
        bbox.expandByPoint(new THREE.Vector3(rp[0], rp[1], rp[2]));
        return {
          p: rp,
          n: v.n ? rotNorm(v.n) : null,
          uv: v.uv,
        };
      })
    );
    rotatedBuckets.push({ matIdx: bucket.matIdx, tris });
  }

  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  bbox.getCenter(center);
  bbox.getSize(size);
  const minY = bbox.min.y;

  // Center X/Z at 0 and ground Y=0
  for (const bucket of rotatedBuckets) {
    for (const tri of bucket.tris) {
      for (const v of tri) {
        v.p[0] -= center.x;
        v.p[1] -= minY;
        v.p[2] -= center.z;
      }
    }
  }

  // Remap materials -> textures -> samplers -> images
  const usedMatIndices = [...new Set(rotatedBuckets.map((b) => b.matIdx))];
  const matRemap = new Map();
  const outMaterials = [];
  const texRemap = new Map();
  const outTextures = [];
  const samplerRemap = new Map();
  const outSamplers = [];
  const imgRemap = new Map();
  const outImages = [];
  let usesWebp = false;
  let usesSpecGloss = false;

  const ensureImage = (srcImgIdx) => {
    if (srcImgIdx === undefined) return undefined;
    if (imgRemap.has(srcImgIdx)) return imgRemap.get(srcImgIdx);
    const srcImg = srcJson.images[srcImgIdx];
    const newIdx = outImages.length;
    imgRemap.set(srcImgIdx, newIdx);
    outImages.push({ ...srcImg });
    return newIdx;
  };

  const ensureSampler = (srcSamplerIdx) => {
    if (srcSamplerIdx === undefined) return undefined;
    if (samplerRemap.has(srcSamplerIdx)) return samplerRemap.get(srcSamplerIdx);
    const srcSampler = srcJson.samplers[srcSamplerIdx];
    const newIdx = outSamplers.length;
    samplerRemap.set(srcSamplerIdx, newIdx);
    outSamplers.push({ ...srcSampler });
    return newIdx;
  };

  const ensureTexture = (srcTexIdx) => {
    if (srcTexIdx === undefined) return undefined;
    if (texRemap.has(srcTexIdx)) return texRemap.get(srcTexIdx);
    const srcTex = structuredClone(srcJson.textures[srcTexIdx]);
    if (srcTex.source !== undefined) srcTex.source = ensureImage(srcTex.source);
    if (srcTex.sampler !== undefined) srcTex.sampler = ensureSampler(srcTex.sampler);
    if (srcTex.extensions?.EXT_texture_webp?.source !== undefined) {
      usesWebp = true;
      srcTex.extensions.EXT_texture_webp.source = ensureImage(
        srcTex.extensions.EXT_texture_webp.source
      );
    }
    const newIdx = outTextures.length;
    texRemap.set(srcTexIdx, newIdx);
    outTextures.push(srcTex);
    return newIdx;
  };

  const remapTextureRefs = (obj) => {
    if (!obj || typeof obj !== 'object') return;
    if (Array.isArray(obj)) {
      obj.forEach(remapTextureRefs);
      return;
    }
    for (const [k, val] of Object.entries(obj)) {
      if (val && typeof val === 'object') {
        if ('index' in val && typeof val.index === 'number' && k.toLowerCase().includes('texture')) {
          val.index = ensureTexture(val.index);
        } else {
          remapTextureRefs(val);
        }
      }
    }
  };

  for (const srcMatIdx of usedMatIndices) {
    const matClone = structuredClone(srcJson.materials[srcMatIdx]);
    if (matClone.extensions?.KHR_materials_pbrSpecularGlossiness) {
      usesSpecGloss = true;
    }
    remapTextureRefs(matClone);
    matRemap.set(srcMatIdx, outMaterials.length);
    outMaterials.push(matClone);
  }

  // Build binary buffer chunks (images first, then vertex buffers)
  const binChunks = [];
  let byteLength = 0;
  const outBufferViews = [];
  const outAccessors = [];

  const appendBufferView = (bufSlice, target) => {
    const pad = (4 - (byteLength % 4)) % 4;
    if (pad > 0) {
      binChunks.push(Buffer.alloc(pad));
      byteLength += pad;
    }
    const bvIdx = outBufferViews.length;
    const bv = {
      buffer: 0,
      byteOffset: byteLength,
      byteLength: bufSlice.byteLength,
    };
    if (target !== undefined) bv.target = target;
    outBufferViews.push(bv);
    binChunks.push(bufSlice);
    byteLength += bufSlice.byteLength;
    return bvIdx;
  };

  for (const img of outImages) {
    if (img.bufferView !== undefined) {
      const slice = Buffer.from(getSrcBufferViewSlice(img.bufferView));
      img.bufferView = appendBufferView(slice);
    }
  }

  const outPrimitives = [];
  for (const bucket of rotatedBuckets) {
    const hasNormal = bucket.tris.every((tri) => tri.every((v) => v.n !== null));
    const hasUv = bucket.tris.every((tri) => tri.every((v) => v.uv !== null));

    const uniqueVerts = [];
    const vertLookup = new Map();
    const idxArr = new Uint32Array(bucket.tris.length * 3);
    const minP = [Infinity, Infinity, Infinity];
    const maxP = [-Infinity, -Infinity, -Infinity];

    const q = (val) => Math.round(val * 10000);
    let idxCursor = 0;

    for (const tri of bucket.tris) {
      for (const v of tri) {
        const key = `${q(v.p[0])},${q(v.p[1])},${q(v.p[2])}|${
          v.n ? `${q(v.n[0])},${q(v.n[1])},${q(v.n[2])}` : ''
        }|${v.uv ? `${q(v.uv[0])},${q(v.uv[1])}` : ''}`;

        let vi = vertLookup.get(key);
        if (vi === undefined) {
          vi = uniqueVerts.length;
          vertLookup.set(key, vi);
          uniqueVerts.push(v);
          for (let a = 0; a < 3; a++) {
            if (v.p[a] < minP[a]) minP[a] = v.p[a];
            if (v.p[a] > maxP[a]) maxP[a] = v.p[a];
          }
        }
        idxArr[idxCursor++] = vi;
      }
    }

    const vCount = uniqueVerts.length;
    const posArr = new Float32Array(vCount * 3);
    const normArr = hasNormal ? new Float32Array(vCount * 3) : null;
    const uvArr = hasUv ? new Float32Array(vCount * 2) : null;

    for (let vi = 0; vi < vCount; vi++) {
      const v = uniqueVerts[vi];
      posArr[vi * 3] = v.p[0];
      posArr[vi * 3 + 1] = v.p[1];
      posArr[vi * 3 + 2] = v.p[2];
      if (normArr && v.n) {
        normArr[vi * 3] = v.n[0];
        normArr[vi * 3 + 1] = v.n[1];
        normArr[vi * 3 + 2] = v.n[2];
      }
      if (uvArr && v.uv) {
        uvArr[vi * 2] = v.uv[0];
        uvArr[vi * 2 + 1] = v.uv[1];
      }
    }

    const posBv = appendBufferView(
      Buffer.from(posArr.buffer, posArr.byteOffset, posArr.byteLength),
      34962
    );
    const posAcc = outAccessors.length;
    outAccessors.push({
      bufferView: posBv,
      componentType: 5126,
      count: vCount,
      type: 'VEC3',
      min: minP,
      max: maxP,
    });

    const attributes = { POSITION: posAcc };

    if (normArr) {
      const normBv = appendBufferView(
        Buffer.from(normArr.buffer, normArr.byteOffset, normArr.byteLength),
        34962
      );
      const normAcc = outAccessors.length;
      outAccessors.push({
        bufferView: normBv,
        componentType: 5126,
        count: vCount,
        type: 'VEC3',
      });
      attributes.NORMAL = normAcc;
    }

    if (uvArr) {
      const uvBv = appendBufferView(
        Buffer.from(uvArr.buffer, uvArr.byteOffset, uvArr.byteLength),
        34962
      );
      const uvAcc = outAccessors.length;
      outAccessors.push({
        bufferView: uvBv,
        componentType: 5126,
        count: vCount,
        type: 'VEC2',
      });
      attributes.TEXCOORD_0 = uvAcc;
    }

    const useUint16 = vCount <= 65535;
    const finalIdx = useUint16 ? new Uint16Array(idxArr) : idxArr;
    const idxBv = appendBufferView(
      Buffer.from(finalIdx.buffer, finalIdx.byteOffset, finalIdx.byteLength),
      34963
    );
    const idxAcc = outAccessors.length;
    outAccessors.push({
      bufferView: idxBv,
      componentType: useUint16 ? 5123 : 5125,
      count: finalIdx.length,
      type: 'SCALAR',
    });

    outPrimitives.push({
      attributes,
      indices: idxAcc,
      material: matRemap.get(bucket.matIdx),
    });
  }

  const binPad = (4 - (byteLength % 4)) % 4;
  if (binPad > 0) {
    binChunks.push(Buffer.alloc(binPad));
    byteLength += binPad;
  }
  const fullBin = Buffer.concat(binChunks);

  const extensionsUsed = [];
  const extensionsRequired = [];
  if (usesWebp) {
    extensionsUsed.push('EXT_texture_webp');
    extensionsRequired.push('EXT_texture_webp');
  }
  if (usesSpecGloss) {
    extensionsUsed.push('KHR_materials_pbrSpecularGlossiness');
    extensionsRequired.push('KHR_materials_pbrSpecularGlossiness');
  }

  const outJson = {
    asset: { version: '2.0', generator: 'Sims4-GLB-Extractor' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: path.basename(outPath, '.glb') }],
    meshes: [{ name: path.basename(outPath, '.glb'), primitives: outPrimitives }],
    materials: outMaterials,
    accessors: outAccessors,
    bufferViews: outBufferViews,
    buffers: [{ byteLength: fullBin.byteLength }],
    ...(outTextures.length > 0 ? { textures: outTextures } : {}),
    ...(outSamplers.length > 0 ? { samplers: outSamplers } : {}),
    ...(outImages.length > 0 ? { images: outImages } : {}),
    ...(extensionsUsed.length > 0 ? { extensionsUsed, extensionsRequired } : {}),
  };

  let jsonBytes = Buffer.from(JSON.stringify(outJson), 'utf8');
  const jsonPad = (4 - (jsonBytes.length % 4)) % 4;
  if (jsonPad > 0) {
    jsonBytes = Buffer.concat([jsonBytes, Buffer.alloc(jsonPad, 0x20)]);
  }

  const totalLength = 12 + 8 + jsonBytes.length + 8 + fullBin.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);

  const jsonHdr = Buffer.alloc(8);
  jsonHdr.writeUInt32LE(jsonBytes.length, 0);
  jsonHdr.writeUInt32LE(0x4e4f534a, 4);

  const binHdr = Buffer.alloc(8);
  binHdr.writeUInt32LE(fullBin.length, 0);
  binHdr.writeUInt32LE(0x004e4942, 4);

  const glbBuffer = Buffer.concat([header, jsonHdr, jsonBytes, binHdr, fullBin]);
  fs.writeFileSync(outPath, glbBuffer);

  return {
    bytes: glbBuffer.length,
    triCount: rotatedBuckets.reduce((s, b) => s + b.tris.length, 0),
    widthM: Number(size.x.toFixed(2)),
    heightM: Number(size.y.toFixed(2)),
    depthM: Number(size.z.toFixed(2)),
  };
}

// 3. Extract modular Stylized Kitchen Assets
const SIMS_SPECS = [
  {
    id: 'sims4-smart-fridge',
    file: 'sims4-smart-fridge.glb',
    nodes: [20, 32, 164],
    yawDeg: 0,
  },
  {
    id: 'sims4-countertop-microwave',
    file: 'sims4-countertop-microwave.glb',
    nodes: [14, 16],
    yawDeg: 0,
  },
  {
    id: 'sims4-range-stove',
    file: 'sims4-range-stove.glb',
    nodes: [56, 58],
    yawDeg: 0,
  },
  {
    id: 'sims4-sink-cabinet',
    file: 'sims4-sink-cabinet.glb',
    nodes: [130],
    yawDeg: 0,
  },
  {
    id: 'sims4-base-counter',
    file: 'sims4-base-counter.glb',
    nodes: [146, 156],
    yawDeg: 0,
  },
  {
    id: 'sims4-waterfall-counter',
    file: 'sims4-waterfall-counter.glb',
    nodes: [108, 124],
    yawDeg: 180,
  },
  {
    id: 'sims4-wall-cabinet',
    file: 'sims4-wall-cabinet.glb',
    nodes: [38],
    yawDeg: 0,
  },
  {
    id: 'sims4-bridge-cabinet',
    file: 'sims4-bridge-cabinet.glb',
    nodes: [82],
    yawDeg: 0,
  },
  {
    id: 'sims4-tall-hutch-cabinet',
    file: 'sims4-tall-hutch-cabinet.glb',
    nodes: [146, 156, 84],
    yawDeg: 0,
  },
];

let existingManifest = {};
if (fs.existsSync(MANIFEST_PATH)) {
  try {
    existingManifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  } catch {
    existingManifest = {};
  }
}

for (const spec of SIMS_SPECS) {
  const buckets = buildBucketsForNodes(spec.nodes);
  const outFile = path.join(OUT_DIR, spec.file);
  const stats = writeStandaloneGlb(outFile, buckets, spec.yawDeg);
  existingManifest[spec.id] = {
    url: `/models/extracted/${spec.file}`,
    ...stats,
  };
  console.log(`Extracted ${spec.file}:`, stats);
}

fs.writeFileSync(MANIFEST_PATH, JSON.stringify(existingManifest, null, 2));
console.log('Updated extraction manifest at', MANIFEST_PATH);
