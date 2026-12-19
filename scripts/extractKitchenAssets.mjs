import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import * as THREE from 'three';

const require = createRequire(import.meta.url);

const SOURCE_GLB = path.resolve('public/models/kitchen_design_set_v001.glb');
const OUT_DIR = path.resolve('public/models/extracted');
const MANIFEST_OUT = path.resolve('public/models/extracted/manifest.json');

fs.mkdirSync(OUT_DIR, { recursive: true });

// 1. Initialize Node Draco WASM decoder from local three package
const dracoDir = path.resolve('node_modules/three/examples/jsm/libs/draco/gltf');
const dracoCode = fs.readFileSync(path.join(dracoDir, 'draco_decoder.js'), 'utf8');
const wasmBinary = fs.readFileSync(path.join(dracoDir, 'draco_decoder.wasm'));
const loadDraco = new Function('require', '__dirname', `${dracoCode}; return DracoDecoderModule;`);
const DracoDecoderModule = loadDraco(require, dracoDir);
const dracoModule = await DracoDecoderModule({ wasmBinary });

// 2. Parse source GLB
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

// Node world matrix helpers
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

function readUncompressedAccessorFloat(accIdx, worldMat, isNormal = false) {
  const acc = srcJson.accessors[accIdx];
  const bv = srcJson.bufferViews[acc.bufferView];
  const stride = bv.byteStride || (acc.type === 'VEC3' ? 12 : 8);
  const compCount = acc.type === 'VEC3' ? 3 : 2;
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

function readUncompressedIndices(accIdx) {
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

function decodePrimitive(prim, worldMat) {
  const dracoExt = prim.extensions?.KHR_draco_mesh_compression;
  if (!dracoExt) {
    const pos = readUncompressedAccessorFloat(prim.attributes.POSITION, worldMat, false);
    const norm =
      prim.attributes.NORMAL !== undefined
        ? readUncompressedAccessorFloat(prim.attributes.NORMAL, worldMat, true)
        : null;
    const uv =
      prim.attributes.TEXCOORD_0 !== undefined
        ? readUncompressedAccessorFloat(prim.attributes.TEXCOORD_0, null, false)
        : null;
    const indices =
      prim.indices !== undefined ? readUncompressedIndices(prim.indices) : null;
    return { positions: pos, normals: norm, uvs: uv, indices };
  }

  const raw = getSrcBufferViewSlice(dracoExt.bufferView);
  const decoder = new dracoModule.Decoder();
  const dracoBuf = new dracoModule.DecoderBuffer();
  dracoBuf.Init(new Int8Array(raw.buffer, raw.byteOffset, raw.byteLength), raw.byteLength);
  const dMesh = new dracoModule.Mesh();
  const status = decoder.DecodeBufferToMesh(dracoBuf, dMesh);
  if (!status.ok()) {
    dracoModule.destroy(dMesh);
    dracoModule.destroy(dracoBuf);
    dracoModule.destroy(decoder);
    return null;
  }

  const numFaces = dMesh.num_faces();
  const numPts = dMesh.num_points();

  const extractVecAttr = (uniqueId, comps) => {
    if (uniqueId === undefined) return null;
    const attr = decoder.GetAttributeByUniqueId(dMesh, uniqueId);
    if (!attr) return null;
    const arr = new dracoModule.DracoFloat32Array();
    decoder.GetAttributeFloatForAllPoints(dMesh, attr, arr);
    const out = new Float32Array(numPts * comps);
    for (let i = 0; i < numPts * comps; i++) out[i] = arr.GetValue(i);
    dracoModule.destroy(arr);
    return out;
  };

  const positions = extractVecAttr(dracoExt.attributes.POSITION, 3);
  const normals = extractVecAttr(dracoExt.attributes.NORMAL, 3);
  const uvs = extractVecAttr(dracoExt.attributes.TEXCOORD_0, 2);

  const indices = new Uint32Array(numFaces * 3);
  const ia = new dracoModule.DracoInt32Array();
  for (let f = 0; f < numFaces; f++) {
    decoder.GetFaceFromMesh(dMesh, f, ia);
    indices[f * 3] = ia.GetValue(0);
    indices[f * 3 + 1] = ia.GetValue(1);
    indices[f * 3 + 2] = ia.GetValue(2);
  }

  dracoModule.destroy(ia);
  dracoModule.destroy(dMesh);
  dracoModule.destroy(dracoBuf);
  dracoModule.destroy(decoder);

  // Transform to normalized world coordinates
  const v = new THREE.Vector3();
  for (let i = 0; i < positions.length; i += 3) {
    v.set(positions[i], positions[i + 1], positions[i + 2]).applyMatrix4(worldMat);
    positions[i] = v.x;
    positions[i + 1] = v.y;
    positions[i + 2] = v.z;
  }

  if (normals) {
    const nMat = new THREE.Matrix3().getNormalMatrix(worldMat);
    for (let i = 0; i < normals.length; i += 3) {
      v.set(normals[i], normals[i + 1], normals[i + 2]).applyMatrix3(nMat).normalize();
      normals[i] = v.x;
      normals[i + 1] = v.y;
      normals[i + 2] = v.z;
    }
  }

  return { positions, normals, uvs, indices };
}

// 3. Decode all primitives into meter space centered at room bottom-center
const INCH_TO_M = 0.0254;
const globalBox = new THREE.Box3();
const decodedPrims = [];

(srcJson.nodes || []).forEach((node, nIdx) => {
  if (node.mesh === undefined) return;
  const worldMat = getWorldMatrix(nIdx);
  const meshDef = srcJson.meshes[node.mesh];
  (meshDef.primitives || []).forEach((prim) => {
    const dec = decodePrimitive(prim, worldMat);
    if (!dec || !dec.positions || !dec.indices) return;

    for (let i = 0; i < dec.positions.length; i += 3) {
      const x = dec.positions[i] * INCH_TO_M;
      const y = dec.positions[i + 1] * INCH_TO_M;
      const z = dec.positions[i + 2] * INCH_TO_M;
      dec.positions[i] = x;
      dec.positions[i + 1] = y;
      dec.positions[i + 2] = z;
      globalBox.expandByPoint(new THREE.Vector3(x, y, z));
    }

    const matIdx = prim.material ?? 0;
    const matName = srcJson.materials?.[matIdx]?.name || `mat_${matIdx}`;
    decodedPrims.push({
      matIdx,
      matName,
      positions: dec.positions,
      normals: dec.normals,
      uvs: dec.uvs,
      indices: dec.indices,
    });
  });
});

const gCenter = new THREE.Vector3();
globalBox.getCenter(gCenter);
const gMinY = globalBox.min.y;

// Center X/Z and ground Y=0 on all primitives
for (const prim of decodedPrims) {
  for (let i = 0; i < prim.positions.length; i += 3) {
    prim.positions[i] -= gCenter.x;
    prim.positions[i + 1] -= gMinY;
    prim.positions[i + 2] -= gCenter.z;
  }
}

// 4. Split every primitive into connected loose components by rounded 1mm vertex coordinates
const components = [];
for (const prim of decodedPrims) {
  const nVerts = prim.positions.length / 3;
  const keyMap = new Map();
  const vertToCanon = new Int32Array(nVerts);
  let canonCount = 0;

  for (let i = 0; i < nVerts; i++) {
    const k = `${Math.round(prim.positions[i * 3] * 1000)},${Math.round(prim.positions[i * 3 + 1] * 1000)},${Math.round(prim.positions[i * 3 + 2] * 1000)}`;
    let cid = keyMap.get(k);
    if (cid === undefined) {
      cid = canonCount++;
      keyMap.set(k, cid);
    }
    vertToCanon[i] = cid;
  }

  const parent = new Int32Array(canonCount);
  for (let i = 0; i < canonCount; i++) parent[i] = i;
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };

  const triCount = prim.indices.length / 3;
  for (let t = 0; t < triCount; t++) {
    const a = find(vertToCanon[prim.indices[t * 3]]);
    const b = find(vertToCanon[prim.indices[t * 3 + 1]]);
    const c = find(vertToCanon[prim.indices[t * 3 + 2]]);
    if (a !== b) parent[b] = a;
    const fc = find(c);
    const fa = find(a);
    if (fa !== fc) parent[fc] = fa;
  }

  const groups = new Map();
  for (let t = 0; t < triCount; t++) {
    const root = find(vertToCanon[prim.indices[t * 3]]);
    let g = groups.get(root);
    if (!g) {
      g = { box: new THREE.Box3(), tris: [] };
      groups.set(root, g);
    }
    g.tris.push(t);
    for (let k = 0; k < 3; k++) {
      const vi = prim.indices[t * 3 + k];
      g.box.expandByPoint(
        new THREE.Vector3(
          prim.positions[vi * 3],
          prim.positions[vi * 3 + 1],
          prim.positions[vi * 3 + 2]
        )
      );
    }
  }

  for (const [, g] of groups) {
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    g.box.getSize(size);
    g.box.getCenter(center);
    components.push({
      prim,
      box: g.box,
      size,
      center,
      tris: g.tris,
    });
  }
}

console.log(`Decoded ${decodedPrims.length} primitives into ${components.length} loose components.`);

// 5. Sutherland-Hodgman 3D AABB triangle clipping for oversized room-spanning structural carcasses
function clipPolygonAgainstPlane(poly, axis, val, keepGreater) {
  if (poly.length === 0) return [];
  const inside = (v) => (keepGreater ? v.p[axis] >= val - 1e-5 : v.p[axis] <= val + 1e-5);
  const lerpVertex = (a, b) => {
    const da = a.p[axis] - val;
    const db = b.p[axis] - val;
    const denom = da - db;
    const t = Math.abs(denom) < 1e-8 ? 0.5 : Math.max(0, Math.min(1, da / denom));
    const p = [
      a.p[0] + (b.p[0] - a.p[0]) * t,
      a.p[1] + (b.p[1] - a.p[1]) * t,
      a.p[2] + (b.p[2] - a.p[2]) * t,
    ];
    let n = null;
    if (a.n && b.n) {
      const nx = a.n[0] + (b.n[0] - a.n[0]) * t;
      const ny = a.n[1] + (b.n[1] - a.n[1]) * t;
      const nz = a.n[2] + (b.n[2] - a.n[2]) * t;
      const len = Math.hypot(nx, ny, nz) || 1;
      n = [nx / len, ny / len, nz / len];
    }
    let uv = null;
    if (a.uv && b.uv) {
      uv = [a.uv[0] + (b.uv[0] - a.uv[0]) * t, a.uv[1] + (b.uv[1] - a.uv[1]) * t];
    }
    return { p, n, uv };
  };

  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const prev = poly[(i + poly.length - 1) % poly.length];
    const curIn = inside(cur);
    const prevIn = inside(prev);
    if (curIn) {
      if (!prevIn) out.push(lerpVertex(prev, cur));
      out.push(cur);
    } else if (prevIn) {
      out.push(lerpVertex(prev, cur));
    }
  }
  return out;
}

