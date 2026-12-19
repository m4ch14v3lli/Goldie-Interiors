import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ResolvedHandleSpec } from '../data/handles';
import { SceneMaterialBank } from './materials';

export interface HandleGeometryBank {
  build: (isVertical: boolean, targetWidth?: number) => THREE.Object3D;
}

export function createHandleGeometryBank(
  spec: ResolvedHandleSpec,
  mats: SceneMaterialBank,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): HandleGeometryBank {
  // Pre-build shared base micro-geometries lazily or up front for the active handle silhouette only
  const { shape, backplate, detail } = spec;

  const isMetalBody = !spec.isGlass;
  const collarMat = spec.isGlass || spec.isCeramic ? mats.hardwareCollar : mats.hardware;

  // Common reusable primitives
  let barBodyH: THREE.BufferGeometry | null = null;
  let barBodyV: THREE.BufferGeometry | null = null;
  let barBladeH: THREE.BufferGeometry | null = null;
  let barBladeV: THREE.BufferGeometry | null = null;
  let postGeo: THREE.BufferGeometry | null = null;
  let collarRingGeo: THREE.BufferGeometry | null = null;
  let ribRingGeo: THREE.BufferGeometry | null = null;
  let flaredFootGeo: THREE.BufferGeometry | null = null;
  let backplateLongH: THREE.BufferGeometry | null = null;
  let backplateLongV: THREE.BufferGeometry | null = null;
  let backplateSquare: THREE.BufferGeometry | null = null;
  let knobLatheGeo: THREE.BufferGeometry | null = null;
  let knobGlassGeo: THREE.BufferGeometry | null = null;
  let knobGlassCollarGeo: THREE.BufferGeometry | null = null;
  let knobReedGeo: THREE.BufferGeometry | null = null;
  let knobBackplateLong: THREE.BufferGeometry | null = null;
  let bowTubeH: THREE.BufferGeometry | null = null;
  let bowTubeV: THREE.BufferGeometry | null = null;
  let bowFlangeGeo: THREE.BufferGeometry | null = null;
  let cupShellGeo: THREE.BufferGeometry | null = null;
  let cupFlangeGeo: THREE.BufferGeometry | null = null;
  let cupRivetGeo: THREE.BufferGeometry | null = null;
  let cupDecoRibGeo: THREE.BufferGeometry | null = null;
  let cupVertRibGeo: THREE.BufferGeometry | null = null;
  let pullTopGeo: THREE.BufferGeometry | null = null;
  let pullFrontGeo: THREE.BufferGeometry | null = null;
  let pullLipGeo: THREE.BufferGeometry | null = null;
  let eclipseDiscGeo: THREE.BufferGeometry | null = null;
  let eclipseSpineGeo: THREE.BufferGeometry | null = null;
  let eclipseRibGeo: THREE.BufferGeometry | null = null;
  let tBarCrossGeo: THREE.BufferGeometry | null = null;
  let tBarStemGeo: THREE.BufferGeometry | null = null;

  const initBarGeos = () => {
    postGeo = trackGeo(new THREE.CylinderGeometry(0.0046, 0.0052, 0.026, 12));
    postGeo.rotateX(Math.PI / 2);

    if (detail === 'blade') {
      barBladeH = trackGeo(new RoundedBoxGeometry(0.168, 0.011, 0.008, 2, 0.002));
      barBladeV = trackGeo(new RoundedBoxGeometry(0.011, 0.184, 0.008, 2, 0.002));
    } else {
      barBodyH = trackGeo(new THREE.CylinderGeometry(0.0062, 0.0062, 0.166, 16));
      barBodyH.rotateZ(Math.PI / 2);
      barBodyV = trackGeo(new THREE.CylinderGeometry(0.0062, 0.0062, 0.184, 16));
    }

    if (detail === 'ribbed') {
      ribRingGeo = trackGeo(new THREE.TorusGeometry(0.0065, 0.001, 6, 16));
      collarRingGeo = trackGeo(new THREE.CylinderGeometry(0.0082, 0.0082, 0.007, 14));
    } else if (detail === 'flared') {
      collarRingGeo = trackGeo(new THREE.CylinderGeometry(0.0084, 0.0084, 0.006, 14));
      flaredFootGeo = trackGeo(new THREE.CylinderGeometry(0.0062, 0.0115, 0.0065, 16));
      flaredFootGeo.rotateX(Math.PI / 2);
    } else {
      collarRingGeo = trackGeo(new THREE.CylinderGeometry(0.0076, 0.0076, 0.0045, 12));
    }

    if (backplate === 'long') {
      backplateLongH = trackGeo(new RoundedBoxGeometry(0.206, 0.024, 0.0038, 2, 0.0018));
      backplateLongV = trackGeo(new RoundedBoxGeometry(0.024, 0.224, 0.0038, 2, 0.0018));
    } else if (backplate === 'square') {
      backplateSquare = trackGeo(new RoundedBoxGeometry(0.023, 0.023, 0.0038, 2, 0.0015));
    }
  };

  const initBowGeos = () => {
    const curveH = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.072, 0, 0.004),
      new THREE.Vector3(-0.056, 0, 0.021),
      new THREE.Vector3(0, 0, 0.03),
      new THREE.Vector3(0.056, 0, 0.021),
      new THREE.Vector3(0.072, 0, 0.004),
    ]);
    bowTubeH = trackGeo(new THREE.TubeGeometry(curveH, 24, 0.0056, 12, false));

    const curveV = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.078, 0.004),
      new THREE.Vector3(0, -0.06, 0.021),
      new THREE.Vector3(0, 0, 0.03),
      new THREE.Vector3(0, 0.06, 0.021),
      new THREE.Vector3(0, 0.078, 0.004),
    ]);
    bowTubeV = trackGeo(new THREE.TubeGeometry(curveV, 24, 0.0056, 12, false));

    bowFlangeGeo = trackGeo(new THREE.CylinderGeometry(0.0085, 0.0105, 0.008, 16));
    bowFlangeGeo.rotateX(Math.PI / 2);
  };

  const initCupGeos = () => {
    // Authentic half-dome bin pull opening downward
    const shell = new THREE.SphereGeometry(0.039, 20, 12, 0, Math.PI, 0, Math.PI * 0.56);
    shell.scale(1.25, 0.92, 0.62);
    cupShellGeo = trackGeo(shell);

    const flangeShape = new THREE.Shape();
    flangeShape.moveTo(-0.054, 0.002);
    flangeShape.lineTo(0.054, 0.002);
    flangeShape.absarc(0, 0.002, 0.054, 0, Math.PI, false);
    flangeShape.closePath();
    const flange = new THREE.ExtrudeGeometry(flangeShape, {
      depth: 0.0036,
      bevelEnabled: true,
      bevelThickness: 0.0012,
      bevelSize: 0.0012,
      bevelSegments: 2,
      curveSegments: 18,
    });
    flange.scale(1, 0.72, 1);
    cupFlangeGeo = trackGeo(flange);

    cupRivetGeo = trackGeo(new THREE.CylinderGeometry(0.0028, 0.0032, 0.0024, 10));
    cupRivetGeo.rotateX(Math.PI / 2);

    if (detail === 'deco') {
      cupDecoRibGeo = trackGeo(new RoundedBoxGeometry(0.088, 0.0035, 0.004, 1, 0.0012));
    } else if (detail === 'ribbed') {
      cupVertRibGeo = trackGeo(new THREE.CylinderGeometry(0.0018, 0.0018, 0.022, 8));
    }
  };

  const initPullGeos = () => {
    pullTopGeo = trackGeo(new RoundedBoxGeometry(0.148, 0.0036, 0.018, 1, 0.001));
    pullFrontGeo = trackGeo(new RoundedBoxGeometry(0.148, 0.014, 0.0036, 2, 0.001));
    pullLipGeo = trackGeo(new RoundedBoxGeometry(0.148, 0.0045, 0.016, 2, 0.0015));
  };

  const initEclipseGeos = () => {
    const halfShape = new THREE.Shape();
    halfShape.absarc(0, 0, 0.044, Math.PI * 0.5, Math.PI * 1.5, false);
    halfShape.closePath();
    eclipseDiscGeo = trackGeo(
      new THREE.ExtrudeGeometry(halfShape, {
        depth: 0.007,
        bevelEnabled: true,
        bevelThickness: 0.002,
        bevelSize: 0.0018,
        bevelSegments: 2,
        curveSegments: 20,
      })
    );
    eclipseSpineGeo = trackGeo(new RoundedBoxGeometry(0.006, 0.088, 0.018, 1, 0.0015));
    if (detail === 'ribbed') {
      eclipseRibGeo = trackGeo(new THREE.CylinderGeometry(0.0016, 0.0016, 0.016, 8));
      eclipseRibGeo.rotateZ(Math.PI / 2);
    }
  };

  const initKnobGeos = () => {
    if (detail === 'glass') {
      knobGlassGeo = trackGeo(new THREE.IcosahedronGeometry(0.0175, 1));
      knobGlassCollarGeo = trackGeo(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0, 0),
            new THREE.Vector2(0.0125, 0),
            new THREE.Vector2(0.011, 0.004),
            new THREE.Vector2(0.0068, 0.008),
            new THREE.Vector2(0.0088, 0.015),
            new THREE.Vector2(0.0108, 0.0175),
            new THREE.Vector2(0, 0.0175),
          ],
          18
        )
      );
      knobGlassCollarGeo.rotateX(Math.PI / 2);
    } else {
      const pts =
        detail === 'oak'
          ? [
              new THREE.Vector2(0, 0),
              new THREE.Vector2(0.0095, 0),
              new THREE.Vector2(0.0082, 0.008),
              new THREE.Vector2(0.0165, 0.014),
              new THREE.Vector2(0.0178, 0.022),
              new THREE.Vector2(0.0145, 0.028),
              new THREE.Vector2(0.006, 0.0305),
              new THREE.Vector2(0, 0.031),
            ]
          : detail === 'ceramic'
          ? [
              new THREE.Vector2(0, 0.008),
              new THREE.Vector2(0.0085, 0.0085),
              new THREE.Vector2(0.0155, 0.013),
              new THREE.Vector2(0.0172, 0.020),
              new THREE.Vector2(0.0145, 0.026),
              new THREE.Vector2(0.007, 0.0295),
              new THREE.Vector2(0, 0.0305),
            ]
          : [
              new THREE.Vector2(0, 0),
              new THREE.Vector2(0.0125, 0),
              new THREE.Vector2(0.0105, 0.0038),
              new THREE.Vector2(0.0056, 0.009),
              new THREE.Vector2(0.0058, 0.0165),
              new THREE.Vector2(0.0155, 0.0205),
              new THREE.Vector2(0.0165, 0.0265),
              new THREE.Vector2(0.014, 0.0295),
              new THREE.Vector2(0.006, 0.0305),
              new THREE.Vector2(0, 0.0305),
            ];
      knobLatheGeo = trackGeo(new THREE.LatheGeometry(pts, 22));
      knobLatheGeo.rotateX(Math.PI / 2);

      if (detail === 'ceramic') {
        knobGlassCollarGeo = trackGeo(
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0, 0),
              new THREE.Vector2(0.0115, 0),
              new THREE.Vector2(0.0095, 0.0035),
              new THREE.Vector2(0.0062, 0.008),
              new THREE.Vector2(0.0088, 0.009),
              new THREE.Vector2(0, 0.009),
            ],
            16
          )
        );
        knobGlassCollarGeo.rotateX(Math.PI / 2);
      }

      if (detail === 'reeded') {
        knobReedGeo = trackGeo(new THREE.CylinderGeometry(0.0014, 0.0014, 0.0075, 6));
        knobReedGeo.rotateX(Math.PI / 2);
      }
    }

    if (backplate === 'long') {
      knobBackplateLong = trackGeo(new RoundedBoxGeometry(0.028, 0.088, 0.0038, 2, 0.0018));
    } else if (backplate === 'square') {
      backplateSquare = trackGeo(new RoundedBoxGeometry(0.036, 0.036, 0.0038, 2, 0.0018));
    }
  };

  const initTBarGeos = () => {
    tBarCrossGeo = trackGeo(new THREE.CylinderGeometry(0.0056, 0.0056, 0.062, 16));
    tBarCrossGeo.rotateZ(Math.PI / 2);
    tBarStemGeo = trackGeo(new THREE.CylinderGeometry(0.0046, 0.0052, 0.028, 12));
    tBarStemGeo.rotateX(Math.PI / 2);
    collarRingGeo = trackGeo(new THREE.CylinderGeometry(0.0076, 0.0076, 0.005, 14));
    collarRingGeo.rotateZ(Math.PI / 2);
    flaredFootGeo = trackGeo(
      new THREE.CylinderGeometry(0.0054, detail === 'flared' ? 0.0115 : 0.0095, 0.006, 16)
    );
    flaredFootGeo.rotateX(Math.PI / 2);
  };

  if (shape === 'bar') initBarGeos();
  else if (shape === 'bow') initBowGeos();
  else if (shape === 'cup') initCupGeos();
  else if (shape === 'pull') initPullGeos();
  else if (shape === 'eclipse') initEclipseGeos();
  else if (shape === 'knob') initKnobGeos();
  else if (shape === 't-bar') initTBarGeos();

  const build = (isVertical: boolean, targetWidth = 0.4): THREE.Object3D => {
    const grp = new THREE.Group();

    if (shape === 'bar') {
      const span = isVertical ? 0.068 : 0.062;
      const barZ = 0.026;
      const scaleLen = targetWidth > 0.45 && isVertical ? 1.45 : 1.0;

      if (backplate === 'long' && backplateLongH && backplateLongV) {
        const bpMesh = new THREE.Mesh(
          isVertical ? backplateLongV : backplateLongH,
          mats.hardware
        );
        bpMesh.position.z = 0.002;
        if (scaleLen > 1.01) {
          bpMesh.scale.set(1, scaleLen, 1);
        }
        grp.add(bpMesh);
      } else if (backplate === 'square' && backplateSquare) {
        [-span * scaleLen, span * scaleLen].forEach((off) => {
          const sq = new THREE.Mesh(backplateSquare!, mats.hardware);
          if (isVertical) sq.position.set(0, off, 0.002);
          else sq.position.set(off, 0, 0.002);
          grp.add(sq);
        });
      }

      const bodyGeo =
        detail === 'blade'
          ? isVertical
            ? barBladeV!
            : barBladeH!
          : isVertical
          ? barBodyV!
          : barBodyH!;
      const bar = new THREE.Mesh(bodyGeo, mats.hardware);
      bar.position.z = barZ;
      if (scaleLen > 1.01) {
        bar.scale.set(1, scaleLen, 1);
      }
      grp.add(bar);

      if (detail === 'ribbed' && ribRingGeo && collarRingGeo) {
        const numRibs = 11;
        for (let i = 0; i < numRibs; i++) {
          const t = (i / (numRibs - 1) - 0.5) * (span * 1.42 * scaleLen);
          const ring = new THREE.Mesh(ribRingGeo, mats.hardware);
          if (isVertical) {
            ring.rotation.x = Math.PI / 2;
            ring.position.set(0, t, barZ);
          } else {
            ring.rotation.y = Math.PI / 2;
            ring.position.set(t, 0, barZ);
          }
          grp.add(ring);
        }
      }

      [-span * scaleLen, span * scaleLen].forEach((off) => {
        const post = new THREE.Mesh(postGeo!, mats.hardware);
        if (isVertical) post.position.set(0, off, barZ * 0.5);
        else post.position.set(off, 0, barZ * 0.5);
        grp.add(post);

        if (collarRingGeo && detail !== 'blade') {
          const col = new THREE.Mesh(collarRingGeo, mats.hardware);
          if (isVertical) {
            col.position.set(0, off, barZ);
          } else {
            col.rotation.z = Math.PI / 2;
            col.position.set(off, 0, barZ);
          }
          grp.add(col);
        }

        if (flaredFootGeo) {
          const foot = new THREE.Mesh(flaredFootGeo, mats.hardware);
          if (isVertical) foot.position.set(0, off, 0.0034);
          else foot.position.set(off, 0, 0.0034);
          grp.add(foot);
        }
      });

      return grp;
    }

    if (shape === 'bow') {
      const bowMesh = new THREE.Mesh(
        isVertical ? bowTubeV! : bowTubeH!,
        mats.hardware
      );
      grp.add(bowMesh);

      const off = isVertical ? 0.078 : 0.072;
      [-off, off].forEach((pos) => {
        const fl = new THREE.Mesh(bowFlangeGeo!, collarMat);
        if (isVertical) fl.position.set(0, pos, 0.004);
        else fl.position.set(pos, 0, 0.004);
        grp.add(fl);
      });
      return grp;
    }

    if (shape === 'cup') {
      // Cup pulls mount upright (opening downward) for authentic ergonomics
      const fl = new THREE.Mesh(cupFlangeGeo!, mats.hardware);
      fl.position.set(0, -0.015, 0.0005);
      grp.add(fl);

      const shell = new THREE.Mesh(cupShellGeo!, mats.hardware);
      shell.position.set(0, -0.013, 0.003);
      shell.rotation.x = 0.04;
      grp.add(shell);

      [-0.041, 0.041].forEach((rx) => {
        const rivet = new THREE.Mesh(cupRivetGeo!, mats.hardware);
        rivet.position.set(rx, -0.005, 0.0052);
        grp.add(rivet);
      });

      if (detail === 'deco' && cupDecoRibGeo) {
        [0.002, 0.009, 0.016].forEach((ry, idx) => {
          const rMesh = new THREE.Mesh(cupDecoRibGeo!, mats.hardware);
          rMesh.scale.set(1 - idx * 0.16, 1, 1);
          rMesh.position.set(0, -0.013 + ry, 0.0255 - idx * 0.0025);
          grp.add(rMesh);
        });
      } else if (detail === 'ribbed' && cupVertRibGeo) {
        [-0.028, -0.014, 0, 0.014, 0.028].forEach((rx) => {
          const rib = new THREE.Mesh(cupVertRibGeo!, mats.hardware);
          const archZ = 0.0235 - Math.abs(rx) * 0.14;
          rib.position.set(rx, -0.001, archZ);
          rib.rotation.x = -0.35;
          grp.add(rib);
        });
      }
      return grp;
    }

    if (shape === 'pull') {
      const topPlate = new THREE.Mesh(pullTopGeo!, mats.hardware);
      topPlate.position.set(0, 0.01, 0.008);
      grp.add(topPlate);

      const frontTab = new THREE.Mesh(pullFrontGeo!, mats.hardware);
      frontTab.position.set(0, 0.005, 0.018);
      grp.add(frontTab);

      const lip = new THREE.Mesh(pullLipGeo!, mats.hardware);
      lip.position.set(0, 0.011, 0.024);
      grp.add(lip);

      if (isVertical) {
        grp.rotation.z = Math.PI / 2;
      }
      return grp;
    }

    if (shape === 'eclipse') {
      const disc = new THREE.Mesh(eclipseDiscGeo!, mats.hardware);
      disc.position.set(0, 0, 0.009);
      grp.add(disc);

      const spine = new THREE.Mesh(eclipseSpineGeo!, mats.hardware);
      spine.position.set(0, 0, 0.008);
      grp.add(spine);

      if (detail === 'ribbed' && eclipseRibGeo) {
        for (let i = -3; i <= 3; i++) {
          const y = i * 0.0095;
          const xLen = Math.sqrt(Math.max(0.0001, 0.042 * 0.042 - y * y));
          const rib = new THREE.Mesh(eclipseRibGeo, mats.hardware);
          rib.scale.set(1, xLen / 0.016, 1);
          rib.position.set(-xLen * 0.5, y, 0.0185);
          grp.add(rib);
        }
      }

      if (!isVertical) {
        grp.rotation.z = -Math.PI / 2;
      }
      return grp;
    }

    if (shape === 't-bar') {
      const cross = new THREE.Mesh(tBarCrossGeo!, mats.hardware);
      cross.position.set(0, 0, 0.029);
      grp.add(cross);

      const stem = new THREE.Mesh(tBarStemGeo!, mats.hardware);
      stem.position.set(0, 0, 0.0145);
      grp.add(stem);

      const foot = new THREE.Mesh(flaredFootGeo!, mats.hardware);
      foot.position.set(0, 0, 0.003);
      grp.add(foot);

      [-0.024, 0.024].forEach((off) => {
        const ring = new THREE.Mesh(collarRingGeo!, mats.hardware);
        ring.position.set(off, 0, 0.029);
        grp.add(ring);
      });

      if (isVertical) {
        grp.rotation.z = Math.PI / 2;
      }
      return grp;
    }

    // Default: Knob
    if (backplate === 'long' && knobBackplateLong) {
      const bp = new THREE.Mesh(knobBackplateLong, mats.hardware);
      bp.position.z = 0.002;
      grp.add(bp);
    } else if (backplate === 'square' && backplateSquare) {
      const sq = new THREE.Mesh(backplateSquare, mats.hardware);
      sq.position.z = 0.002;
      grp.add(sq);
    }

    if (detail === 'glass' && knobGlassGeo && knobGlassCollarGeo) {
      const col = new THREE.Mesh(knobGlassCollarGeo, mats.hardwareCollar);
      grp.add(col);
      const crystal = new THREE.Mesh(knobGlassGeo, mats.hardwareGlass);
      crystal.position.set(0, 0, 0.024);
      grp.add(crystal);
      return grp;
    }

    if (detail === 'ceramic' && knobLatheGeo && knobGlassCollarGeo) {
      const col = new THREE.Mesh(knobGlassCollarGeo, mats.hardwareCollar);
      grp.add(col);
      const cap = new THREE.Mesh(knobLatheGeo, mats.hardware);
      grp.add(cap);
      return grp;
    }

    if (isMetalBody && knobLatheGeo) {
      const body = new THREE.Mesh(knobLatheGeo, mats.hardware);
      grp.add(body);

      if (detail === 'reeded' && knobReedGeo) {
        const count = 14;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2;
          const r = 0.0166;
          const reed = new THREE.Mesh(knobReedGeo, mats.hardware);
          reed.position.set(Math.cos(ang) * r, Math.sin(ang) * r, 0.024);
          grp.add(reed);
        }
      }
    }

    return grp;
  };

  return { build };
}
