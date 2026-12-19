import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CatalogObjectDesign, resolveDoorProfile } from '../services/assetCatalogService';
import { ArticulatedPart } from './sceneBuilder';
import { hydrateMountWithOptionalGlb } from './modelLoader';

export interface BuiltObjectModel {
  root: THREE.Group;
  articulatedParts: ArticulatedPart[];
  recommendedRadius: number;
  recommendedCenterY: number;
  dispose: () => void;
}

function enableShadows(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function getFinishParams(surface: CatalogObjectDesign['finishSurface']): {
  roughness: number;
  metalness: number;
} {
  switch (surface) {
    case 'brushed-metal':
      return { roughness: 0.24, metalness: 0.86 };
    case 'gloss':
      return { roughness: 0.14, metalness: 0.08 };
    case 'wood-grain':
      return { roughness: 0.56, metalness: 0.04 };
    case 'fabric-matte':
      return { roughness: 0.88, metalness: 0.02 };
    default:
      return { roughness: 0.48, metalness: 0.06 };
  }
}

export function buildCatalogObject3D(
  design: CatalogObjectDesign,
  onAsyncAssetReady?: () => void
): BuiltObjectModel {
  const root = new THREE.Group();
  const articulatedParts: ArticulatedPart[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const w = Math.max(0.32, Math.min(6.0, design.widthM || 0.6));
  const h = Math.max(0.4, Math.min(3.5, design.heightM || 0.9));
  const d = Math.max(0.3, Math.min(5.0, design.depthM || 0.55));

  const finish = getFinishParams(design.finishSurface);
  const primaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(design.primaryHex || '#d6cfc2'),
      roughness: finish.roughness,
      metalness: finish.metalness,
    })
  );
  const secondaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(design.secondaryHex || '#27272a'),
      roughness: design.category === 'chairs' ? 0.35 : 0.32,
      metalness: design.category === 'fridges' || design.category === 'cookers' ? 0.65 : 0.25,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(design.accentHex || '#c5a059'),
      roughness: 0.22,
      metalness: 0.85,
    })
  );
  const carcassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6dfd3,
      roughness: 0.65,
      metalness: 0.02,
    })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b1d21,
      roughness: 0.32,
      metalness: 0.72,
    })
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x22262b,
      roughness: 0.08,
      metalness: 0.08,
      transparent: true,
      opacity: 0.52,
    })
  );
  const glowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(design.accentHex || '#ff9b42'),
      emissive: new THREE.Color(design.accentHex || '#ff9b42'),
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  const ceramicMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf6f3ed,
      roughness: 0.16,
      metalness: 0.02,
    })
  );

  const resolvedDoorSpec = resolveDoorProfile(design.doorProfile);

  // Helper for profiled cabinet doors covering all 58 catalog door styles
  const makeDoorPanel = (
    pw: number,
    ph: number,
    pt: number,
    mat: THREE.Material,
    isTall: boolean
  ): THREE.Group => {
    const grp = new THREE.Group();
    const geomKind = resolvedDoorSpec.baseGeometry;
    const railSys = resolvedDoorSpec.railSystem;

    if (railSys === 'milano-channel' || railSys === 'linea-trim') {
      const railH = railSys === 'milano-channel' ? Math.min(0.02, ph * 0.14) : Math.min(0.014, ph * 0.1);
      const rail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(pw - 0.002, railH, pt * 0.85)),
        darkMetalMat
      );
      rail.position.set(0, ph / 2 - railH / 2, pt * 0.08);
      grp.add(rail);
    }

    if (
      geomKind === 'shaker' ||
      geomKind === 'bevel-timber' ||
      geomKind === 'country' ||
      geomKind === 'georgian' ||
      geomKind === 'athena'
    ) {
      const frameW = Math.min(
        pw * 0.24,
        Math.max(0.01, resolvedDoorSpec.frameWidthM || 0.056)
      );
      const recessD = Math.min(pt * 0.55, resolvedDoorSpec.recessDepthM || 0.007);
      const recess = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(Math.max(0.03, pw - frameW * 1.4), Math.max(0.03, ph - frameW * 1.4), Math.max(0.006, pt - recessD))),
        mat
      );
      recess.position.z = -recessD * 0.45;
      grp.add(recess);

      if (geomKind === 'georgian' && resolvedDoorSpec.hasRaisedCenterPanel) {
        const raised = new THREE.Mesh(
          trackGeo(
            new RoundedBoxGeometry(
              Math.max(0.02, pw - frameW * 2.4),
              Math.max(0.02, ph - frameW * 2.4),
              recessD * 0.65,
              2,
              0.003
            )
          ),
          mat
        );
        raised.position.z = pt * 0.12;
        grp.add(raised);
      }

      if (geomKind === 'country' && resolvedDoorSpec.hasTongueGroove) {
        const innerW = Math.max(0.04, pw - frameW * 2);
        const innerH = Math.max(0.04, ph - frameW * 2);
        const planks = Math.max(3, Math.round(innerW / 0.08));
        const plankW = innerW / planks;
        for (let i = 0; i < planks; i++) {
          const plank = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(Math.max(0.012, plankW - 0.003), innerH - 0.004, 0.004)),
            mat
          );
          plank.position.set(-innerW / 2 + plankW * (i + 0.5), 0, -recessD * 0.08);
          grp.add(plank);
        }
      }

      const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pw, frameW, pt)), mat);
      topRail.position.y = ph / 2 - frameW / 2;
      grp.add(topRail);

      const botRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pw, frameW, pt)), mat);
      botRail.position.y = -ph / 2 + frameW / 2;
      grp.add(botRail);

      const leftStile = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(frameW, Math.max(0.02, ph - frameW * 2), pt)),
        mat
      );
      leftStile.position.x = -pw / 2 + frameW / 2;
      grp.add(leftStile);

      const rightStile = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(frameW, Math.max(0.02, ph - frameW * 2), pt)),
        mat
      );
      rightStile.position.x = pw / 2 - frameW / 2;
      grp.add(rightStile);
    } else if (geomKind === 'contour' || geomKind === 'elements') {
      const bevelW = resolvedDoorSpec.bevelWidthM || 0.016;
      const base = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(pw, ph, pt * 0.72, 2, 0.003)),
        mat
      );
      base.position.z = -pt * 0.12;
      grp.add(base);
      const raised = new THREE.Mesh(
        trackGeo(
          new RoundedBoxGeometry(
            Math.max(0.03, pw - bevelW * 2),
            Math.max(0.03, ph - bevelW * 2),
            pt * 0.36,
            2,
            0.004
          )
        ),
        mat
      );
      raised.position.z = pt * 0.28;
      grp.add(raised);
    } else if (geomKind === 'j-pull') {
      const body = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(pw, ph - 0.018, pt, 2, 0.004)),
        mat
      );
      body.position.y = -0.009;
      grp.add(body);
      const lip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(pw, 0.018, pt * 0.45)),
        mat
      );
      lip.position.set(0, ph / 2 - 0.009, -pt * 0.26);
      grp.add(lip);
    } else if (geomKind === 'fluted') {
      const back = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(pw, ph, pt * 0.65)),
        mat
      );
      grp.add(back);
      const count = Math.max(6, resolvedDoorSpec.reedCountPerDoor || Math.round(pw / 0.045));
      const slatW = (pw - 0.02) / count;
      for (let i = 0; i < count; i++) {
        const slat = new THREE.Mesh(
          trackGeo(
            new THREE.CylinderGeometry(
              slatW * 0.38,
              slatW * 0.38,
              ph - (isTall ? 0.02 : 0.01),
              8
            )
          ),
          mat
        );
        slat.position.set(-pw / 2 + 0.01 + slatW * (i + 0.5), 0, pt * 0.32);
        grp.add(slat);
      }
    } else {
      const slab = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(pw, ph, pt, 2, 0.004)),
        mat
      );
      grp.add(slab);
    }
    return grp;
  };

  // Optional external GLB override
  if (design.glbUrl) {
    const glbMount = new THREE.Group();
    root.add(glbMount);
    hydrateMountWithOptionalGlb(
      glbMount,
      design.glbUrl,
      h,
      onAsyncAssetReady,
      design.glbYawDeg || 0
    );
    return {
      root,
      articulatedParts,
      recommendedRadius: Math.max(0.95, Math.max(w, h) * 1.15),
      recommendedCenterY: h * 0.48,
      dispose: () => {
        if (typeof glbMount.userData.cancelHydrate === 'function') {
          (glbMount.userData.cancelHydrate as () => void)();
        }
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
      },
    };
  }

  // =========================================================================
  // 1. CHAIRS & SEATING
  // =========================================================================
  if (design.category === 'chairs') {
    const sil = design.styleVariant;
    const seatH = sil === 'banquette-bench' ? 0.48 : Math.min(0.75, Math.max(0.45, h * 0.72));

    if (sil === 'banquette-bench') {
      const plinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w * 0.94, 0.14, d * 0.78)),
        secondaryMat
      );
      plinth.position.set(0, 0.07, 0);
      root.add(plinth);

      const baseBox = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w * 0.96, seatH - 0.16, d * 0.85, 2, 0.01)),
        secondaryMat
      );
      baseBox.position.set(0, 0.14 + (seatH - 0.16) / 2, 0);
      root.add(baseBox);

      const cushion = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w, 0.09, d * 0.92, 3, 0.028)),
        primaryMat
      );
      cushion.position.set(0, seatH - 0.01, 0.02);
      root.add(cushion);

      if (design.hasBackrest) {
        const back = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(w, h - seatH, 0.11, 3, 0.03)),
          primaryMat
        );
        back.position.set(0, seatH + (h - seatH) / 2 - 0.02, -d * 0.36);
        root.add(back);
      }
    } else {
      const seatR = Math.min(0.24, w * 0.44);
      const legSpreadX = seatR * 0.78;
      const legSpreadZ = seatR * 0.78;

      // 4 legs or sled frame
      if (sil === 'wire-sled') {
        const legGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, seatH - 0.02, 12));
        [
          [-legSpreadX, -legSpreadZ],
          [legSpreadX, -legSpreadZ],
          [-legSpreadX, legSpreadZ],
          [legSpreadX, legSpreadZ],
        ].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(legGeo, secondaryMat);
          leg.position.set(lx, (seatH - 0.02) / 2, lz);
          root.add(leg);
        });
        // Side floor runners
        [-legSpreadX, legSpreadX].forEach((rx) => {
          const runner = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.011, 0.011, legSpreadZ * 2, 10)),
            secondaryMat
          );
          runner.rotation.x = Math.PI / 2;
          runner.position.set(rx, 0.011, 0);
          root.add(runner);
        });
      } else {
        const legTopR = sil === 'saddle-wood' ? 0.018 : 0.014;
        const legBotR = 0.01;
        const legGeo = trackGeo(
          new THREE.CylinderGeometry(legTopR, legBotR, seatH - 0.02, 14)
        );
        [
          [-legSpreadX, -legSpreadZ, 0.05, -0.05],
          [legSpreadX, -legSpreadZ, -0.05, -0.05],
          [-legSpreadX, legSpreadZ, 0.05, 0.05],
          [legSpreadX, legSpreadZ, -0.05, 0.05],
        ].forEach(([lx, lz, rx, rz]) => {
          const leg = new THREE.Mesh(legGeo, secondaryMat);
          leg.position.set(lx, (seatH - 0.02) / 2, lz);
          leg.rotation.z = rx;
          leg.rotation.x = rz;
          root.add(leg);
        });
      }

      // Footrest ring / crossbar
      const footY = seatH * 0.34;
      const footRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(legSpreadX * 1.15, 0.0085, 8, 28)),
        accentMat
      );
      footRing.rotation.x = Math.PI / 2;
      footRing.position.set(0, footY, 0);
      root.add(footRing);

      // Seat cushion or saddle
      if (sil === 'saddle-wood') {
        const saddle = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(w * 0.88, 0.052, d * 0.78, 3, 0.02)),
          primaryMat
        );
        saddle.position.set(0, seatH, 0);
        root.add(saddle);
      } else {
        const seat = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(seatR, seatR * 0.94, 0.072, 28)),
          primaryMat
        );
        seat.position.set(0, seatH, 0);
        root.add(seat);
      }

      // Curved backrest
      if (design.hasBackrest) {
        const backH = Math.max(0.14, h - seatH);
        const arcShape = new THREE.Shape();
        arcShape.absarc(0, 0, seatR * 0.96, Math.PI * 0.12, Math.PI * 0.88, false);
        arcShape.absarc(0, 0, seatR * 0.78, Math.PI * 0.88, Math.PI * 0.12, true);
        arcShape.closePath();
        const backGeo = trackGeo(
          new THREE.ExtrudeGeometry(arcShape, {
            depth: backH * 0.68,
            bevelEnabled: true,
            bevelThickness: 0.012,
            bevelSize: 0.01,
            bevelSegments: 2,
            curveSegments: 18,
          })
        );
        backGeo.rotateX(-Math.PI / 2);

        const backMesh = new THREE.Mesh(
          backGeo,
          sil === 'wire-sled' ? secondaryMat : primaryMat
        );
        backMesh.position.set(0, seatH + backH * 0.18, 0.01);
        root.add(backMesh);

        // Two backrest support posts
        [-seatR * 0.62, seatR * 0.62].forEach((px) => {
          const post = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.01, 0.01, backH * 0.45, 10)),
            secondaryMat
          );
          post.position.set(px, seatH + backH * 0.16, -seatR * 0.66);
          root.add(post);
        });
      }
    }
  }

  // =========================================================================
  // 2. FRIDGES
  // =========================================================================
  else if (design.category === 'fridges') {
    const plinthH = 0.07;
    const bodyH = h - plinthH;
    const isWine = design.styleVariant === 'glass-wine-fridge';
    const isSingle = design.styleVariant === 'single-door-tall';

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w * 0.96, plinthH, d * 0.88)),
      darkMetalMat
    );
    plinth.position.set(0, plinthH / 2, -0.02);
    root.add(plinth);

    const chassis = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(w, bodyH, d * 0.92, 2, 0.01)),
      secondaryMat
    );
    chassis.position.set(0, plinthH + bodyH / 2, -0.015);
    root.add(chassis);

    const frontZ = d * 0.46 + 0.014;

    if (isWine) {
      // Interior illuminated shelving + wine bottles behind smoked glass door
      const cavity = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.07, bodyH - 0.1, d * 0.72)),
        darkMetalMat
      );
      cavity.position.set(0, plinthH + bodyH / 2, 0.02);
      root.add(cavity);

      const ledBar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.12, 0.014, 0.02)),
        glowMat
      );
      ledBar.position.set(0, plinthH + bodyH - 0.08, 0.12);
      root.add(ledBar);

      const shelfCount = 5;
      for (let s = 0; s < shelfCount; s++) {
        const sy = plinthH + 0.18 + s * ((bodyH - 0.34) / shelfCount);
        const shelf = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(w - 0.09, 0.016, d * 0.68)),
          accentMat
        );
        shelf.position.set(0, sy, 0.03);
        root.add(shelf);

        for (let b = -1; b <= 1; b++) {
          const bottle = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.2, 12)),
            trackMat(new THREE.MeshStandardMaterial({ color: 0x1b3824, roughness: 0.25 }))
          );
          bottle.rotation.x = Math.PI / 2;
          bottle.position.set(b * (w * 0.24), sy + 0.044, 0.05);
          root.add(bottle);
        }
      }

      const pivot = new THREE.Group();
      pivot.position.set(-w / 2 + 0.02, plinthH + bodyH / 2, frontZ);
      const doorFrame = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w - 0.03, bodyH - 0.04, 0.024, 2, 0.005)),
        primaryMat
      );
      doorFrame.position.set(w / 2 - 0.02, 0, 0);
      pivot.add(doorFrame);

      const glassPane = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.11, bodyH - 0.14, 0.028)),
        glassMat
      );
      glassPane.position.set(w / 2 - 0.02, 0, 0.002);
      pivot.add(glassPane);

      const handle = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.016, h * 0.35, 0.022, 2, 0.005)),
        accentMat
      );
      handle.position.set(w - 0.065, 0, 0.024);
      pivot.add(handle);
      root.add(pivot);

      articulatedParts.push({
        object: pivot,
        type: 'door-left',
        baseValue: 0,
        openDelta: -0.78,
      });
    } else if (isSingle) {
      const pivot = new THREE.Group();
      pivot.position.set(-w / 2 + 0.01, plinthH + bodyH / 2, frontZ);
      const door = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w - 0.015, bodyH - 0.02, 0.032, 2, 0.006)),
        primaryMat
      );
      door.position.set(w / 2 - 0.01, 0, 0);
      pivot.add(door);

      const pull = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.016, bodyH * 0.36, 0.022, 2, 0.005)),
        accentMat
      );
      pull.position.set(w - 0.055, 0.04, 0.026);
      pivot.add(pull);
      root.add(pivot);

      articulatedParts.push({
        object: pivot,
        type: 'door-left',
        baseValue: 0,
        openDelta: -0.78,
      });
    } else {
      // French-door or Side-by-Side
      const isFrench = design.styleVariant === 'french-door-dispenser';
      const upperH = isFrench ? bodyH * 0.68 : bodyH - 0.02;
      const halfW = (w - 0.024) / 2;
      const upperCenterY = isFrench
        ? plinthH + bodyH - upperH / 2 - 0.01
        : plinthH + bodyH / 2;

      // Left door
      const leftPivot = new THREE.Group();
      leftPivot.position.set(-halfW - 0.004, upperCenterY, frontZ);
      const leftDoor = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(halfW, upperH, 0.032, 2, 0.006)),
        primaryMat
      );
      leftDoor.position.set(halfW / 2, 0, 0);
      leftPivot.add(leftDoor);

      if (design.hasGlass || isFrench) {
        const dispenser = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(halfW * 0.5, 0.28, 0.014, 2, 0.004)),
          darkMetalMat
        );
        dispenser.position.set(halfW * 0.46, 0.06, 0.015);
        leftPivot.add(dispenser);

        const tray = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(halfW * 0.44, 0.016, 0.028)),
          accentMat
        );
        tray.position.set(halfW * 0.46, -0.07, 0.022);
        leftPivot.add(tray);
      }

      const leftPull = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.016, upperH * 0.48, 0.022, 2, 0.005)),
        accentMat
      );
      leftPull.position.set(halfW - 0.038, 0, 0.026);
      leftPivot.add(leftPull);
      root.add(leftPivot);

      articulatedParts.push({
        object: leftPivot,
        type: 'door-left',
        baseValue: 0,
        openDelta: -0.75,
      });

      // Right door
      const rightPivot = new THREE.Group();
      rightPivot.position.set(halfW + 0.004, upperCenterY, frontZ);
      const rightDoor = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(halfW, upperH, 0.032, 2, 0.006)),
        primaryMat
      );
      rightDoor.position.set(-halfW / 2, 0, 0);
      rightPivot.add(rightDoor);

      const rightPull = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.016, upperH * 0.48, 0.022, 2, 0.005)),
        accentMat
      );
      rightPull.position.set(-halfW + 0.038, 0, 0.026);
      rightPivot.add(rightPull);
      root.add(rightPivot);

      articulatedParts.push({
        object: rightPivot,
        type: 'door-right',
        baseValue: 0,
        openDelta: 0.75,
      });

      // Lower freezer drawer on French-door
      if (isFrench) {
        const freezerH = bodyH - upperH - 0.028;
        const freezerGrp = new THREE.Group();
        freezerGrp.position.set(0, plinthH + freezerH / 2 + 0.006, frontZ);
        const freezerFace = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(w - 0.016, freezerH, 0.032, 2, 0.006)),
          primaryMat
        );
        freezerGrp.add(freezerFace);
        const freezerBar = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(w * 0.72, 0.016, 0.022, 2, 0.005)),
          accentMat
        );
        freezerBar.position.set(0, freezerH * 0.34, 0.026);
        freezerGrp.add(freezerBar);
        root.add(freezerGrp);
        articulatedParts.push({
          object: freezerGrp,
          type: 'drawer',
          baseValue: frontZ,
          openDelta: 0.25,
        });
      }
    }
  }

  // =========================================================================
  // 3. CABINETS & WARDROBE UNITS
  // =========================================================================
  else if (design.category === 'cabinets') {
    const plinthH = 0.1;
    const isBase = h <= 1.2;
    const counterH = isBase ? 0.04 : 0;
    const bodyH = h - plinthH - counterH;
    const frontZ = d / 2 + 0.012;

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w * 0.98, plinthH, d * 0.9)),
      darkMetalMat
    );
    plinth.position.set(0, plinthH / 2, -0.02);
    root.add(plinth);

    if (design.styleVariant === 'open-shelf-unit') {
      // Open shelving with stacked plates and herb pot
      const sideThick = 0.022;
      [-w / 2 + sideThick / 2, w / 2 - sideThick / 2].forEach((sx) => {
        const side = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(sideThick, bodyH, d)),
          primaryMat
        );
        side.position.set(sx, plinthH + bodyH / 2, 0);
        root.add(side);
      });
      const back = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - sideThick * 2, bodyH, 0.022)),
        carcassMat
      );
      back.position.set(0, plinthH + bodyH / 2, -d / 2 + 0.011);
      root.add(back);

      [0.02, bodyH * 0.38, bodyH * 0.72].forEach((sy, sIdx) => {
        const shelf = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(w - sideThick * 2, 0.022, d - 0.02)),
          primaryMat
        );
        shelf.position.set(0, plinthH + sy, 0);
        root.add(shelf);

        if (sIdx > 0) {
          for (let p = 0; p < 3; p++) {
            const plate = new THREE.Mesh(
              trackGeo(new THREE.CylinderGeometry(0.095, 0.075, 0.016, 18)),
              ceramicMat
            );
            plate.position.set(-w * 0.2, plinthH + sy + 0.02 + p * 0.018, 0.03);
            root.add(plate);
          }
          const pot = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.06, 0.045, 0.09, 14)),
            accentMat
          );
          pot.position.set(w * 0.18, plinthH + sy + 0.056, 0.04);
          root.add(pot);
        }
      });
    } else if (design.styleVariant === 'wardrobe-glass' || design.hasGlass) {
      // Illuminated glass showcase bay with hanging clothes
      const sideThick = 0.024;
      [-w / 2 + sideThick / 2, w / 2 - sideThick / 2].forEach((sx) => {
        const side = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(sideThick, bodyH, d)),
          primaryMat
        );
        side.position.set(sx, plinthH + bodyH / 2, 0);
        root.add(side);
      });
      const back = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - sideThick * 2, bodyH, 0.024)),
        carcassMat
      );
      back.position.set(0, plinthH + bodyH / 2, -d / 2 + 0.012);
      root.add(back);

      const topBar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - sideThick * 2, 0.024, d)),
        primaryMat
      );
      topBar.position.set(0, plinthH + bodyH - 0.012, 0);
      root.add(topBar);

      // Hanging rail + garments
      const rail = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.012, 0.012, w - 0.08, 12)),
        accentMat
      );
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, plinthH + bodyH - 0.18, 0.02);
      root.add(rail);

      const coatColors = ['#f2ece2', '#2f343d', '#9e8670', '#5b6757', '#d8cec0'];
      coatColors.forEach((col, cIdx) => {
        const coat = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.048, 0.78, 0.34, 2, 0.012)),
          trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }))
        );
        coat.position.set(
          -w * 0.3 + cIdx * (w * 0.15),
          plinthH + bodyH - 0.62,
          0.02
        );
        root.add(coat);
      });

      // Lower drawers
      [0.14, 0.34].forEach((dy) => {
        const drawer = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(w - 0.06, 0.17, 0.022, 2, 0.004)),
          primaryMat
        );
        drawer.position.set(0, plinthH + dy, frontZ - 0.02);
        root.add(drawer);
      });

      // Articulated glass door
      const pivot = new THREE.Group();
      pivot.position.set(-w / 2 + 0.01, plinthH + bodyH * 0.61, frontZ);
      const upperGlassH = bodyH * 0.74;
      const glassDoor = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.02, upperGlassH, 0.016)),
        glassMat
      );
      glassDoor.position.set(w / 2 - 0.01, 0, 0);
      pivot.add(glassDoor);

      const handle = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.014, 0.28, 0.02, 2, 0.004)),
        accentMat
      );
      handle.position.set(w - 0.06, 0, 0.018);
      pivot.add(handle);
      root.add(pivot);

      articulatedParts.push({
        object: pivot,
        type: 'door-left',
        baseValue: 0,
        openDelta: -0.78,
      });
    } else if (isBase) {
      const carcass = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.006, bodyH, d)),
        carcassMat
      );
      carcass.position.set(0, plinthH + bodyH / 2, 0);
      root.add(carcass);

      const dHeights = [bodyH * 0.37, bodyH * 0.36, bodyH * 0.24];
      let curY = plinthH + 0.005;
      dHeights.forEach((dh, idx) => {
        const dGrp = new THREE.Group();
        dGrp.position.set(0, curY + dh / 2, frontZ);
        const face = makeDoorPanel(w - 0.012, dh - 0.008, 0.022, primaryMat, false);
        dGrp.add(face);
        const pull = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(Math.min(0.24, w * 0.36), 0.012, 0.02, 2, 0.004)),
          accentMat
        );
        pull.position.set(0, dh * 0.24, 0.018);
        dGrp.add(pull);
        root.add(dGrp);
        if (idx === 2) {
          articulatedParts.push({
            object: dGrp,
            type: 'drawer',
            baseValue: frontZ,
            openDelta: 0.24,
          });
        }
        curY += dh;
      });
    } else {
      // Tall Pantry
      const carcass = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.006, bodyH, d)),
        carcassMat
      );
      carcass.position.set(0, plinthH + bodyH / 2, 0);
      root.add(carcass);

      const pivot = new THREE.Group();
      pivot.position.set(-w / 2 + 0.006, plinthH + bodyH / 2, frontZ);
      const door = makeDoorPanel(w - 0.012, bodyH - 0.012, 0.022, primaryMat, true);
      door.position.set(w / 2 - 0.006, 0, 0);
      pivot.add(door);

      const pull = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.014, 0.42, 0.02, 2, 0.004)),
        accentMat
      );
      pull.position.set(w - 0.06, 0.04, 0.022);
      pivot.add(pull);
      root.add(pivot);

      articulatedParts.push({
        object: pivot,
        type: 'door-left',
        baseValue: 0,
        openDelta: -0.78,
      });
    }

    if (counterH > 0) {
      const counter = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w + 0.02, counterH, d + 0.03, 2, 0.005)),
        secondaryMat
      );
      counter.position.set(0, plinthH + bodyH + counterH / 2, 0.01);
      root.add(counter);
    }
  }

  // =========================================================================
  // 4. COOKERS, HOBS & OVEN TOWERS
  // =========================================================================
  else if (design.category === 'cookers') {
    const plinthH = 0.08;
    const isTall = h > 1.3;
    const bodyH = h - plinthH;
    const frontZ = d / 2 + 0.012;

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w * 0.96, plinthH, d * 0.9)),
      darkMetalMat
    );
    plinth.position.set(0, plinthH / 2, -0.02);
    root.add(plinth);

    const carcass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, bodyH, d)),
      isTall ? carcassMat : primaryMat
    );
    carcass.position.set(0, plinthH + bodyH / 2, 0);
    root.add(carcass);

    if (isTall) {
      // Built-in double oven & microwave tower
      const botDoor = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w - 0.012, bodyH * 0.3, 0.022, 2, 0.004)),
        primaryMat
      );
      botDoor.position.set(0, plinthH + bodyH * 0.16, frontZ);
      root.add(botDoor);

      const ovenFrame = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w - 0.02, bodyH * 0.28, 0.026, 2, 0.005)),
        secondaryMat
      );
      ovenFrame.position.set(0, plinthH + bodyH * 0.48, frontZ);
      root.add(ovenFrame);

      const ovenWin = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(w - 0.14, bodyH * 0.15)),
        glowMat
      );
      ovenWin.position.set(0, plinthH + bodyH * 0.46, frontZ + 0.015);
      root.add(ovenWin);

      const ovenPull = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w - 0.1, 0.016, 0.02, 2, 0.004)),
        accentMat
      );
      ovenPull.position.set(0, plinthH + bodyH * 0.56, frontZ + 0.026);
      root.add(ovenPull);

      // Upper microwave
      const microFrame = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w - 0.02, bodyH * 0.18, 0.024, 2, 0.004)),
        darkMetalMat
      );
      microFrame.position.set(0, plinthH + bodyH * 0.72, frontZ);
      root.add(microFrame);

      const topDoor = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w - 0.012, bodyH * 0.2, 0.022, 2, 0.004)),
        primaryMat
      );
      topDoor.position.set(0, plinthH + bodyH * 0.9, frontZ);
      root.add(topDoor);
    } else {
      // Freestanding 4/5/6-Burner Gas Range
      const topDeck = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.01, 0.026, d - 0.01)),
        secondaryMat
      );
      topDeck.position.set(0, plinthH + bodyH + 0.013, 0);
      root.add(topDeck);

      const count = Math.max(4, Math.min(6, design.burnerCount || 5));
      const cols = count >= 5 ? 3 : 2;
      for (let b = 0; b < count; b++) {
        const col = b % cols;
        const row = Math.floor(b / cols);
        const bx = -w * 0.3 + col * ((w * 0.6) / Math.max(1, cols - 1));
        const bz = row === 0 ? -d * 0.18 : d * 0.18;
        const trivet = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.08, 0.007, 8, 22)),
          darkMetalMat
        );
        trivet.rotation.x = Math.PI / 2;
        trivet.position.set(bx, plinthH + bodyH + 0.032, bz);
        root.add(trivet);

        const cap = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.045, 0.05, 0.01, 16)),
          accentMat
        );
        cap.position.set(bx, plinthH + bodyH + 0.03, bz);
        root.add(cap);
      }

      // Control panel + dials
      for (let k = 0; k < count; k++) {
        const kx = -w * 0.34 + k * ((w * 0.68) / Math.max(1, count - 1));
        const knob = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.018, 16)),
          accentMat
        );
        knob.rotation.x = Math.PI / 2;
        knob.position.set(kx, plinthH + bodyH - 0.06, frontZ + 0.01);
        root.add(knob);
      }

      // Wide oven door with glow window
      const ovenWin = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w - 0.12, bodyH * 0.45, 0.018, 2, 0.004)),
        glowMat
      );
      ovenWin.position.set(0, plinthH + bodyH * 0.42, frontZ);
      root.add(ovenWin);

      const handle = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w - 0.1, 0.016, 0.02, 2, 0.004)),
        accentMat
      );
      handle.position.set(0, plinthH + bodyH * 0.72, frontZ + 0.022);
      root.add(handle);
    }
  }

  // =========================================================================
  // 5. SINKS & DISHWASHERS
  // =========================================================================
  else if (design.category === 'sinks') {
    const plinthH = 0.1;
    const counterH = 0.04;
    const bodyH = h - plinthH - counterH;
    const frontZ = d / 2 + 0.012;
    const isDishwasher = design.styleVariant.includes('dishwasher');

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w * 0.96, plinthH, d * 0.9)),
      darkMetalMat
    );
    plinth.position.set(0, plinthH / 2, -0.02);
    root.add(plinth);

    const carcass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w - 0.006, bodyH, d)),
      carcassMat
    );
    carcass.position.set(0, plinthH + bodyH / 2, 0);
    root.add(carcass);

    const counter = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(w + 0.02, counterH, d + 0.03, 2, 0.005)),
      primaryMat
    );
    counter.position.set(0, plinthH + bodyH + counterH / 2, 0.01);
    root.add(counter);

    if (isDishwasher) {
      const lowerH = bodyH - 0.14;
      const lowerDoor = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w - 0.02, lowerH, 0.022, 2, 0.004)),
        primaryMat
      );
      lowerDoor.position.set(0, plinthH + lowerH / 2 + 0.006, frontZ);
      root.add(lowerDoor);

      const fascia = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w - 0.014, 0.13, 0.026, 2, 0.004)),
        secondaryMat
      );
      fascia.position.set(0, plinthH + bodyH - 0.068, frontZ);
      root.add(fascia);

      const oled = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w * 0.52, 0.044, 0.01, 2, 0.002)),
        darkMetalMat
      );
      oled.position.set(0, plinthH + bodyH - 0.045, frontZ + 0.014);
      root.add(oled);
    } else {
      // Undermount Sink + Curved Gooseneck Mixer
      const basin = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w * 0.68, 0.012, d * 0.64, 2, 0.005)),
        secondaryMat
      );
      basin.position.set(0, plinthH + bodyH + counterH + 0.003, 0.02);
      root.add(basin);

      const innerWell = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w * 0.6, 0.015, d * 0.54)),
        darkMetalMat
      );
      innerWell.position.set(0, plinthH + bodyH + counterH + 0.006, 0.02);
      root.add(innerWell);

      const faucetCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0.18, 0.006),
        new THREE.Vector3(0, 0.27, 0.06),
        new THREE.Vector3(0, 0.28, 0.13),
        new THREE.Vector3(0, 0.22, 0.17),
      ]);
      const tap = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(faucetCurve, 22, 0.012, 12, false)),
        accentMat
      );
      tap.position.set(0, plinthH + bodyH + counterH + 0.005, -d * 0.24);
      root.add(tap);

      const tapBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.024, 0.028, 0.032, 16)),
        accentMat
      );
      tapBase.position.set(0, plinthH + bodyH + counterH + 0.016, -d * 0.24);
      root.add(tapBase);

      // Swing doors below sink
      const halfW = (w - 0.016) / 2;
      [-1, 1].forEach((side) => {
        const pivot = new THREE.Group();
        pivot.position.set(
          side < 0 ? -w / 2 + 0.006 : w / 2 - 0.006,
          plinthH + bodyH / 2,
          frontZ
        );
        const door = makeDoorPanel(halfW, bodyH - 0.012, 0.022, primaryMat, false);
        door.position.set(side < 0 ? halfW / 2 : -halfW / 2, 0, 0);
        pivot.add(door);
        root.add(pivot);
        articulatedParts.push({
          object: pivot,
          type: side < 0 ? 'door-left' : 'door-right',
          baseValue: 0,
          openDelta: side < 0 ? -0.78 : 0.78,
        });
      });
    }
  }

  // =========================================================================
  // 6. HOODS & MORE
  // =========================================================================
  else {
    const hoodBase = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(w, 0.14, d, 2, 0.008)),
      primaryMat
    );
    hoodBase.position.set(0, 0.07, 0);
    root.add(hoodBase);

    const taper = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(w * 0.2, w * 0.56, 0.26, 4)),
      primaryMat
    );
    taper.rotation.y = Math.PI / 4;
    taper.position.set(0, 0.27, -0.02);
    root.add(taper);

    const flue = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w * 0.34, Math.max(0.32, h - 0.38), d * 0.48)),
      primaryMat
    );
    flue.position.set(0, 0.38 + Math.max(0.32, h - 0.38) / 2, -0.04);
    root.add(flue);

    const ledUnder = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w * 0.72, 0.012, 0.04)),
      glowMat
    );
    ledUnder.position.set(0, 0.002, -d * 0.18);
    root.add(ledUnder);
  }

  enableShadows(root);

  return {
    root,
    articulatedParts,
    recommendedRadius: Math.max(1.15, Math.max(w, h, d) * 1.18),
    recommendedCenterY: h * 0.48,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