function clipTriangleToAabb(v0, v1, v2, minB, maxB) {
  let poly = [v0, v1, v2];
  for (let axis = 0; axis < 3; axis++) {
    poly = clipPolygonAgainstPlane(poly, axis, minB[axis], true);
    poly = clipPolygonAgainstPlane(poly, axis, maxB[axis], false);
    if (poly.length < 3) return [];
  }
  const tris = [];
  for (let i = 1; i + 1 < poly.length; i++) {
    tris.push([poly[0], poly[i], poly[i + 1]]);
  }
  return tris;
}

function makeVertexFromPrim(prim, vi) {
  return {
    p: [prim.positions[vi * 3], prim.positions[vi * 3 + 1], prim.positions[vi * 3 + 2]],
    n: prim.normals
      ? [prim.normals[vi * 3], prim.normals[vi * 3 + 1], prim.normals[vi * 3 + 2]]
      : null,
    uv: prim.uvs ? [prim.uvs[vi * 2], prim.uvs[vi * 2 + 1]] : null,
  };
}

// 6. Export a list of material buckets to a standalone, self-contained GLB 2.0 binary file
function writeStandaloneGlb(outPath, buckets, yawDeg = 0) {
  const yawRad = THREE.MathUtils.degToRad(yawDeg);
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);

  // Rotate all vertices first to compute exact post-rotation bounding box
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

  const outJson = {
    asset: { version: '2.0', generator: 'Atelier-GLB-Extractor' },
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
    ...(usesWebp
      ? { extensionsUsed: ['EXT_texture_webp'], extensionsRequired: ['EXT_texture_webp'] }
      : {}),
  };

  let jsonBytes = Buffer.from(JSON.stringify(outJson), 'utf8');
  const jsonPad = (4 - (jsonBytes.length % 4)) % 4;
  if (jsonPad > 0) {
    jsonBytes = Buffer.concat([jsonBytes, Buffer.alloc(jsonPad, 0x20)]);
  }

  const totalLength = 12 + 8 + jsonBytes.length + 8 + fullBin.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // glTF
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);

  const jsonHdr = Buffer.alloc(8);
  jsonHdr.writeUInt32LE(jsonBytes.length, 0);
  jsonHdr.writeUInt32LE(0x4e4f534a, 4); // JSON

  const binHdr = Buffer.alloc(8);
  binHdr.writeUInt32LE(fullBin.length, 0);
  binHdr.writeUInt32LE(0x004e4942, 4); // BIN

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

// 7. Define exact spatial extraction specs for appliances, cabinets & styling props
const EXTRACTION_SPECS = [
  {
    id: 'atelier-french-fridge',
    file: 'atelier-french-fridge.glb',
    box: { min: [0.80, 0.0, 0.43], max: [1.50, 1.84, 1.33] },
    yawDeg: 90,
    excludeMats: new Set(['pyvray_00f', 'py0167', 'py0166', '3300k']),
    clipOversizedMats: new Set(),
  },
  {
    id: 'atelier-double-oven-tower',
    file: 'atelier-double-oven-tower.glb',
    box: { min: [0.78, 0.0, -0.22], max: [1.46, 2.38, 0.43] },
    yawDeg: 90,
    excludeMats: new Set(['py0166', 'py0167', '3300k']),
    clipOversizedMats: new Set(['pyvray_00f', 'py0169', 'py0175', 'py0177']),
  },
  {
    id: 'atelier-extractor-hood',
    file: 'atelier-extractor-hood.glb',
    box: { min: [-0.88, 1.50, -1.72], max: [0.22, 2.30, -1.18] },
    yawDeg: 0,
    excludeMats: new Set(['py0177', 'py0167', 'py0166']),
    clipOversizedMats: new Set(),
  },
  {
    id: 'atelier-cooktop-range-base',
    file: 'atelier-cooktop-range-base.glb',
    box: { min: [-0.99, 0.0, -1.72], max: [0.14, 1.05, -1.12] },
    yawDeg: 0,
    excludeMats: new Set(['py0177', 'pyvray_00asdsd054']),
    clipOversizedMats: new Set(['py0167', 'py0166', 'py0169', 'py0175', 'pyvray_00f', 'pym2q11112']),
  },
  {
    id: 'atelier-sink-prep-base',
    file: 'atelier-sink-prep-base.glb',
    box: { min: [-1.88, 0.0, -0.72], max: [-1.27, 1.16, 0.08] },
    yawDeg: -90,
    excludeMats: new Set(['py0177', '3300k']),
    clipOversizedMats: new Set(['py0167', 'py0166', 'py0169', 'py0175', 'pyvray_00f', 'pyvray_00asdsd016']),
  },
  {
    id: 'atelier-drawer-basket-base',
    file: 'atelier-drawer-basket-base.glb',
    box: { min: [-1.88, 0.0, 0.09], max: [-1.27, 0.90, 0.72] },
    yawDeg: -90,
    excludeMats: new Set(['py0177', '3300k']),
    clipOversizedMats: new Set(['py0167', 'py0166', 'py0169', 'py0175', 'pyvray_00f']),
  },
  {
    id: 'atelier-glass-vitrine-upper',
    file: 'atelier-glass-vitrine-upper.glb',
    box: { min: [0.20, 1.48, -1.72], max: [1.06, 2.38, -1.34] },
    yawDeg: 0,
    excludeMats: new Set(['py0167', 'py0166', 'py0177']),
    clipOversizedMats: new Set(['pyvray_00asdsd005']),
  },
  {
    id: 'atelier-countertop-espresso-styling',
    file: 'atelier-countertop-espresso-styling.glb',
    box: { min: [0.21, 0.745, -1.70], max: [0.92, 1.05, -1.40] },
    yawDeg: 0,
    excludeMats: new Set(['py0167', 'py0166', 'py0177', 'py0169', 'py0175', 'pyvray_00f']),
    clipOversizedMats: new Set(),
  },
  {
    id: 'atelier-induction-cookware',
    file: 'atelier-induction-cookware.glb',
    box: { min: [-0.98, 0.748, -1.68], max: [0.14, 1.06, -1.16] },
    yawDeg: 0,
    excludeMats: new Set(['py0167', 'py0166', 'py0169', 'py0175', 'pyvray_00f', 'py0177', 'pyvray_00asdsd054']),
    clipOversizedMats: new Set(),
  },
  {
    id: 'atelier-gooseneck-faucet',
    file: 'atelier-gooseneck-faucet.glb',
    box: { min: [-1.86, 0.745, -0.45], max: [-1.45, 1.15, 0.05] },
    yawDeg: -90,
    excludeMats: new Set(['py0167', 'py0166', 'py0169', 'py0175', 'pyvray_00f', 'py0177', 'pyvray_00asdsd016', '3300k']),
    clipOversizedMats: new Set(),
  },
  {
    id: 'atelier-utensils-spice-caddy',
    file: 'atelier-utensils-spice-caddy.glb',
    box: { min: [-1.82, 0.745, -1.70], max: [-1.08, 1.44, -1.12] },
    yawDeg: 0,
    excludeMats: new Set(['py0167', 'py0166', 'py0169', 'py0175', 'pyvray_00f', 'py0177', '3300k']),
    clipOversizedMats: new Set(),
  },
];

const manifest = {};

for (const spec of EXTRACTION_SPECS) {
  const { min: bMin, max: bMax } = spec.box;
  const zoneW = bMax[0] - bMin[0];
  const zoneH = bMax[1] - bMin[1];
  const zoneD = bMax[2] - bMin[2];
  const bucketMap = new Map();

  const addTri = (matIdx, tri) => {
    let bucket = bucketMap.get(matIdx);
    if (!bucket) {
      bucket = { matIdx, tris: [] };
      bucketMap.set(matIdx, bucket);
    }
    bucket.tris.push(tri);
  };

  for (const comp of components) {
    if (spec.excludeMats.has(comp.prim.matName)) continue;

    const fitsLoose =
      comp.size.x <= zoneW + 0.14 &&
      comp.size.y <= zoneH + 0.14 &&
      comp.size.z <= zoneD + 0.14;

    const centerInZone =
      comp.center.x >= bMin[0] - 0.025 &&
      comp.center.x <= bMax[0] + 0.025 &&
      comp.center.y >= bMin[1] - 0.025 &&
      comp.center.y <= bMax[1] + 0.025 &&
      comp.center.z >= bMin[2] - 0.025 &&
      comp.center.z <= bMax[2] + 0.025;

    if (fitsLoose && centerInZone) {
      for (const tIdx of comp.tris) {
        const i0 = comp.prim.indices[tIdx * 3];
        const i1 = comp.prim.indices[tIdx * 3 + 1];
        const i2 = comp.prim.indices[tIdx * 3 + 2];
        addTri(comp.prim.matIdx, [
          makeVertexFromPrim(comp.prim, i0),
          makeVertexFromPrim(comp.prim, i1),
          makeVertexFromPrim(comp.prim, i2),
        ]);
      }
      continue;
    }

    // Clip oversized structural meshes cleanly against the zone AABB
    const overlaps =
      comp.box.max.x >= bMin[0] &&
      comp.box.min.x <= bMax[0] &&
      comp.box.max.y >= bMin[1] &&
      comp.box.min.y <= bMax[1] &&
      comp.box.max.z >= bMin[2] &&
      comp.box.min.z <= bMax[2];

    if (overlaps && spec.clipOversizedMats.has(comp.prim.matName)) {
      for (const tIdx of comp.tris) {
        const v0 = makeVertexFromPrim(comp.prim, comp.prim.indices[tIdx * 3]);
        const v1 = makeVertexFromPrim(comp.prim, comp.prim.indices[tIdx * 3 + 1]);
        const v2 = makeVertexFromPrim(comp.prim, comp.prim.indices[tIdx * 3 + 2]);
        const clipped = clipTriangleToAabb(v0, v1, v2, bMin, bMax);
        for (const cTri of clipped) addTri(comp.prim.matIdx, cTri);
      }
    }
  }

  const outFile = path.join(OUT_DIR, spec.file);
  const stats = writeStandaloneGlb(outFile, [...bucketMap.values()], spec.yawDeg);
  manifest[spec.id] = {
    url: `/models/extracted/${spec.file}`,
    ...stats,
  };
  console.log(`Extracted ${spec.file}:`, stats);
}

fs.writeFileSync(MANIFEST_OUT, JSON.stringify(manifest, null, 2));
console.log('Saved extraction manifest to', MANIFEST_OUT);
