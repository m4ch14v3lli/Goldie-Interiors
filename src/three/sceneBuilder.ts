import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LayoutId } from '../data/catalog';
import {
  BlueprintModule,
  HandleStyle,
  HoodStyle,
  KitchenModuleKind,
  RoomBlueprint,
  UpperCabinetStyle,
  createDefaultBlueprint,
} from '../data/blueprint';
import { RoomSurfaceKey, SceneMaterialBank } from './materials';
import {
  LoadedAssetCatalogs,
  resolveDoorProfile,
  resolveKitchenStyling,
  resolveSeatingPack,
  resolveWardrobeOrganizer,
} from '../services/assetCatalogService';
import { hydrateMountWithOptionalGlb } from './modelLoader';
import { applyWorldSpaceBoxUVs } from './worktopTextures';
import { resolveHandleSpec } from '../data/handles';
import { createHandleGeometryBank } from './handleGeometry';

export interface ArticulatedPart {
  object: THREE.Object3D;
  type: 'door-left' | 'door-right' | 'drawer';
  baseValue: number;
  openDelta: number;
}

export interface BuiltLayoutScene {
  root: THREE.Group;
  articulatedParts: ArticulatedPart[];
  studioBackdropMeshes: THREE.Object3D[];
  optionalSurfaceMeshes: {
    leftWall: THREE.Object3D;
    rightWall: THREE.Object3D;
    ceiling: THREE.Object3D;
    leftWallDefaultVisible: boolean;
    rightWallDefaultVisible: boolean;
  };
  surfaceAspects: Record<RoomSurfaceKey, number>;
  floorDimensions: { width: number; depth: number };
  disposeGeometries: () => void;
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

export function buildArchitecturalScene(
  layoutId: LayoutId,
  wallLengthMeters: number,
  mats: SceneMaterialBank,
  customBlueprint?: RoomBlueprint | null,
  catalogs?: LoadedAssetCatalogs,
  onAsyncAssetReady?: () => void,
  overrideDoorProfileId?: string | null,
  overrideHardwareFinishId?: string | null,
  showHandles = true
): BuiltLayoutScene {
  const bp =
    customBlueprint || createDefaultBlueprint(layoutId, wallLengthMeters);

  const handleStyle: HandleStyle = bp.handleStyle || 'bar';
  const hoodStyle: HoodStyle = bp.hoodStyle || 'chimney';
  const underCabinetLed = bp.underCabinetLed !== false;
  const islandWaterfall = bp.islandWaterfall !== false;

  const activeDoorProfileId =
    overrideDoorProfileId || bp.doorProfile || 'slab';
  const doorProfileSpec = resolveDoorProfile(
    activeDoorProfileId,
    catalogs?.doorProfiles
  );
  const profileSuppressesProtrudingHandles =
    doorProfileSpec.railSystem !== 'none';
  const seatingPack = resolveSeatingPack(bp.seatingPackId, catalogs?.seating);
  const wardrobeOrg = resolveWardrobeOrganizer(
    bp.wardrobeOrganizerId,
    catalogs?.wardrobeOrganizers
  );
  const kitchenStyle = resolveKitchenStyling(
    bp.kitchenStylingId,
    catalogs?.kitchenStyling
  );

  const root = new THREE.Group();
  const articulatedParts: ArticulatedPart[] = [];
  const studioBackdropMeshes: THREE.Object3D[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const asyncMounts: THREE.Group[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // Shared high-detail micro geometries + active real-world handle silhouette bank
  const activeHandleSpec = resolveHandleSpec(overrideHardwareFinishId);
  const handleGeoBank = createHandleGeometryBank(activeHandleSpec, mats, trackGeo);
  const standoffGeo = trackGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.018, 10));
  const burnerBaseGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.074, 0.01, 20));
  const burnerCapGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.056, 0.007, 20));
  const burnerRingGeo = trackGeo(new THREE.TorusGeometry(0.058, 0.0045, 6, 20));
  const trivetRingGeo = trackGeo(new THREE.TorusGeometry(0.088, 0.0065, 8, 22));
  const dialKnobGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.015, 0.014, 16));
  const plateGeo = trackGeo(new THREE.CylinderGeometry(0.105, 0.085, 0.016, 18));
  const bowlGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.048, 0.048, 16));
  const bottleBodyGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.22, 12));
  const bottleNeckGeo = trackGeo(new THREE.CylinderGeometry(0.013, 0.018, 0.08, 10));
  const mugGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.03, 0.076, 14));
  const fruitGeo = trackGeo(new THREE.SphereGeometry(0.032, 12, 10));

  // Tapered botanical leaf blade & turned ceramic planter lathe
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.034, 0.042, 0.02, 0.108);
  leafShape.quadraticCurveTo(0, 0.142, 0, 0.152);
  leafShape.quadraticCurveTo(0, 0.142, -0.02, 0.108);
  leafShape.quadraticCurveTo(-0.034, 0.042, 0, 0);
  const leafBladeGeo = trackGeo(
    new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.0025,
      bevelEnabled: false,
      curveSegments: 8,
    })
  );

  const potLatheGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.046, 0),
        new THREE.Vector2(0.062, 0.095),
        new THREE.Vector2(0.066, 0.112),
        new THREE.Vector2(0.056, 0.112),
        new THREE.Vector2(0.052, 0.088),
        new THREE.Vector2(0, 0.088),
      ],
      20
    )
  );
  const soilDiskGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.05, 0.008, 16));

  // Curved gooseneck faucet path geometry (reused across all sinks)
  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.01, 0),
    new THREE.Vector3(0, 0.17, 0.005),
    new THREE.Vector3(0, 0.255, 0.055),
    new THREE.Vector3(0, 0.265, 0.125),
    new THREE.Vector3(0, 0.215, 0.165),
  ]);
  const faucetNeckGeo = trackGeo(new THREE.TubeGeometry(faucetCurve, 22, 0.0105, 12, false));

  // Curved upholstered chair backrest geometry via extruded arc
  const chairBackShape = new THREE.Shape();
  chairBackShape.absarc(0, 0, 0.195, Math.PI * 0.12, Math.PI * 0.88, false);
  chairBackShape.absarc(0, 0, 0.162, Math.PI * 0.88, Math.PI * 0.12, true);
  chairBackShape.closePath();
  const chairBackGeo = trackGeo(
    new THREE.ExtrudeGeometry(chairBackShape, {
      depth: 0.115,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 18,
    })
  );
  chairBackGeo.rotateX(-Math.PI / 2);

  function createHandleMesh(
    isVertical: boolean,
    widthForGola = 0.54
  ): THREE.Object3D {
    if (!showHandles || profileSuppressesProtrudingHandles) {
      return new THREE.Group();
    }
    if (handleStyle === 'gola-handleless') {
      return new THREE.Mesh(
        trackGeo(
          isVertical
            ? new THREE.BoxGeometry(0.012, Math.min(0.42, widthForGola), 0.01)
            : new THREE.BoxGeometry(widthForGola, 0.014, 0.012)
        ),
        mats.hardware
      );
    }
    return handleGeoBank.build(isVertical, widthForGola);
  }

  function isDoorStyledCabinetGlb(url?: string | null): boolean {
    if (!url) return false;
    return (
      url.includes('sims4-base-counter') ||
      url.includes('sims4-waterfall-counter') ||
      url.includes('sims4-wall-cabinet') ||
      url.includes('sims4-bridge-cabinet') ||
      url.includes('sims4-tall-hutch-cabinet') ||
      url.includes('sims4-sink-cabinet') ||
      url.includes('atelier-drawer-basket-base') ||
      url.includes('atelier-glass-vitrine-upper') ||
      url.includes('atelier-sink-prep-base') ||
      url.includes('atelier-cooktop-range-base')
    );
  }

  function createProfiledDoorPanel(
    panelW: number,
    panelH: number,
    depth = 0.022,
    mat: THREE.Material = mats.cabinetFront,
    allowFluted = true,
    isUpperDoor = false
  ): THREE.Group {
    const grp = new THREE.Group();
    const baseGeom = doorProfileSpec.baseGeometry;
    const railSys = doorProfileSpec.railSystem;
    const recessMat = mat === mats.cabinetFront ? mats.cabinetRecess : mat;
    const shadowMat = mat === mats.cabinetFront ? mats.cabinetShadowGap : mat;

    // Attach crisp Milano Gola grip channel or Linea metallic trim rail onto door edge
    const addHandlelessRailTrim = () => {
      if (railSys === 'milano-channel') {
        const railH = Math.min(0.026, panelH * 0.16);
        const ry = isUpperDoor
          ? -panelH / 2 + railH / 2
          : panelH / 2 - railH / 2;
        const backRail = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(panelW - 0.002, railH, depth * 0.85)),
          mats.hardware
        );
        backRail.position.set(0, ry, -depth * 0.02);
        enableShadows(backRail);
        grp.add(backRail);

        const throatShadow = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(panelW - 0.004, 0.006, depth * 0.35)),
          shadowMat
        );
        throatShadow.position.set(
          0,
          isUpperDoor ? ry + railH * 0.42 : ry - railH * 0.42,
          depth * 0.36
        );
        grp.add(throatShadow);

        const shadowLip = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(panelW - 0.003, 0.006, depth * 0.42)),
          mats.hardware
        );
        shadowLip.position.set(
          0,
          isUpperDoor ? ry + railH * 0.18 : ry - railH * 0.18,
          depth * 0.4
        );
        grp.add(shadowLip);
      } else if (railSys === 'linea-trim') {
        const trimH = Math.min(0.016, panelH * 0.11);
        const ty = isUpperDoor
          ? -panelH / 2 + trimH / 2
          : panelH / 2 - trimH / 2;
        const trimBar = new THREE.Mesh(
          trackGeo(
            new RoundedBoxGeometry(panelW - 0.002, trimH, depth + 0.006, 1, 0.002)
          ),
          mats.hardware
        );
        trimBar.position.set(0, ty, 0.003);
        enableShadows(trimBar);
        grp.add(trimBar);

        const seamLine = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(panelW - 0.004, 0.003, depth + 0.003)),
          shadowMat
        );
        seamLine.position.set(
          0,
          isUpperDoor ? ty + trimH / 2 + 0.001 : ty - trimH / 2 - 0.001,
          0.001
        );
        grp.add(seamLine);
      } else if (railSys === 'push-latch' && baseGeom === 'slab') {
        const gapBorder = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(panelW - 0.004, 0.0035, 0.003)),
          shadowMat
        );
        gapBorder.position.set(0, isUpperDoor ? -panelH / 2 + 0.003 : panelH / 2 - 0.003, depth / 2 + 0.0005);
        grp.add(gapBorder);
      }
    };

    if (panelH < 0.09 || panelW < 0.12) {
      const tiny = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(panelW, panelH, depth, 2, 0.004)),
        mat
      );
      enableShadows(tiny);
      grp.add(tiny);
      addHandlelessRailTrim();
      return grp;
    }

    // 1. Flush Slab & Handleless Push-Latch
    if (baseGeom === 'slab') {
      const slab = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(panelW, panelH, depth, 2, 0.004)),
        mat
      );
      enableShadows(slab);
      grp.add(slab);
      addHandlelessRailTrim();
      return grp;
    }

    // 2. Integrated J-Pull finger cove routed at opening edge
    if (baseGeom === 'j-pull') {
      const grooveH = Math.min(0.034, panelH * 0.2);
      const bodyH = Math.max(0.04, panelH - grooveH);
      const bodyOffsetY = isUpperDoor ? grooveH / 2 : -grooveH / 2;

      const mainBody = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(panelW, bodyH, depth, 2, 0.004)),
        mat
      );
      mainBody.position.y = bodyOffsetY;
      enableShadows(mainBody);
      grp.add(mainBody);

      // Shaded recessed cove throat + sloped finger-pull lip
      const grooveBack = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(panelW - 0.002, grooveH + 0.006, depth * 0.44)),
        shadowMat
      );
      grooveBack.position.set(
        0,
        isUpperDoor ? -panelH / 2 + grooveH / 2 : panelH / 2 - grooveH / 2,
        -depth * 0.24
      );
      enableShadows(grooveBack);
      grp.add(grooveBack);

      const bevelLip = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(panelW - 0.004, 0.013, depth * 0.54, 1, 0.002)),
        recessMat
      );
      bevelLip.rotation.x = isUpperDoor ? -0.48 : 0.48;
      bevelLip.position.set(
        0,
        isUpperDoor ? bodyOffsetY - bodyH / 2 + 0.004 : bodyOffsetY + bodyH / 2 - 0.004,
        depth * 0.19
      );
      enableShadows(bevelLip);
      grp.add(bevelLip);
      return grp;
    }

    // 3. Athena (sleek 24mm outer frame separated by crisp dark micro shadow kerf)
    if (baseGeom === 'athena') {
      const borderW = Math.min(doorProfileSpec.frameWidthM || 0.024, panelW * 0.12);
      const borderH = Math.min(doorProfileSpec.frameWidthM || 0.024, panelH * 0.18);
      const recessD = Math.max(0.007, Math.min(doorProfileSpec.recessDepthM * 1.5 || 0.007, depth * 0.36));

      const shadowKerfBack = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(panelW - 0.004, panelH - 0.004, depth - recessD, 1, 0.002)),
        shadowMat
      );
      shadowKerfBack.position.z = -recessD / 2;
      grp.add(shadowKerfBack);

      const centerSlab = new THREE.Mesh(
        trackGeo(
          new RoundedBoxGeometry(
            Math.max(0.04, panelW - borderW * 2 - 0.009),
            Math.max(0.035, panelH - borderH * 2 - 0.009),
            depth * 0.86,
            2,
            0.002
          )
        ),
        recessMat
      );
      centerSlab.position.z = depth * 0.01;
      enableShadows(centerSlab);
      grp.add(centerSlab);

      const topB = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(panelW, borderH, depth, 1, 0.002)),
        mat
      );
      topB.position.y = panelH / 2 - borderH / 2;
      enableShadows(topB);
      grp.add(topB);

      const botB = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(panelW, borderH, depth, 1, 0.002)),
        mat
      );
      botB.position.y = -panelH / 2 + borderH / 2;
      enableShadows(botB);
      grp.add(botB);

      [-1, 1].forEach((side) => {
        const sBar = new THREE.Mesh(
          trackGeo(
            new RoundedBoxGeometry(
              borderW,
              Math.max(0.03, panelH - borderH * 2),
              depth,
              1,
              0.002
            )
          ),
          mat
        );
        sBar.position.x = side * (panelW / 2 - borderW / 2);
        enableShadows(sBar);
        grp.add(sBar);
      });

      addHandlelessRailTrim();
      return grp;
    }

    // 4. Contour (45-deg chamfered bevel picture rim) & Elements (architectural dark metallic frame)
    if (baseGeom === 'contour' || baseGeom === 'elements') {
      const bevelW = Math.min(doorProfileSpec.bevelWidthM || 0.018, panelW * 0.11);
      const bevelH = Math.min(doorProfileSpec.bevelWidthM || 0.018, panelH * 0.17);
      const isElem = baseGeom === 'elements';
      const coreThick = depth * 0.72;

      const core = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(panelW, panelH, coreThick, 2, 0.003)),
        isElem ? mats.applianceDark : recessMat
      );
      core.position.z = -depth * 0.12;
      enableShadows(core);
      grp.add(core);

      const rimMat = isElem ? mats.applianceDark : recessMat;
      const rimThickness = isElem ? depth * 0.36 : depth * 0.24;
      const rimZ = isElem ? depth * 0.36 : depth * 0.28;

      const topLip = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(panelW, bevelH, rimThickness, 1, 0.003)),
        rimMat
      );
      topLip.position.set(0, panelH / 2 - bevelH / 2, rimZ);
      enableShadows(topLip);
      grp.add(topLip);

      const botLip = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(panelW, bevelH, rimThickness, 1, 0.003)),
        rimMat
      );
      botLip.position.set(0, -panelH / 2 + bevelH / 2, rimZ);
      enableShadows(botLip);
      grp.add(botLip);

      [-1, 1].forEach((side) => {
        const sideLip = new THREE.Mesh(
          trackGeo(
            new RoundedBoxGeometry(
              bevelW,
              Math.max(0.03, panelH - bevelH * 2),
              rimThickness,
              1,
              0.003
            )
          ),
          rimMat
        );
        sideLip.position.set(side * (panelW / 2 - bevelW / 2), 0, rimZ);
        enableShadows(sideLip);
        grp.add(sideLip);
      });

      // Thin shadow kerf separating outer chamfer/frame from raised inner face
      const seamFrame = new THREE.Mesh(
        trackGeo(
          new THREE.BoxGeometry(
            Math.max(0.04, panelW - bevelW * 1.95),
            Math.max(0.03, panelH - bevelH * 1.95),
            depth * 0.2
          )
        ),
        shadowMat
      );
      seamFrame.position.z = depth * 0.33;
      grp.add(seamFrame);

      const faceInset = new THREE.Mesh(
        trackGeo(
          new RoundedBoxGeometry(
            Math.max(0.04, panelW - bevelW * 2.25),
            Math.max(0.03, panelH - bevelH * 2.25),
            depth * 0.26,
            2,
            0.003
          )
        ),
        mat
      );
      faceInset.position.z = depth * 0.39;
      enableShadows(faceInset);
      grp.add(faceInset);

      addHandlelessRailTrim();
      return grp;
    }

    // 5. Fluted Vertical Reeds (Japandi Timber / Milano Japandi Timber)
    if (baseGeom === 'fluted') {
      if (allowFluted && panelH >= 0.22) {
        const borderW = Math.min(doorProfileSpec.frameWidthM || 0.026, panelW * 0.1);
        const innerW = Math.max(0.08, panelW - borderW * 2);
        const innerH = Math.max(0.08, panelH - borderW * 1.3);
        const basePlate = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(panelW, panelH, depth * 0.65, 2, 0.003)),
          shadowMat
        );
        basePlate.position.z = -depth * 0.16;
        enableShadows(basePlate);
        grp.add(basePlate);

        const reedCount = Math.max(6, doorProfileSpec.reedCountPerDoor || 12);
        const step = innerW / reedCount;
        const slatW = step * 0.68;
        const slatGeo = trackGeo(
          new RoundedBoxGeometry(slatW, innerH, depth * 0.5, 1, slatW * 0.38)
        );
        for (let r = 0; r < reedCount; r++) {
          const sx = -innerW / 2 + (r + 0.5) * step;
          const slat = new THREE.Mesh(slatGeo, mat);
          slat.position.set(sx, 0, depth * 0.26);
          enableShadows(slat);
          grp.add(slat);
        }

        [-1, 1].forEach((side) => {
          const outerBar = new THREE.Mesh(
            trackGeo(new RoundedBoxGeometry(borderW, panelH, depth, 2, 0.003)),
            mat
          );
          outerBar.position.x = side * (panelW / 2 - borderW / 2);
          enableShadows(outerBar);
          grp.add(outerBar);
        });
      } else {
        const fallbackSlab = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(panelW, panelH, depth, 2, 0.004)),
          mat
        );
        enableShadows(fallbackSlab);
        grp.add(fallbackSlab);
      }
      addHandlelessRailTrim();
      return grp;
    }

    // 6. Shaker Family (Classic, Chelsea, Denver, Slim, Super Slim, 5-Piece, Forest, Timber),
    //    Beverley Timber (chamfered shoulder), Country (tongue-and-groove), & Georgian (raised panel + inner bead)
    const stileW = Math.min(doorProfileSpec.frameWidthM || 0.062, panelW * 0.2);
    const railH = Math.min(
      doorProfileSpec.frameWidthM || 0.062,
      panelH * (panelH < 0.32 ? 0.22 : 0.19)
    );
    const recessD = Math.max(
      0.01,
      Math.min((doorProfileSpec.recessDepthM || 0.0085) * 1.4, depth * 0.52)
    );
    const centerW = Math.max(0.04, panelW - stileW * 2);
    const centerH = Math.max(0.035, panelH - railH * 2);

    const centerPanel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(centerW + 0.006, centerH + 0.006, depth - recessD)),
      recessMat
    );
    centerPanel.position.z = -recessD / 2;
    enableShadows(centerPanel);
    grp.add(centerPanel);

    // Subtle crisp inner shadow reveal kerf around recessed panel so stiles/rails read clearly on all finishes
    const revealZ = depth / 2 - recessD + 0.0014;
    [-1, 1].forEach((side) => {
      const vReveal = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.004, centerH + 0.002, 0.0025)),
        shadowMat
      );
      vReveal.position.set(side * (centerW / 2 - 0.002), 0, revealZ);
      grp.add(vReveal);
    });
    [-1, 1].forEach((vy) => {
      const hReveal = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(centerW + 0.002, 0.004, 0.0025)),
        shadowMat
      );
      hReveal.position.set(0, vy * (centerH / 2 - 0.002), revealZ);
      grp.add(hReveal);
    });

    // Outer stiles & horizontal rails
    const leftStile = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(stileW, panelH, depth, 2, 0.003)),
      mat
    );
    leftStile.position.x = -panelW / 2 + stileW / 2;
    enableShadows(leftStile);
    grp.add(leftStile);

    const rightStile = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(stileW, panelH, depth, 2, 0.003)),
      mat
    );
    rightStile.position.x = panelW / 2 - stileW / 2;
    enableShadows(rightStile);
    grp.add(rightStile);

    const topRail = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(centerW + 0.002, railH, depth, 2, 0.003)),
      mat
    );
    topRail.position.y = panelH / 2 - railH / 2;
    enableShadows(topRail);
    grp.add(topRail);

    const botRail = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(centerW + 0.002, railH, depth, 2, 0.003)),
      mat
    );
    botRail.position.y = -panelH / 2 + railH / 2;
    enableShadows(botRail);
    grp.add(botRail);

    // 5-piece corner stile-rail mortise seam lines on front face
    if (doorProfileSpec.hasFivePieceJoints && panelH >= 0.24) {
      [-1, 1].forEach((sx) => {
        [panelH / 2 - railH, -panelH / 2 + railH].forEach((sy) => {
          const seam = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(stileW - 0.003, 0.003, 0.0025)),
            shadowMat
          );
          seam.position.set(sx * (panelW / 2 - stileW / 2), sy, depth / 2 + 0.0006);
          grp.add(seam);
        });
      });
    }

    // Stepped internal shoulder (Shaker Denver / Beverley Timber)
    if (doorProfileSpec.hasSteppedInnerShoulder && centerH > 0.06) {
      const stepW = Math.min(0.015, centerW * 0.16);
      const stepD = Math.max(0.0055, recessD * 0.56);
      const stepZ = depth / 2 - recessD + stepD / 2;
      [-1, 1].forEach((side) => {
        const vStep = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(stepW, centerH, stepD)),
          mat
        );
        vStep.position.set(side * (centerW / 2 - stepW / 2), 0, stepZ);
        enableShadows(vStep);
        grp.add(vStep);

        const vStepKerf = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.0025, centerH - stepW * 1.4, 0.002)),
          shadowMat
        );
        vStepKerf.position.set(
          side * (centerW / 2 - stepW - 0.001),
          0,
          depth / 2 - recessD + 0.0014
        );
        grp.add(vStepKerf);
      });
      [-1, 1].forEach((vy) => {
        const hStep = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(Math.max(0.02, centerW - stepW * 2), stepW, stepD)),
          mat
        );
        hStep.position.set(0, vy * (centerH / 2 - stepW / 2), stepZ);
        enableShadows(hStep);
        grp.add(hStep);

        const hStepKerf = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(Math.max(0.02, centerW - stepW * 2), 0.0025, 0.002)),
          shadowMat
        );
        hStepKerf.position.set(
          0,
          vy * (centerH / 2 - stepW - 0.001),
          depth / 2 - recessD + 0.0014
        );
        grp.add(hStepKerf);
      });
    }

    // Country tongue-and-groove vertical planks with crisp V-grooves
    if ((baseGeom === 'country' || doorProfileSpec.hasTongueGroove) && centerW > 0.09) {
      const plankCount = Math.max(4, Math.round(centerW / 0.068));
      const plankStep = centerW / plankCount;
      const plankW = plankStep * 0.85;
      const plankThick = recessD * 0.5;
      const plankGeo = trackGeo(
        new RoundedBoxGeometry(plankW, centerH - 0.004, plankThick, 1, 0.002)
      );
      const grooveGeo = trackGeo(
        new THREE.BoxGeometry(0.0035, centerH - 0.004, plankThick * 0.88)
      );
      const plankZ = depth / 2 - recessD + plankThick * 0.5;
      for (let p = 0; p < plankCount; p++) {
        const px = -centerW / 2 + (p + 0.5) * plankStep;
        const plank = new THREE.Mesh(plankGeo, recessMat);
        plank.position.set(px, 0, plankZ);
        enableShadows(plank);
        grp.add(plank);

        if (p < plankCount - 1) {
          const groove = new THREE.Mesh(grooveGeo, shadowMat);
          groove.position.set(-centerW / 2 + (p + 1) * plankStep, 0, plankZ + 0.0005);
          grp.add(groove);
        }
      }
    }

    // Georgian sculpted inner ovolo beading & raised center cathedral field
    if (baseGeom === 'georgian' || doorProfileSpec.hasRaisedCenterPanel) {
      if (centerW > 0.1 && centerH > 0.09) {
        const beadW = 0.012;
        const beadZ = depth / 2 - recessD * 0.22;
        [-1, 1].forEach((side) => {
          const vBead = new THREE.Mesh(
            trackGeo(new RoundedBoxGeometry(beadW, centerH, 0.007, 1, 0.003)),
            recessMat
          );
          vBead.position.set(side * (centerW / 2 - beadW / 2), 0, beadZ);
          enableShadows(vBead);
          grp.add(vBead);
        });
        [-1, 1].forEach((vy) => {
          const hBead = new THREE.Mesh(
            trackGeo(new RoundedBoxGeometry(Math.max(0.02, centerW - beadW * 2), beadW, 0.007, 1, 0.003)),
            recessMat
          );
          hBead.position.set(0, vy * (centerH / 2 - beadW / 2), beadZ);
          enableShadows(hBead);
          grp.add(hBead);
        });

        const fieldW = Math.max(0.04, centerW - 0.048);
        const fieldH = Math.max(0.04, centerH - 0.048);
        const shadowHalo = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(fieldW + 0.008, fieldH + 0.008, recessD * 0.55)),
          shadowMat
        );
        shadowHalo.position.z = depth / 2 - recessD * 0.62;
        grp.add(shadowHalo);

        const raisedField = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(fieldW, fieldH, recessD * 0.96, 2, 0.004)),
          mat
        );
        raisedField.position.z = depth / 2 - recessD * 0.36;
        enableShadows(raisedField);
        grp.add(raisedField);
      }
    }

    addHandlelessRailTrim();
    return grp;
  }

  function createCatalogSeatMesh(
    isLowVanity = false,
    benchWidth = 1.6
  ): THREE.Group {
    const mount = new THREE.Group();
    const sil = isLowVanity && seatingPack.silhouette === 'none'
      ? 'curved-boucle'
      : seatingPack.silhouette;

    if (sil === 'none') {
      return mount;
    }

    if (sil === 'banquette-bench' && !isLowVanity) {
      const w = Math.max(1.1, Math.min(2.6, benchWidth));
      const plinth = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w - 0.12, 0.18, 0.38, 2, 0.01)),
        mats.seatingFrame
      );
      plinth.position.set(0, 0.09, 0.02);
      enableShadows(plinth);
      mount.add(plinth);

      const seatSlab = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(w, 0.12, 0.48, 2, 0.03)),
        mats.seatingSeat
      );
      seatSlab.position.set(0, 0.44, 0.02);
      enableShadows(seatSlab);
      mount.add(seatSlab);

      const legs = [-w * 0.42, 0, w * 0.42];
      legs.forEach((lx) => {
        const leg = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.05, 0.24, 0.36)),
          mats.seatingFrame
        );
        leg.position.set(lx, 0.28, 0.02);
        enableShadows(leg);
        mount.add(leg);
      });

      const backH = 0.34;
      const segCount = Math.max(4, Math.round(w / 0.28));
      const segW = (w - 0.04) / segCount;
      for (let i = 0; i < segCount; i++) {
        const ch = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(segW - 0.01, backH, 0.09, 2, 0.028)),
          mats.seatingSeat
        );
        ch.position.set(-w / 2 + 0.02 + (i + 0.5) * segW, 0.62, 0.23);
        ch.rotation.x = 0.08;
        enableShadows(ch);
        mount.add(ch);
      }

      if (seatingPack.glbUrl) {
        asyncMounts.push(mount);
        hydrateMountWithOptionalGlb(
          mount,
          seatingPack.glbUrl,
          0.78,
          onAsyncAssetReady,
          (seatingPack.glbYawDeg || 0) + 180
        );
      }
      return mount;
    }

    const seatH = isLowVanity ? 0.46 : seatingPack.seatHeightM || 0.65;
    const legH = seatH - 0.04;
    const upVec = new THREE.Vector3(0, 1, 0);

    if (sil === 'saddle-wood') {
      const legGeo = trackGeo(new THREE.CylinderGeometry(0.017, 0.013, legH, 10));
      [
        [0.14, 0.12],
        [-0.14, 0.12],
        [0.14, -0.12],
        [-0.14, -0.12],
      ].forEach(([tx, tz]) => {
        const bx = tx * 1.32;
        const bz = tz * 1.32;
        const dir = new THREE.Vector3(tx - bx, legH, tz - bz).normalize();
        const leg = new THREE.Mesh(legGeo, mats.seatingFrame);
        leg.position.set((tx + bx) / 2, legH / 2, (tz + bz) / 2);
        leg.quaternion.setFromUnitVectors(upVec, dir);
        enableShadows(leg);
        mount.add(leg);
      });

      if (!isLowVanity) {
        const brassRail = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.32, 0.016, 0.018)),
          mats.hardware
        );
        brassRail.position.set(0, 0.22, -0.155);
        mount.add(brassRail);
      }

      // Contoured solid wood saddle seat pan with slightly upturned wings
      const centerPan = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.28, 0.042, 0.31, 2, 0.014)),
        mats.seatingSeat
      );
      centerPan.position.set(0, seatH - 0.01, 0);
      enableShadows(centerPan);
      mount.add(centerPan);

      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.11, 0.042, 0.3, 2, 0.014)),
          mats.seatingSeat
        );
        wing.position.set(side * 0.14, seatH + 0.004, 0);
        wing.rotation.z = side * 0.18;
        enableShadows(wing);
        mount.add(wing);
      });
    } else if (sil === 'velvet-brass') {
      const legGeo = trackGeo(new THREE.CylinderGeometry(0.013, 0.009, legH, 10));
      [
        Math.PI * 0.24,
        Math.PI * 0.76,
        Math.PI * 1.24,
        Math.PI * 1.76,
      ].forEach((ang) => {
        const tx = Math.cos(ang) * 0.15;
        const tz = Math.sin(ang) * 0.14;
        const bx = Math.cos(ang) * 0.19;
        const bz = Math.sin(ang) * 0.18;
        const dir = new THREE.Vector3(tx - bx, legH, tz - bz).normalize();
        const leg = new THREE.Mesh(legGeo, mats.seatingFrame);
        leg.position.set((tx + bx) / 2, legH / 2, (tz + bz) / 2);
        leg.quaternion.setFromUnitVectors(upVec, dir);
        enableShadows(leg);
        mount.add(leg);
      });

      const brassStretcher = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.165, 0.007, 8, 22)),
        mats.seatingFrame
      );
      brassStretcher.rotation.x = Math.PI / 2;
      brassStretcher.position.y = isLowVanity ? 0.16 : 0.22;
      mount.add(brassStretcher);

      const plushSeat = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.42, 0.085, 0.4, 2, 0.032)),
        mats.seatingSeat
      );
      plushSeat.position.set(0, seatH, 0);
      enableShadows(plushSeat);
      mount.add(plushSeat);

      // Tall sculpted velvet wrap backrest
      const backMesh = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.41, isLowVanity ? 0.22 : 0.28, 0.068, 2, 0.024)),
        mats.seatingSeat
      );
      backMesh.position.set(0, seatH + (isLowVanity ? 0.12 : 0.16), 0.17);
      backMesh.rotation.x = -0.1;
      enableShadows(backMesh);
      mount.add(backMesh);
    } else if (sil === 'wire-sled') {
      // Powder-coated sled base runners + vertical sled legs + wire backrest
      [-0.17, 0.17].forEach((sx) => {
        const runner = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.36, 8)),
          mats.seatingFrame
        );
        runner.rotation.x = Math.PI / 2;
        runner.position.set(sx, 0.008, 0);
        mount.add(runner);

        [-0.16, 0.16].forEach((sz) => {
          const post = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.007, 0.007, legH, 8)),
            mats.seatingFrame
          );
          post.position.set(sx, legH / 2, sz);
          enableShadows(post);
          mount.add(post);
        });
      });

      const footBar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.34, 8)),
        mats.seatingFrame
      );
      footBar.rotation.z = Math.PI / 2;
      footBar.position.set(0, isLowVanity ? 0.16 : 0.24, -0.16);
      mount.add(footBar);

      const slimPad = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.37, 0.036, 0.36, 2, 0.014)),
        mats.seatingSeat
      );
      slimPad.position.set(0, seatH - 0.02, 0);
      enableShadows(slimPad);
      mount.add(slimPad);

      if (!isLowVanity) {
        const topWire = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.175, 0.007, 8, 18, Math.PI)),
          mats.seatingFrame
        );
        topWire.position.set(0, seatH + 0.04, 0.165);
        topWire.rotation.x = -0.1;
        mount.add(topWire);

        [-0.12, -0.04, 0.04, 0.12].forEach((wx) => {
          const rib = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.18, 6)),
            mats.seatingFrame
          );
          rib.position.set(wx, seatH + 0.09, 0.165);
          rib.rotation.x = -0.1;
          mount.add(rib);
        });
      }
    } else {
      // Default: 'curved-boucle' sculpted designer bar stool
      const legSpreadTop = 0.135;
      const legSpreadBot = isLowVanity ? 0.165 : 0.185;
      const legGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.011, legH, 10));

      [
        Math.PI * 0.25,
        Math.PI * 0.75,
        Math.PI * 1.25,
        Math.PI * 1.75,
      ].forEach((ang) => {
        const topX = Math.cos(ang) * legSpreadTop;
        const topZ = Math.sin(ang) * legSpreadTop;
        const botX = Math.cos(ang) * legSpreadBot;
        const botZ = Math.sin(ang) * legSpreadBot;
        const legDir = new THREE.Vector3(
          topX - botX,
          legH,
          topZ - botZ
        ).normalize();

        const leg = new THREE.Mesh(legGeo, mats.seatingFrame);
        leg.position.set((topX + botX) / 2, legH / 2, (topZ + botZ) / 2);
        leg.quaternion.setFromUnitVectors(upVec, legDir);
        enableShadows(leg);
        mount.add(leg);
      });

      if (!isLowVanity) {
        const footRing = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.165, 0.0085, 8, 24)),
          mats.hardware
        );
        footRing.rotation.x = Math.PI / 2;
        footRing.position.y = 0.23;
        mount.add(footRing);
      }

      const seatCushion = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.39, 0.068, 0.37, 2, 0.028)),
        mats.seatingSeat
      );
      seatCushion.position.set(0, seatH - 0.01, 0);
      enableShadows(seatCushion);
      mount.add(seatCushion);

      const underPlate = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.014, 18)),
        mats.seatingFrame
      );
      underPlate.position.set(0, seatH - 0.048, 0);
      mount.add(underPlate);

      if (!isLowVanity) {
        const backWrap = new THREE.Mesh(chairBackGeo, mats.seatingSeat);
        backWrap.position.set(0, seatH + 0.06, -0.005);
        backWrap.rotation.y = Math.PI;
        enableShadows(backWrap);
        mount.add(backWrap);

        [-0.115, 0.115].forEach((px) => {
          const post = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.15, 10)),
            mats.seatingFrame
          );
          post.position.set(px, seatH + 0.045, 0.165);
          post.rotation.x = -0.14;
          mount.add(post);
        });
      }
    }

    if (seatingPack.glbUrl) {
      asyncMounts.push(mount);
      hydrateMountWithOptionalGlb(
        mount,
        seatingPack.glbUrl,
        seatH + (seatingPack.backrest ? 0.25 : 0.05),
        onAsyncAssetReady,
        (seatingPack.glbYawDeg || 0) + 180
      );
    }

    return mount;
  }

  function createWineBottleMesh(): THREE.Group {
    const g = new THREE.Group();
    const body = new THREE.Mesh(bottleBodyGeo, mats.wineBottle);
    body.rotation.x = Math.PI / 2;
    g.add(body);
    const neck = new THREE.Mesh(bottleNeckGeo, mats.wineBottle);
    neck.rotation.x = Math.PI / 2;
    neck.position.z = 0.15;
    g.add(neck);
    return g;
  }

  function createPottedPlantMesh(
    scale = 1,
    potStyle: 'ceramic' | 'terracotta' = 'terracotta'
  ): THREE.Group {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(
      potLatheGeo,
      potStyle === 'ceramic' ? mats.ceramicWhite : mats.terracottaPot
    );
    enableShadows(pot);
    g.add(pot);

    const soil = new THREE.Mesh(soilDiskGeo, mats.pottingSoil);
    soil.position.y = 0.091;
    g.add(soil);

    const leafSpecs = [
      { yaw: 0.0, tilt: 0.42, s: 1.05, r: 0.008 },
      { yaw: 1.05, tilt: 0.56, s: 1.12, r: 0.014 },
      { yaw: 2.1, tilt: 0.36, s: 0.94, r: 0.006 },
      { yaw: 3.15, tilt: 0.68, s: 1.15, r: 0.016 },
      { yaw: 4.2, tilt: 0.48, s: 1.0, r: 0.012 },
      { yaw: 5.25, tilt: 0.62, s: 1.08, r: 0.015 },
      { yaw: 0.52, tilt: 0.96, s: 0.92, r: 0.025 },
      { yaw: 2.62, tilt: 1.04, s: 0.88, r: 0.028 },
      { yaw: 4.72, tilt: 0.98, s: 0.96, r: 0.026 },
    ];
    leafSpecs.forEach((spec, idx) => {
      const stemPivot = new THREE.Group();
      stemPivot.rotation.y = spec.yaw;
      const blade = new THREE.Mesh(
        leafBladeGeo,
        idx % 2 === 0 ? mats.foliageLeaf : mats.foliageLight
      );
      blade.position.set(0, 0.088, spec.r);
      blade.rotation.x = spec.tilt;
      blade.scale.setScalar(spec.s);
      enableShadows(blade);
      stemPivot.add(blade);
      g.add(stemPivot);
    });

    g.scale.setScalar(scale);
    return g;
  }

  function createUtensilCrockMesh(): THREE.Group {
    const g = new THREE.Group();
    const crock = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.044, 0.145, 18)),
      mats.ceramicWhite
    );
    crock.position.y = 0.0725;
    enableShadows(crock);
    g.add(crock);

    const crockRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.046, 0.0055, 8, 18)),
      mats.copperCookware
    );
    crockRim.rotation.x = Math.PI / 2;
    crockRim.position.y = 0.144;
    g.add(crockRim);

    const crockHollow = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.006, 16)),
      mats.applianceDark
    );
    crockHollow.position.y = 0.144;
    g.add(crockHollow);

    // 1. Wooden spoon
    const spoonGrp = new THREE.Group();
    spoonGrp.position.set(-0.015, 0.12, -0.01);
    spoonGrp.rotation.set(0.14, 0.2, 0.18);
    const sShaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.0045, 0.004, 0.18, 8)),
      mats.woodProp
    );
    sShaft.position.y = 0.05;
    spoonGrp.add(sShaft);
    const sHead = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.032, 0.046, 0.008, 2, 0.004)),
      mats.woodProp
    );
    sHead.position.y = 0.15;
    spoonGrp.add(sHead);
    g.add(spoonGrp);

    // 2. Brushed stainless spatula turner
    const spatGrp = new THREE.Group();
    spatGrp.position.set(0.016, 0.12, 0.012);
    spatGrp.rotation.set(-0.16, -0.3, -0.15);
    const spHandle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.005, 0.0045, 0.12, 8)),
      mats.woodProp
    );
    spHandle.position.y = 0.025;
    spatGrp.add(spHandle);
    const spBlade = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.042, 0.058, 0.004, 1, 0.002)),
      mats.sinkChrome
    );
    spBlade.position.y = 0.13;
    spatGrp.add(spBlade);
    g.add(spatGrp);

    // 3. Copper whisk
    const whiskGrp = new THREE.Group();
    whiskGrp.position.set(0.01, 0.12, -0.016);
    whiskGrp.rotation.set(0.12, 0.5, -0.18);
    const wHandle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.007, 0.006, 0.095, 10)),
      mats.copperCookware
    );
    wHandle.position.y = 0.025;
    whiskGrp.add(wHandle);
    const wLoops = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.02, 0.0025, 6, 14)),
      mats.sinkChrome
    );
    wLoops.position.y = 0.095;
    whiskGrp.add(wLoops);
    g.add(whiskGrp);

    // 4. Stainless soup ladle
    const ladleGrp = new THREE.Group();
    ladleGrp.position.set(-0.012, 0.12, 0.014);
    ladleGrp.rotation.set(-0.18, 0.4, 0.12);
    const lStem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 8)),
      mats.sinkChrome
    );
    lStem.position.y = 0.05;
    ladleGrp.add(lStem);
    const lCup = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.024, 0.016, 0.024, 12)),
      mats.sinkChrome
    );
    lCup.position.set(0, 0.135, 0.014);
    lCup.rotation.x = Math.PI / 2;
    ladleGrp.add(lCup);
    g.add(ladleGrp);

    enableShadows(g);
    return g;
  }

  function createKnifeBlockMesh(): THREE.Group {
    const g = new THREE.Group();
    const pad = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.092, 0.012, 0.13, 2, 0.003)),
      mats.woodProp
    );
    pad.position.y = 0.006;
    g.add(pad);

    const block = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.086, 0.165, 0.115, 2, 0.008)),
      mats.woodProp
    );
    block.position.set(0, 0.085, -0.005);
    block.rotation.x = 0.24;
    enableShadows(block);
    g.add(block);

    [-0.022, 0, 0.022].forEach((kx, idx) => {
      const kHandle = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.014, 0.085 - idx * 0.01, 0.024, 2, 0.004)),
        mats.cooktopGlass
      );
      kHandle.position.set(kx, 0.185 - idx * 0.006, 0.022);
      kHandle.rotation.x = 0.24;
      g.add(kHandle);

      const bolster = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.015, 0.012, 0.025)),
        mats.sinkChrome
      );
      bolster.position.set(kx, 0.145, 0.012);
      bolster.rotation.x = 0.24;
      g.add(bolster);
    });
    return g;
  }

  function createEspressoMachineMesh(): THREE.Group {
    const g = new THREE.Group();
    const chassis = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.24, 0.24, 0.25, 2, 0.014)),
      mats.applianceSteel
    );
    chassis.position.set(0, 0.13, -0.015);
    enableShadows(chassis);
    g.add(chassis);

    const dripTray = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.23, 0.028, 0.11, 2, 0.005)),
      mats.applianceDark
    );
    dripTray.position.set(0, 0.014, 0.1);
    g.add(dripTray);

    const dripGrate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.21, 0.004, 0.09)),
      mats.sinkChrome
    );
    dripGrate.position.set(0, 0.029, 0.1);
    g.add(dripGrate);

    const groupHead = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.032, 0.034, 16)),
      mats.sinkChrome
    );
    groupHead.position.set(0, 0.145, 0.115);
    g.add(groupHead);

    const portaHandle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.009, 0.011, 0.11, 10)),
      mats.woodProp
    );
    portaHandle.rotation.x = Math.PI / 2;
    portaHandle.position.set(0, 0.132, 0.165);
    g.add(portaHandle);

    const gauge = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 16)),
      mats.ceramicWhite
    );
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(-0.06, 0.19, 0.11);
    g.add(gauge);

    [-0.045, 0.045].forEach((cx) => {
      const cup = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.022, 0.018, 0.042, 12)),
        mats.ceramicWhite
      );
      cup.position.set(cx, 0.272, -0.01);
      g.add(cup);
    });

    return g;
  }

  function createSpiceJarTrioMesh(): THREE.Group {
    const g = new THREE.Group();
    [-0.06, 0, 0.06].forEach((sx, idx) => {
      const jar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.075 + (idx % 2) * 0.018, 14)),
        mats.glassFront
      );
      jar.position.set(sx, 0.04, (idx % 2) * 0.02);
      jar.renderOrder = 10;
      g.add(jar);

      const spiceFill = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.045, 12)),
        idx === 0 ? mats.garmentTerracotta : idx === 1 ? mats.foliageLeaf : mats.woodProp
      );
      spiceFill.position.set(sx, 0.024, (idx % 2) * 0.02);
      g.add(spiceFill);

      const lid = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.023, 0.023, 0.012, 14)),
        mats.woodProp
      );
      lid.position.set(sx, 0.08 + (idx % 2) * 0.018, (idx % 2) * 0.02);
      g.add(lid);
    });
    return g;
  }

  function createCookingPotMesh(enameled = false): THREE.Group {
    const g = new THREE.Group();
    const copperBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.089, 0.086, 0.016, 22)),
      mats.copperCookware
    );
    copperBase.position.y = 0.008;
    g.add(copperBase);

    const body = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.095, 0.089, 0.092, 22)),
      enameled ? mats.accentPot : mats.applianceSteel
    );
    body.position.y = 0.062;
    enableShadows(body);
    g.add(body);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.026, 0.0045, 6, 14, Math.PI)),
        mats.sinkChrome
      );
      ear.rotation.z = side * (Math.PI / 2);
      ear.position.set(side * 0.095, 0.085, 0);
      g.add(ear);
    });

    const lid = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.094, 0.018, 22)),
      enameled ? mats.accentPot : mats.glassFront
    );
    lid.position.y = 0.116;
    if (!enameled) lid.renderOrder = 10;
    g.add(lid);

    const lidRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.095, 0.004, 6, 22)),
      mats.sinkChrome
    );
    lidRim.rotation.x = Math.PI / 2;
    lidRim.position.y = 0.108;
    g.add(lidRim);

    const lidKnob = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.016, 0.011, 0.018, 14)),
      mats.copperCookware
    );
    lidKnob.position.y = 0.132;
    g.add(lidKnob);

    return g;
  }

  function createKettleMesh(): THREE.Group {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.056, 0.072, 0.135, 20)),
      mats.cooktopGlass
    );
    body.position.y = 0.068;
    enableShadows(body);
    g.add(body);

    const steelRing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.073, 0.074, 0.014, 20)),
      mats.copperCookware
    );
    steelRing.position.y = 0.007;
    g.add(steelRing);

    const lid = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.056, 0.012, 18)),
      mats.sinkChrome
    );
    lid.position.y = 0.14;
    g.add(lid);

    const finial = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.01, 0.008, 0.016, 12)),
      mats.copperCookware
    );
    finial.position.y = 0.154;
    g.add(finial);

    const spout = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.006, 0.01, 0.085, 10)),
      mats.sinkChrome
    );
    spout.position.set(0.062, 0.095, 0);
    spout.rotation.z = -0.68;
    g.add(spout);

    const handle = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.045, 0.006, 8, 16, Math.PI * 1.1)),
      mats.applianceDark
    );
    handle.rotation.z = -Math.PI * 0.55;
    handle.position.set(-0.056, 0.085, 0);
    g.add(handle);

    return g;
  }

  function createHangingGarmentMesh(
    clothMat: THREE.Material,
    styleVariant: 'tailored-coats' | 'long-dresses' | 'casual-shirts' | 'suits-jackets' = 'tailored-coats'
  ): THREE.Group {
    const g = new THREE.Group();
    const hook = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.013, 0.0028, 6, 12, Math.PI * 1.35)),
      mats.hardware
    );
    hook.position.set(0, 0.004, 0);
    hook.rotation.y = Math.PI / 2;
    g.add(hook);

    const hangerStem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.003, 0.003, 0.024, 6)),
      mats.hardware
    );
    hangerStem.position.set(0, -0.018, 0);
    g.add(hangerStem);

    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.012, 0.016, 0.16, 1, 0.004)),
        mats.woodProp
      );
      arm.position.set(0, -0.048, side * 0.072);
      arm.rotation.x = side * 0.24;
      g.add(arm);
    });

    const isLongDress = styleVariant === 'long-dresses';
    const isJacket =
      styleVariant === 'suits-jackets' || styleVariant === 'tailored-coats';
    const torsoH = isLongDress ? 0.94 : isJacket ? 0.54 : 0.44;
    const torsoW = isJacket ? 0.058 : 0.042;

    const shoulderYoke = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(torsoW, 0.068, 0.34, 2, 0.016)),
      clothMat
    );
    shoulderYoke.position.set(0, -0.085, 0);
    enableShadows(shoulderYoke);
    g.add(shoulderYoke);

    const collar = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.044, 0.032, 0.11, 2, 0.008)),
      isJacket ? mats.garmentCream : clothMat
    );
    collar.position.set(0, -0.048, 0);
    g.add(collar);

    const torso = new THREE.Mesh(
      trackGeo(
        new RoundedBoxGeometry(
          torsoW,
          torsoH,
          isLongDress ? 0.38 : isJacket ? 0.33 : 0.31,
          2,
          0.014
        )
      ),
      clothMat
    );
    torso.position.set(0, -0.09 - torsoH / 2, 0);
    enableShadows(torso);
    g.add(torso);

    [-1, 1].forEach((side) => {
      const sleeve = new THREE.Mesh(
        trackGeo(
          new RoundedBoxGeometry(
            isJacket ? 0.05 : 0.036,
            isJacket ? 0.42 : 0.34,
            0.062,
            2,
            0.014
          )
        ),
        clothMat
      );
      sleeve.position.set(0, isJacket ? -0.29 : -0.25, side * 0.175);
      sleeve.rotation.x = side * -0.06;
      enableShadows(sleeve);
      g.add(sleeve);
    });

    return g;
  }

  function createFoldedStackMesh(layerCount = 3): THREE.Group {
    const g = new THREE.Group();
    const safeLayers = Math.max(2, Math.min(6, layerCount));
    for (let idx = 0; idx < safeLayers; idx++) {
      const mat = mats.garmentAccents[idx % mats.garmentAccents.length];
      const fold = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.24, 0.042, 0.27, 2, 0.015)),
        mat
      );
      fold.position.y = 0.021 + idx * 0.041;
      fold.rotation.y = (idx % 2 === 0 ? 1 : -1) * 0.03;
      enableShadows(fold);
      g.add(fold);
    }
    return g;
  }

  function createFootwearPairMesh(
    angled = true,
    accentMat: THREE.Material = mats.leatherBag
  ): THREE.Group {
    const g = new THREE.Group();
    [-0.058, 0.058].forEach((sx) => {
      const shoeGrp = new THREE.Group();
      const vamp = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.082, 0.05, 0.22, 2, 0.02)),
        accentMat
      );
      vamp.position.set(0, 0.025, 0);
      enableShadows(vamp);
      shoeGrp.add(vamp);

      const sole = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.086, 0.012, 0.226, 1, 0.004)),
        mats.ceramicWhite
      );
      sole.position.set(0, 0.006, 0);
      shoeGrp.add(sole);

      shoeGrp.position.x = sx;
      if (angled) shoeGrp.rotation.x = 0.22;
      g.add(shoeGrp);
    });
    return g;
  }

  function createHandbagMesh(bagMat: THREE.Material = mats.leatherBag): THREE.Group {
    const g = new THREE.Group();
    const tote = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.096, 0.145, 0.22, 2, 0.016)),
      bagMat
    );
    tote.position.y = 0.0725;
    enableShadows(tote);
    g.add(tote);

    const clasp = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.012, 0.022, 0.032)),
      mats.hardware
    );
    clasp.position.set(0.048, 0.1, 0);
    g.add(clasp);

    [-0.026, 0.026].forEach((hx) => {
      const strap = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.044, 0.0055, 6, 14, Math.PI)),
        bagMat
      );
      strap.rotation.y = Math.PI / 2;
      strap.position.set(hx, 0.14, 0);
      g.add(strap);
    });
    return g;
  }

  function createBaseModule(
    width: number,
    kind: KitchenModuleKind,
    glbUrl?: string | null
  ): THREE.Group {
    const unit = new THREE.Group();
    const effectiveGlbUrl = isDoorStyledCabinetGlb(glbUrl) ? null : glbUrl;

    if (effectiveGlbUrl) {
      const isSimsSelfContained = effectiveGlbUrl.includes('/sims4-');
      const targetH = effectiveGlbUrl.includes('sims4-sink-cabinet')
        ? 1.24
        : effectiveGlbUrl.includes('sims4-range-stove')
        ? 1.05
        : isSimsSelfContained
        ? 0.9
        : 0.858;
      const glbMount = new THREE.Group();
      unit.add(glbMount);
      asyncMounts.push(glbMount);

      // Instant lightweight placeholder matching selected finishes so blocks show up on frame 1
      const phDepth = isSimsSelfContained ? 0.6 : 0.58;
      const phBody = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - 0.014, 0.858, phDepth)),
        mats.cabinetFront
      );
      phBody.position.set(0, 0.429, 0);
      enableShadows(phBody);
      glbMount.add(phBody);

      if (isSimsSelfContained) {
        const phTopGeo = trackGeo(new THREE.BoxGeometry(width - 0.004, 0.042, phDepth + 0.02));
        applyWorldSpaceBoxUVs(phTopGeo);
        const phTop = new THREE.Mesh(
          phTopGeo,
          kind === 'base-hob' ? mats.cooktopGlass : mats.countertop
        );
        phTop.position.set(0, 0.88, 0.01);
        glbMount.add(phTop);
      }

      hydrateMountWithOptionalGlb(
        glbMount,
        effectiveGlbUrl,
        targetH,
        onAsyncAssetReady,
        0,
        width - 0.01,
        isSimsSelfContained ? 0.62 : 0.58,
        true,
        mats
      );
      return unit;
    }
    const depth = 0.58;
    const plinthH = 0.1;
    const bodyH = 0.76;

    const isHob = kind === 'base-hob';
    const isSink = kind === 'base-sink';
    const isDrawerStack = kind === 'base-drawers' || isHob;
    const isDishwasher = kind === 'base-dishwasher';
    const isWine = kind === 'base-wine';
    const isOpenShelves = kind === 'base-open-shelves';

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width, plinthH, depth - 0.06)),
      mats.plinth
    );
    plinth.position.set(0, plinthH / 2, -0.02);
    enableShadows(plinth);
    unit.add(plinth);

    const frontZ = depth / 2 + 0.011;

    if (isWine || isOpenShelves) {
      // Open-front recessed carcass with visible side & back walls
      const wallThick = 0.02;
      const sideGeo = trackGeo(new THREE.BoxGeometry(wallThick, bodyH, depth));
      const leftSide = new THREE.Mesh(sideGeo, mats.cabinetCarcass);
      leftSide.position.set(-width / 2 + wallThick / 2, plinthH + bodyH / 2, 0);
      enableShadows(leftSide);
      unit.add(leftSide);

      const rightSide = new THREE.Mesh(sideGeo, mats.cabinetCarcass);
      rightSide.position.set(width / 2 - wallThick / 2, plinthH + bodyH / 2, 0);
      enableShadows(rightSide);
      unit.add(rightSide);

      const backMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - wallThick * 2, bodyH, 0.02)),
        isWine ? mats.applianceDark : mats.cabinetCarcass
      );
      backMesh.position.set(0, plinthH + bodyH / 2, -depth / 2 + 0.01);
      enableShadows(backMesh);
      unit.add(backMesh);

      const botShelf = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - wallThick * 2, 0.022, depth - 0.02)),
        mats.cabinetCarcass
      );
      botShelf.position.set(0, plinthH + 0.011, 0);
      unit.add(botShelf);

      const topShelf = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - wallThick * 2, 0.022, depth - 0.02)),
        mats.cabinetCarcass
      );
      topShelf.position.set(0, plinthH + bodyH - 0.011, 0);
      unit.add(topShelf);

      if (isWine) {
        [0.2, 0.4, 0.6].forEach((ry) => {
          const rack = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(width - 0.05, 0.018, depth - 0.08)),
            mats.linenWarm
          );
          rack.position.set(0, plinthH + ry, 0.01);
          unit.add(rack);

          [-0.14, 0, 0.14].forEach((bx) => {
            const bottle = createWineBottleMesh();
            bottle.position.set(bx, plinthH + ry + 0.048, -0.02);
            unit.add(bottle);
          });
        });

        const pivot = new THREE.Group();
        const doorW = width - 0.012;
        const doorH = bodyH - 0.012;
        pivot.position.set(-doorW / 2, plinthH + bodyH / 2, frontZ);

        const glassDoor = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(doorW, doorH, 0.014)),
          mats.glassFront
        );
        glassDoor.position.set(doorW / 2, 0, 0);
        glassDoor.renderOrder = 10;
        pivot.add(glassDoor);

        const handle = createHandleMesh(true, 0.24);
        handle.position.set(doorW - 0.045, 0, 0.016);
        pivot.add(handle);

        unit.add(pivot);
        articulatedParts.push({
          object: pivot,
          type: 'door-left',
          baseValue: 0,
          openDelta: -0.78,
        });
      } else {
        // Open display shelves with stacked plates, bowls, spice jars, and a herb plant
        [0.25, 0.51].forEach((sy, idx) => {
          const shelf = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(width - 0.045, 0.022, depth - 0.04)),
            mats.cabinetFront
          );
          shelf.position.set(0, plinthH + sy, 0.01);
          enableShadows(shelf);
          unit.add(shelf);

          for (let p = 0; p < 3; p++) {
            const plate = new THREE.Mesh(
              plateGeo,
              idx % 2 === 0 ? mats.ceramicWhite : mats.linenWarm
            );
            plate.position.set(-0.13, plinthH + sy + 0.02 + p * 0.018, 0.05);
            enableShadows(plate);
            unit.add(plate);
          }

          if (idx === 1) {
            const shelfPlant = createPottedPlantMesh(0.7, 'terracotta');
            shelfPlant.position.set(0.14, plinthH + sy + 0.011, 0.07);
            unit.add(shelfPlant);
          } else {
            const bowl = new THREE.Mesh(bowlGeo, mats.ceramicWhite);
            bowl.position.set(0.12, plinthH + sy + 0.036, 0.05);
            enableShadows(bowl);
            unit.add(bowl);

            const mug = new THREE.Mesh(mugGeo, mats.terracottaPot);
            mug.position.set(0.01, plinthH + sy + 0.049, 0.09);
            enableShadows(mug);
            unit.add(mug);
          }
        });
      }
    } else {
      const carcass = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - 0.004, bodyH, depth)),
        mats.cabinetCarcass
      );
      carcass.position.set(0, plinthH + bodyH / 2, 0);
      enableShadows(carcass);
      unit.add(carcass);

      if (isDrawerStack) {
        const drawerHeights = [0.28, 0.28, 0.18];
        let currentY = plinthH + 0.005;
        drawerHeights.forEach((dH, idx) => {
          const drawerGroup = new THREE.Group();
          drawerGroup.position.set(0, currentY + dH / 2, frontZ);

          const face = createProfiledDoorPanel(
            width - 0.008,
            dH - 0.006,
            0.022,
            mats.cabinetFront,
            false
          );
          drawerGroup.add(face);

          const handle = createHandleMesh(false, width - 0.03);
          if (handleStyle === 'gola-handleless') {
            handle.position.set(0, dH * 0.44, 0.01);
          } else {
            handle.position.set(0, dH * 0.22, 0.018);
          }
          enableShadows(handle);
          drawerGroup.add(handle);

          unit.add(drawerGroup);
          if (idx >= 1) {
            articulatedParts.push({
              object: drawerGroup,
              type: 'drawer',
              baseValue: frontZ,
              openDelta: 0.22 + idx * 0.04,
            });
          }
          currentY += dH;
        });
      } else if (isDishwasher) {
        const doorW = width - 0.01;
        const lowerH = bodyH - 0.14;
        // Brushed stainless outer trim frame + recessed cabinet/stainless inner door
        const steelDoorFrame = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(doorW, lowerH, 0.016, 2, 0.004)),
          mats.applianceSteel
        );
        steelDoorFrame.position.set(0, plinthH + lowerH / 2 + 0.004, frontZ - 0.004);
        enableShadows(steelDoorFrame);
        unit.add(steelDoorFrame);

        const lowerPanel = createProfiledDoorPanel(
          doorW - 0.026,
          lowerH - 0.024,
          0.02,
          mats.cabinetFront,
          false,
          false
        );
        lowerPanel.position.set(0, plinthH + lowerH / 2 + 0.004, frontZ + 0.002);
        enableShadows(lowerPanel);
        unit.add(lowerPanel);

        // Brushed stainless top control fascia with tilted dark-glass OLED cycle display
        const fascia = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(doorW, 0.132, 0.024, 2, 0.004)),
          mats.applianceSteel
        );
        fascia.position.set(0, plinthH + bodyH - 0.068, frontZ);
        enableShadows(fascia);
        unit.add(fascia);

        const oledConsole = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(doorW - 0.04, 0.046, 0.008, 2, 0.002)),
          mats.cooktopGlass
        );
        oledConsole.position.set(0, plinthH + bodyH - 0.042, frontZ + 0.011);
        unit.add(oledConsole);

        const timerReadout = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.054, 0.014, 0.004)),
          mats.ledStrip
        );
        timerReadout.position.set(0, plinthH + bodyH - 0.042, frontZ + 0.015);
        unit.add(timerReadout);

        // Recessed dark handle pocket cup + heavy sculpted chrome bar pull with standoffs
        const pocketTrim = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(width - 0.12, 0.032, 0.01, 2, 0.003)),
          mats.applianceDark
        );
        pocketTrim.position.set(0, plinthH + bodyH - 0.098, frontZ + 0.01);
        unit.add(pocketTrim);

        if (showHandles) {
          const dwHandle = new THREE.Mesh(
            trackGeo(new RoundedBoxGeometry(width - 0.13, 0.013, 0.015, 2, 0.004)),
            mats.sinkChrome
          );
          dwHandle.position.set(0, plinthH + bodyH - 0.104, frontZ + 0.024);
          enableShadows(dwHandle);
          unit.add(dwHandle);

          [-0.16, 0.16].forEach((sx) => {
            const dwPost = new THREE.Mesh(standoffGeo, mats.sinkChrome);
            dwPost.rotation.x = Math.PI / 2;
            dwPost.position.set(sx, plinthH + bodyH - 0.104, frontZ + 0.014);
            unit.add(dwPost);
          });
        }

        [-0.21, -0.15, -0.09, 0.09, 0.15, 0.21].forEach((bx) => {
          const btn = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 12)),
            mats.sinkChrome
          );
          btn.rotation.x = Math.PI / 2;
          btn.position.set(bx, plinthH + bodyH - 0.042, frontZ + 0.014);
          unit.add(btn);
        });

        // Plinth stainless ventilation grille louvers
        for (let lv = 0; lv < 2; lv++) {
          const louver = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(width - 0.1, 0.008, 0.008)),
            mats.applianceSteel
          );
          louver.position.set(0, 0.034 + lv * 0.022, depth / 2 - 0.028);
          unit.add(louver);
        }
      } else {
        const pivot = new THREE.Group();
        const doorW = width - 0.008;
        const doorH = bodyH - 0.008;
        pivot.position.set(-doorW / 2, plinthH + bodyH / 2, frontZ);

        const doorMesh = createProfiledDoorPanel(
          doorW,
          doorH,
          0.022,
          mats.cabinetFront,
          true
        );
        doorMesh.position.set(doorW / 2, 0, 0);
        pivot.add(doorMesh);

        const handle = createHandleMesh(false, doorW - 0.02);
        if (handleStyle === 'gola-handleless') {
          handle.position.set(doorW * 0.5, doorH * 0.47, 0.01);
        } else if (handleStyle === 'knobs') {
          handle.position.set(doorW * 0.84, doorH * 0.36, 0.018);
        } else {
          handle.position.set(doorW * 0.5, doorH * 0.38, 0.018);
        }
        enableShadows(handle);
        pivot.add(handle);

        unit.add(pivot);
        articulatedParts.push({
          object: pivot,
          type: 'door-left',
          baseValue: 0,
          openDelta: -0.84,
        });
      }
    }

    if (isSink) {
      const sinkY = plinthH + bodyH + 0.042;
      // Stainless steel drop-in frame + sunken basin depth + drainer grooves + gooseneck mixer tap
      const outerFlange = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.54, 0.008, 0.45, 2, 0.004)),
        mats.sinkChrome
      );
      outerFlange.position.set(0, sinkY, 0.015);
      enableShadows(outerFlange);
      unit.add(outerFlange);

      // Raised bevel inner rim framing the basin & compact drainer board
      const rimThick = 0.014;
      const bowlW = 0.36;
      const bowlD = 0.37;
      const bowlX = -0.055;
      const rimH = 0.014;

      const basinFloor = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bowlW, 0.004, bowlD)),
        mats.sinkBasin
      );
      basinFloor.position.set(bowlX, sinkY + 0.003, 0.02);
      unit.add(basinFloor);

      [
        { x: bowlX, z: 0.02 - bowlD / 2, w: bowlW + rimThick, d: rimThick },
        { x: bowlX, z: 0.02 + bowlD / 2, w: bowlW + rimThick, d: rimThick },
        { x: bowlX - bowlW / 2, z: 0.02, w: rimThick, d: bowlD },
        { x: bowlX + bowlW / 2, z: 0.02, w: rimThick, d: bowlD },
      ].forEach((wall) => {
        const wMesh = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(wall.w, rimH, wall.d)),
          mats.sinkChrome
        );
        wMesh.position.set(wall.x, sinkY + rimH / 2, wall.z);
        unit.add(wMesh);
      });

      // Chrome basket strainer drain
      const drainRing = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.004, 18)),
        mats.sinkChrome
      );
      drainRing.position.set(bowlX, sinkY + 0.006, 0.02);
      unit.add(drainRing);
      const drainHole = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.005, 14)),
        mats.castIron
      );
      drainHole.position.set(bowlX, sinkY + 0.0065, 0.02);
      unit.add(drainHole);

      // Brushed steel drainer grooves on right side of sink deck
      for (let g = 0; g < 4; g++) {
        const rib = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.006, 0.003, 0.31)),
          mats.sinkBasin
        );
        rib.position.set(0.15 + g * 0.028, sinkY + 0.005, 0.02);
        unit.add(rib);
      }

      // Real extracted 3D gooseneck mixer tap (with procedural fallback child while streaming)
      const faucetGlbMount = new THREE.Group();
      faucetGlbMount.position.set(bowlX, sinkY, -0.155);
      unit.add(faucetGlbMount);
      asyncMounts.push(faucetGlbMount);

      const faucetBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.022, 0.026, 0.022, 16)),
        mats.sinkChrome
      );
      faucetBase.position.set(0, 0.015, -0.02);
      faucetGlbMount.add(faucetBase);

      const faucetNeck = new THREE.Mesh(faucetNeckGeo, mats.sinkChrome);
      faucetNeck.position.set(0, 0.014, -0.02);
      enableShadows(faucetNeck);
      faucetGlbMount.add(faucetNeck);

      const nozzle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.013, 0.015, 0.024, 12)),
        mats.sinkChrome
      );
      nozzle.position.set(0, 0.215, 0.145);
      nozzle.rotation.x = 0.45;
      faucetGlbMount.add(nozzle);

      const mixerLever = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.012, 0.065, 0.014, 2, 0.004)),
        mats.sinkChrome
      );
      mixerLever.position.set(0.032, 0.055, -0.015);
      mixerLever.rotation.z = -0.35;
      faucetGlbMount.add(mixerLever);

      hydrateMountWithOptionalGlb(
        faucetGlbMount,
        '/models/extracted/atelier-gooseneck-faucet.glb',
        0.36,
        onAsyncAssetReady,
        0,
        0.32,
        0.26,
        false,
        mats
      );

      const soapBody = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.075, 14)),
        mats.applianceSteel
      );
      soapBody.position.set(0.18, sinkY + 0.04, -0.165);
      unit.add(soapBody);
      const soapSpout = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.01, 0.01, 0.036)),
        mats.sinkChrome
      );
      soapSpout.position.set(0.18, sinkY + 0.088, -0.15);
      unit.add(soapSpout);
    }

    if (isHob) {
      const hobY = plinthH + bodyH + 0.042;
      // Crisp 600mm dark glass induction cooktop bezel stays beneath the extracted cookware
      const glassPlate = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.55, 0.012, 0.49, 2, 0.004)),
        mats.cooktopGlass
      );
      glassPlate.position.set(0, hobY + 0.002, 0.015);
      enableShadows(glassPlate);
      unit.add(glassPlate);

      const glassTrim = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.562, 0.008, 0.502, 1, 0.002)),
        mats.applianceSteel
      );
      glassTrim.position.set(0, hobY - 0.001, 0.015);
      unit.add(glassTrim);

      const hobGlbMount = new THREE.Group();
      hobGlbMount.position.set(0, hobY + 0.008, 0.015);
      unit.add(hobGlbMount);
      asyncMounts.push(hobGlbMount);

      // Procedural fallback burners + pot while extracted block GLB streams in
      const offsets = [
        { x: -0.13, z: -0.105, scale: 1.05 },
        { x: 0.11, z: -0.105, scale: 0.85 },
        { x: -0.13, z: 0.105, scale: 0.85 },
        { x: 0.11, z: 0.105, scale: 1.15 },
      ];
      offsets.forEach(({ x: ox, z: oz, scale }) => {
        const bBase = new THREE.Mesh(burnerBaseGeo, mats.castIron);
        bBase.scale.set(scale, 1, scale);
        bBase.position.set(ox, 0.004, oz);
        hobGlbMount.add(bBase);

        const bCrown = new THREE.Mesh(burnerRingGeo, mats.copperCookware);
        bCrown.rotation.x = Math.PI / 2;
        bCrown.scale.setScalar(scale * 0.92);
        bCrown.position.set(ox, 0.008, oz);
        hobGlbMount.add(bCrown);

        const bCap = new THREE.Mesh(burnerCapGeo, mats.burnerCap);
        bCap.scale.set(scale, 1, scale);
        bCap.position.set(ox, 0.012, oz);
        hobGlbMount.add(bCap);
      });

      if (kitchenStyle.showCookingPot) {
        const hobPot = createCookingPotMesh(true);
        hobPot.position.set(-0.13, 0.02, -0.105);
        hobGlbMount.add(hobPot);
      }

      hydrateMountWithOptionalGlb(
        hobGlbMount,
        '/models/extracted/atelier-induction-cookware.glb',
        0.22,
        onAsyncAssetReady,
        0,
        width - 0.02,
        0.48,
        false,
        mats
      );
    }

    return unit;
  }

  function createWallCabinet(
    width: number,
    isExtractorBay: boolean,
    upperStyle: UpperCabinetStyle,
    upperGlbUrl?: string | null,
    allowWideHood = false
  ): THREE.Group {
    const unit = new THREE.Group();
    const depth = 0.35;
    const height = 0.76;
    const mountY = 1.48;

    const resolvedUpperGlbUrl =
      upperGlbUrl === undefined
        ? isExtractorBay && hoodStyle !== 'concealed'
          ? '/models/extracted/atelier-extractor-hood.glb'
          : upperStyle === 'glass-cabinet'
          ? '/models/extracted/atelier-glass-vitrine-upper.glb'
          : null
        : upperGlbUrl;

    const effectiveUpperGlbUrl = isDoorStyledCabinetGlb(resolvedUpperGlbUrl)
      ? null
      : resolvedUpperGlbUrl;

    if (effectiveUpperGlbUrl) {
      const isSimsBridge = effectiveUpperGlbUrl.includes('sims4-bridge-cabinet');
      const isSimsWall = effectiveUpperGlbUrl.includes('sims4-wall-cabinet');
      const upperMountY = isSimsBridge ? 1.88 : mountY;
      const upperTargetH = isSimsBridge ? 0.42 : height;
      const glbMount = new THREE.Group();
      glbMount.position.set(0, upperMountY, isExtractorBay ? 0.05 : 0);
      unit.add(glbMount);
      asyncMounts.push(glbMount);

      if (!isExtractorBay) {
        const phUpper = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(width - 0.014, upperTargetH, depth)),
          mats.cabinetFront
        );
        phUpper.position.set(0, upperTargetH / 2, 0);
        enableShadows(phUpper);
        glbMount.add(phUpper);
      }

      hydrateMountWithOptionalGlb(
        glbMount,
        effectiveUpperGlbUrl,
        upperTargetH,
        onAsyncAssetReady,
        0,
        isExtractorBay && allowWideHood ? 0.92 : width - 0.01,
        isExtractorBay ? 0.45 : isSimsBridge || isSimsWall ? 0.38 : depth,
        true,
        mats
      );
      return unit;
    }

    if (isExtractorBay) {
      if (hoodStyle === 'concealed') {
        const carcass = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(width - 0.006, height, depth, 2, 0.004)),
          mats.cabinetFront
        );
        carcass.position.set(0, mountY + height / 2, 0);
        enableShadows(carcass);
        unit.add(carcass);

        const extractorBase = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(width - 0.04, 0.032, depth - 0.03)),
          mats.applianceSteel
        );
        extractorBase.position.set(0, mountY + 0.012, 0.01);
        unit.add(extractorBase);
      } else if (hoodStyle === 'canopy') {
        const canopyPlate = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(width - 0.03, 0.32, 0.028, 2, 0.005)),
          mats.cooktopGlass
        );
        canopyPlate.rotation.x = -0.35;
        canopyPlate.position.set(0, mountY + 0.2, 0.03);
        enableShadows(canopyPlate);
        unit.add(canopyPlate);

        const trimBar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(width - 0.05, 0.022, 0.034)),
          mats.applianceSteel
        );
        trimBar.position.set(0, mountY + 0.06, 0.085);
        unit.add(trimBar);

        const chimney = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.24, 0.62, 0.22, 2, 0.004)),
          mats.applianceSteel
        );
        chimney.position.set(0, mountY + 0.5, -0.05);
        enableShadows(chimney);
        unit.add(chimney);
      } else {
        const hoodCanopy = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(width - 0.02, 0.065, 0.46, 2, 0.005)),
          mats.applianceSteel
        );
        hoodCanopy.position.set(0, mountY + 0.08, 0.04);
        enableShadows(hoodCanopy);
        unit.add(hoodCanopy);

        // Underside stainless grease baffle filters
        [-0.14, 0, 0.14].forEach((fx) => {
          const filter = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.11, 0.008, 0.32)),
            mats.sinkBasin
          );
          filter.position.set(fx, mountY + 0.046, 0.04);
          unit.add(filter);
        });

        const touchStrip = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.14, 0.018, 0.008)),
          mats.cooktopGlass
        );
        touchStrip.position.set(0, mountY + 0.082, 0.27);
        unit.add(touchStrip);

        const chimney = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.26, 0.68, 0.24, 2, 0.004)),
          mats.applianceSteel
        );
        chimney.position.set(0, mountY + 0.45, -0.04);
        enableShadows(chimney);
        unit.add(chimney);
      }

      if (underCabinetLed) {
        const hoodLed = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(width - 0.14, 0.008, 0.018)),
          mats.ledStrip
        );
        hoodLed.position.set(0, mountY + 0.04, 0.04);
        unit.add(hoodLed);
      }
      return unit;
    }

    if (upperStyle === 'open-shelf') {
      [0.04, 0.38].forEach((sy, idx) => {
        const shelf = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(width - 0.015, 0.024, depth * 0.82, 2, 0.004)),
          mats.cabinetFront
        );
        shelf.position.set(0, mountY + sy, -0.02);
        enableShadows(shelf);
        unit.add(shelf);

        for (let p = 0; p < 3; p++) {
          const plate = new THREE.Mesh(
            plateGeo,
            idx === 0 ? mats.ceramicWhite : mats.linenWarm
          );
          plate.position.set(-0.13, mountY + sy + 0.02 + p * 0.016, 0.0);
          enableShadows(plate);
          unit.add(plate);
        }

        if (idx === 1) {
          const herbPot = createPottedPlantMesh(0.72, 'ceramic');
          herbPot.position.set(0.14, mountY + sy + 0.012, 0.01);
          unit.add(herbPot);
        } else {
          const bowl = new THREE.Mesh(bowlGeo, mats.ceramicWhite);
          bowl.position.set(0.11, mountY + sy + 0.036, 0.0);
          enableShadows(bowl);
          unit.add(bowl);

          const mug = new THREE.Mesh(mugGeo, mats.terracottaPot);
          mug.position.set(0.01, mountY + sy + 0.05, 0.04);
          enableShadows(mug);
          unit.add(mug);
        }
      });

      if (underCabinetLed) {
        const led = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(width - 0.04, 0.008, 0.018)),
          mats.ledStrip
        );
        led.position.set(0, mountY + 0.022, 0.04);
        unit.add(led);
      }
      return unit;
    }

    const isGlassUpper = upperStyle === 'glass-cabinet';
    if (isGlassUpper) {
      const wallT = 0.02;
      const sideGeo = trackGeo(new THREE.BoxGeometry(wallT, height, depth));
      const leftW = new THREE.Mesh(sideGeo, mats.cabinetCarcass);
      leftW.position.set(-width / 2 + wallT / 2, mountY + height / 2, 0);
      unit.add(leftW);

      const rightW = new THREE.Mesh(sideGeo, mats.cabinetCarcass);
      rightW.position.set(width / 2 - wallT / 2, mountY + height / 2, 0);
      unit.add(rightW);

      const backW = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - wallT * 2, height, 0.018)),
        mats.cabinetCarcass
      );
      backW.position.set(0, mountY + height / 2, -depth / 2 + 0.01);
      unit.add(backW);

      [0.01, height * 0.48, height - 0.01].forEach((sy, idx) => {
        const shelf = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(width - wallT * 2, 0.02, depth - 0.02)),
          mats.cabinetCarcass
        );
        shelf.position.set(0, mountY + sy, 0);
        unit.add(shelf);

        if (idx < 2) {
          const bowl = new THREE.Mesh(bowlGeo, mats.linenLight);
          bowl.position.set(-0.1, mountY + sy + 0.034, 0.02);
          unit.add(bowl);
        }
      });
    } else {
      const carcass = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - 0.004, height, depth)),
        mats.cabinetCarcass
      );
      carcass.position.set(0, mountY + height / 2, 0);
      enableShadows(carcass);
      unit.add(carcass);
    }

    const doorW = width - 0.008;
    const doorH = height - 0.008;
    const frontZ = depth / 2 + 0.011;
    const pivot = new THREE.Group();
    pivot.position.set(-doorW / 2, mountY + height / 2, frontZ);

    if (isGlassUpper) {
      const door = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(doorW - 0.04, doorH - 0.04, 0.014)),
        mats.glassFront
      );
      door.position.set(doorW / 2, 0, 0);
      door.renderOrder = 10;
      pivot.add(door);

      const frameW = Math.max(0.024, Math.min(doorProfileSpec.frameWidthM || 0.045, 0.06));
      const glassFrameMat =
        doorProfileSpec.baseGeometry === 'elements'
          ? mats.applianceDark
          : mats.cabinetFront;
      const topGlassRail = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(doorW, frameW, 0.02, 1, 0.002)),
        glassFrameMat
      );
      topGlassRail.position.set(doorW / 2, doorH / 2 - frameW / 2, 0.002);
      pivot.add(topGlassRail);

      const botGlassRail = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(doorW, frameW, 0.02, 1, 0.002)),
        glassFrameMat
      );
      botGlassRail.position.set(doorW / 2, -doorH / 2 + frameW / 2, 0.002);
      pivot.add(botGlassRail);

      [frameW / 2, doorW - frameW / 2].forEach((gx) => {
        const stile = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(frameW, Math.max(0.04, doorH - frameW * 2), 0.02, 1, 0.002)),
          glassFrameMat
        );
        stile.position.set(gx, 0, 0.002);
        pivot.add(stile);
      });
    } else {
      const door = createProfiledDoorPanel(
        doorW,
        doorH,
        0.02,
        mats.cabinetFront,
        true,
        true
      );
      door.position.set(doorW / 2, 0, 0);
      pivot.add(door);
    }

    const handle = createHandleMesh(true, doorH * 0.4);
    if (handleStyle === 'gola-handleless') {
      handle.position.set(doorW - 0.01, 0, 0.008);
    } else if (handleStyle === 'knobs') {
      handle.position.set(doorW - 0.055, -doorH * 0.36, 0.018);
    } else {
      handle.position.set(doorW - 0.045, -doorH * 0.32, 0.018);
    }
    pivot.add(handle);

    unit.add(pivot);
    articulatedParts.push({
      object: pivot,
      type: 'door-left',
      baseValue: 0,
      openDelta: -0.74,
    });

    if (underCabinetLed) {
      const led = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - 0.04, 0.008, 0.02)),
        mats.ledStrip
      );
      led.position.set(0, mountY - 0.003, 0.08);
      unit.add(led);
    }

    return unit;
  }

  function createTallTower(
    width: number,
    kind: 'tall-oven' | 'tall-pantry' | 'tall-fridge',
    glbUrl?: string | null
  ): THREE.Group {
    const unit = new THREE.Group();
    const resolvedTallGlbUrl =
      glbUrl ??
      (kind === 'tall-fridge'
        ? '/models/extracted/atelier-french-fridge.glb'
        : kind === 'tall-oven'
        ? '/models/extracted/atelier-double-oven-tower.glb'
        : null);

    const effectiveTallGlbUrl = isDoorStyledCabinetGlb(resolvedTallGlbUrl)
      ? null
      : resolvedTallGlbUrl;

    if (effectiveTallGlbUrl) {
      const targetTallH = kind === 'tall-fridge' ? 2.12 : 2.24;
      const glbMount = new THREE.Group();
      unit.add(glbMount);
      asyncMounts.push(glbMount);

      const phTall = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - 0.014, targetTallH, 0.58)),
        kind === 'tall-fridge' ? mats.applianceSteel : mats.cabinetFront
      );
      phTall.position.set(0, targetTallH / 2, 0);
      enableShadows(phTall);
      glbMount.add(phTall);

      hydrateMountWithOptionalGlb(
        glbMount,
        effectiveTallGlbUrl,
        targetTallH,
        onAsyncAssetReady,
        0,
        width - 0.01,
        0.6,
        true,
        mats
      );
      return unit;
    }
    const depth = 0.6;
    const plinthH = 0.1;
    const bodyH = 2.14;

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width, plinthH, depth - 0.06)),
      mats.plinth
    );
    plinth.position.set(0, plinthH / 2, -0.02);
    unit.add(plinth);

    const carcass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width - 0.004, bodyH, depth)),
      mats.cabinetCarcass
    );
    carcass.position.set(0, plinthH + bodyH / 2, 0);
    enableShadows(carcass);
    unit.add(carcass);

    const frontZ = depth / 2 + 0.011;
    if (kind === 'tall-oven') {
      const botDoor = createProfiledDoorPanel(
        width - 0.008,
        0.68,
        0.022,
        mats.cabinetFront,
        true
      );
      botDoor.position.set(0, plinthH + 0.34, frontZ);
      unit.add(botDoor);

      const botPull = createHandleMesh(false, width - 0.06);
      botPull.position.set(0, plinthH + 0.62, frontZ + 0.018);
      unit.add(botPull);

      // Main 600mm Built-in Electric Oven (stainless bezel, glowing cavity window, wire rack, dials, bar pull)
      const ovenFrame = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(width - 0.014, 0.58, 0.024, 2, 0.004)),
        mats.applianceSteel
      );
      ovenFrame.position.set(0, plinthH + 0.98, frontZ);
      enableShadows(ovenFrame);
      unit.add(ovenFrame);

      const ovenDoor = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(width - 0.036, 0.44, 0.016, 2, 0.003)),
        mats.cooktopGlass
      );
      ovenDoor.position.set(0, plinthH + 0.92, frontZ + 0.008);
      unit.add(ovenDoor);

      const ovenWindow = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(width - 0.14, 0.25)),
        mats.ovenGlow
      );
      ovenWindow.position.set(0, plinthH + 0.91, frontZ + 0.017);
      unit.add(ovenWindow);

      const ovenRackBar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - 0.16, 0.006, 0.005)),
        mats.applianceSteel
      );
      ovenRackBar.position.set(0, plinthH + 0.89, frontZ + 0.018);
      unit.add(ovenRackBar);

      const ovenHandle = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(width - 0.1, 0.014, 0.018, 2, 0.004)),
        mats.sinkChrome
      );
      ovenHandle.position.set(0, plinthH + 1.11, frontZ + 0.028);
      enableShadows(ovenHandle);
      unit.add(ovenHandle);

      const ovenClock = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.11, 0.028, 0.008)),
        mats.cooktopGlass
      );
      ovenClock.position.set(0, plinthH + 1.21, frontZ + 0.013);
      unit.add(ovenClock);

      [-0.17, 0.17].forEach((dx) => {
        const dial = new THREE.Mesh(dialKnobGeo, mats.sinkChrome);
        dial.rotation.x = Math.PI / 2;
        dial.position.set(dx, plinthH + 1.21, frontZ + 0.018);
        unit.add(dial);
      });

      // Upper Built-In Microwave / Grill Stack
      const microFrame = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(width - 0.014, 0.36, 0.024, 2, 0.004)),
        mats.cooktopGlass
      );
      microFrame.position.set(0, plinthH + 1.47, frontZ);
      enableShadows(microFrame);
      unit.add(microFrame);

      const microWindow = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - 0.16, 0.22, 0.006)),
        mats.applianceDark
      );
      microWindow.position.set(-0.04, plinthH + 1.47, frontZ + 0.012);
      unit.add(microWindow);

      const microKeypad = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.065, 0.22, 0.006)),
        mats.applianceSteel
      );
      microKeypad.position.set(0.19, plinthH + 1.47, frontZ + 0.012);
      unit.add(microKeypad);

      const topDoor = createProfiledDoorPanel(
        width - 0.008,
        0.46,
        0.022,
        mats.cabinetFront,
        true,
        true
      );
      topDoor.position.set(0, plinthH + 1.9, frontZ);
      unit.add(topDoor);

      const topPull = createHandleMesh(false, width - 0.06);
      topPull.position.set(0, plinthH + 1.74, frontZ + 0.018);
      unit.add(topPull);
    } else if (kind === 'tall-fridge') {
      // Built-in French-door stainless refrigerator + water dispenser alcove + top bridge cupboard
      const fridgeH = 1.72;
      const halfW = (width - 0.018) / 2;

      const leftPivot = new THREE.Group();
      leftPivot.position.set(-halfW - 0.002, plinthH + fridgeH / 2, frontZ);
      const leftDoor = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(halfW, fridgeH, 0.028, 2, 0.005)),
        mats.applianceSteel
      );
      leftDoor.position.set(halfW / 2, 0, 0);
      enableShadows(leftDoor);
      leftPivot.add(leftDoor);

      const dispenser = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(halfW * 0.5, 0.26, 0.012, 2, 0.003)),
        mats.cooktopGlass
      );
      dispenser.position.set(halfW * 0.45, 0.14, 0.012);
      leftPivot.add(dispenser);

      const dripTray = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(halfW * 0.46, 0.014, 0.024)),
        mats.sinkChrome
      );
      dripTray.position.set(halfW * 0.45, 0.02, 0.018);
      leftPivot.add(dripTray);

      const leftPull = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.014, 0.62, 0.018, 2, 0.004)),
        mats.hardware
      );
      leftPull.position.set(halfW - 0.032, 0.05, 0.024);
      leftPivot.add(leftPull);
      unit.add(leftPivot);

      articulatedParts.push({
        object: leftPivot,
        type: 'door-left',
        baseValue: 0,
        openDelta: -0.72,
      });

      const rightPivot = new THREE.Group();
      rightPivot.position.set(halfW + 0.002, plinthH + fridgeH / 2, frontZ);
      const rightDoor = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(halfW, fridgeH, 0.028, 2, 0.005)),
        mats.applianceSteel
      );
      rightDoor.position.set(-halfW / 2, 0, 0);
      enableShadows(rightDoor);
      rightPivot.add(rightDoor);

      const rightPull = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(0.014, 0.62, 0.018, 2, 0.004)),
        mats.hardware
      );
      rightPull.position.set(-halfW + 0.032, 0.05, 0.024);
      rightPivot.add(rightPull);
      unit.add(rightPivot);

      articulatedParts.push({
        object: rightPivot,
        type: 'door-right',
        baseValue: 0,
        openDelta: 0.72,
      });

      const bridgeDoor = createProfiledDoorPanel(
        width - 0.008,
        bodyH - fridgeH - 0.02,
        0.022,
        mats.cabinetFront,
        true,
        true
      );
      bridgeDoor.position.set(
        0,
        plinthH + fridgeH + (bodyH - fridgeH) / 2,
        frontZ
      );
      unit.add(bridgeDoor);
    } else {
      const pivot = new THREE.Group();
      const doorW = width - 0.008;
      pivot.position.set(-doorW / 2, plinthH + bodyH / 2, frontZ);

      const fullDoor = createProfiledDoorPanel(
        doorW,
        bodyH - 0.01,
        0.022,
        mats.cabinetFront,
        true
      );
      fullDoor.position.set(doorW / 2, 0, 0);
      pivot.add(fullDoor);

      if (handleStyle !== 'gola-handleless' && !profileSuppressesProtrudingHandles) {
        const handle = createHandleMesh(true, 0.55);
        handle.position.set(doorW * 0.88, 0.02, 0.012);
        pivot.add(handle);
      }

      unit.add(pivot);
      articulatedParts.push({
        object: pivot,
        type: 'door-left',
        baseValue: 0,
        openDelta: -0.78,
      });
    }

    return unit;
  }

  function createWindowElement(winW = 1.15, winH = 0.92): THREE.Group {
    const winGroup = new THREE.Group();
    const frameThick = 0.04;
    const frameDepth = 0.05;

    const glass = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(winW - frameThick, winH - frameThick)),
      mats.windowGlass
    );
    glass.position.z = 0.012;
    winGroup.add(glass);

    const topBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(winW, frameThick, frameDepth)),
      mats.windowFrame
    );
    topBar.position.set(0, winH / 2 - frameThick / 2, 0.015);
    winGroup.add(topBar);

    const botBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(winW, frameThick, frameDepth)),
      mats.windowFrame
    );
    botBar.position.set(0, -winH / 2 + frameThick / 2, 0.015);
    winGroup.add(botBar);

    const leftBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(frameThick, winH, frameDepth)),
      mats.windowFrame
    );
    leftBar.position.set(-winW / 2 + frameThick / 2, 0, 0.015);
    winGroup.add(leftBar);

    const rightBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(frameThick, winH, frameDepth)),
      mats.windowFrame
    );
    rightBar.position.set(winW / 2 - frameThick / 2, 0, 0.015);
    winGroup.add(rightBar);

    const sillGeo = trackGeo(new RoundedBoxGeometry(winW + 0.08, 0.026, 0.095, 2, 0.004));
    applyWorldSpaceBoxUVs(sillGeo);
    const sillLedge = new THREE.Mesh(
      sillGeo,
      mats.countertop
    );
    sillLedge.position.set(0, -winH / 2 - 0.006, 0.036);
    enableShadows(sillLedge);
    winGroup.add(sillLedge);

    const centerMullion = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.024, winH - frameThick * 2, frameDepth * 0.7)),
      mats.windowFrame
    );
    centerMullion.position.set(0, 0, 0.015);
    winGroup.add(centerMullion);

    return winGroup;
  }

  // Modular dimensions computed upfront so walls/floor/ceiling frame the layout cleanly
  const moduleWidth = 0.6;
  const numBays = Math.max(3, bp.mainModules.length);
  const totalMainWidth = numBays * moduleWidth;
  const startX = -totalMainWidth / 2 + moduleWidth / 2;

  const returnDepthExtend = Math.max(
    bp.returnModules.length * moduleWidth,
    bp.leftReturnModules.length * moduleWidth
  );
  const floorW = Math.max(5.4, totalMainWidth + 2.0);
  const roomD = Math.max(3.8, returnDepthExtend + 2.0);
  const wallH = 2.65;
  const backWallZ = -1.1;
  const roomCenterZ = backWallZ + roomD / 2;
  const mainRunZ = backWallZ + 0.3;

  const floorMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(floorW, roomD)),
    mats.floor
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, roomCenterZ);
  floorMesh.receiveShadow = true;
  root.add(floorMesh);
  studioBackdropMeshes.push(floorMesh);

  const shadowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(floorW * 0.92, roomD * 0.92)),
    mats.contactShadow
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.003, 0.35);
  root.add(shadowPlane);

  const backWall = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(floorW, wallH)),
    mats.wall
  );
  backWall.position.set(0, wallH / 2, backWallZ);
  backWall.receiveShadow = true;
  const backSkirt = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(floorW, 0.075, 0.014)),
    mats.plinth
  );
  backSkirt.position.set(0, -wallH / 2 + 0.0375, 0.007);
  backWall.add(backSkirt);
  root.add(backWall);
  studioBackdropMeshes.push(backWall);

  const hasLeftReturn =
    bp.shape === 'u-shape' || (bp.shape === 'l-shape' && bp.returnSide === 'left');
  const hasRightReturn =
    bp.shape === 'u-shape' || (bp.shape === 'l-shape' && bp.returnSide === 'right');

  const leftWallDefaultVisible = hasLeftReturn || bp.roomShell.hasLeftWall;
  const leftWallX = hasLeftReturn ? -totalMainWidth / 2 - 0.01 : -floorW / 2;
  const leftWall = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(roomD, wallH)),
    mats.leftWall
  );
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(leftWallX, wallH / 2, roomCenterZ);
  leftWall.receiveShadow = true;
  leftWall.visible = leftWallDefaultVisible;
  const leftSkirt = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roomD, 0.075, 0.014)),
    mats.plinth
  );
  leftSkirt.position.set(0, -wallH / 2 + 0.0375, 0.007);
  leftWall.add(leftSkirt);
  root.add(leftWall);
  studioBackdropMeshes.push(leftWall);

  const rightWallDefaultVisible = hasRightReturn || bp.roomShell.hasRightWall;
  const rightWallX = hasRightReturn ? totalMainWidth / 2 + 0.01 : floorW / 2;
  const rightWall = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(roomD, wallH)),
    mats.rightWall
  );
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(rightWallX, wallH / 2, roomCenterZ);
  rightWall.receiveShadow = true;
  rightWall.visible = rightWallDefaultVisible;
  const rightSkirt = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roomD, 0.075, 0.014)),
    mats.plinth
  );
  rightSkirt.position.set(0, -wallH / 2 + 0.0375, 0.007);
  rightWall.add(rightSkirt);
  root.add(rightWall);
  studioBackdropMeshes.push(rightWall);

  const ceilingMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(floorW, roomD)),
    mats.ceiling
  );
  ceilingMesh.rotation.x = Math.PI / 2;
  ceilingMesh.position.set(0, wallH, roomCenterZ);
  ceilingMesh.visible = false;
  root.add(ceilingMesh);
  studioBackdropMeshes.push(ceilingMesh);

  // Reconstructed architectural daylight window (when detected or toggled on RoomShell)
  const backWindowX =
    bp.roomShell.windowOnWall === 'back'
      ? bp.roomShell.windowAlign === 'left'
        ? -totalMainWidth * 0.3
        : bp.roomShell.windowAlign === 'right'
        ? totalMainWidth * 0.3
        : 0
      : null;

  if (bp.roomShell.windowOnWall !== 'none') {
    const winObj = createWindowElement(1.15, 0.92);
    if (bp.roomShell.windowOnWall === 'back') {
      winObj.position.set(backWindowX ?? 0, 1.62, backWallZ + 0.015);
    } else if (bp.roomShell.windowOnWall === 'left') {
      winObj.rotation.y = Math.PI / 2;
      winObj.position.set(leftWallX + 0.02, 1.56, mainRunZ + 1.1);
    } else if (bp.roomShell.windowOnWall === 'right') {
      winObj.rotation.y = -Math.PI / 2;
      winObj.position.set(rightWallX - 0.02, 1.56, mainRunZ + 1.1);
    }
    root.add(winObj);
    studioBackdropMeshes.push(winObj);
  }

  const surfaceAspects: Record<RoomSurfaceKey, number> = {
    backWall: floorW / wallH,
    floor: floorW / roomD,
    leftWall: roomD / wallH,
    rightWall: roomD / wallH,
    ceiling: floorW / roomD,
  };

  if (bp.fullSceneGlbUrl && doorProfileSpec.id === 'slab') {
    backWall.visible = false;
    leftWall.visible = false;
    rightWall.visible = false;
    const fullSetMount = new THREE.Group();
    fullSetMount.position.set(0, 0, 0.15);
    root.add(fullSetMount);
    asyncMounts.push(fullSetMount);
    hydrateMountWithOptionalGlb(
      fullSetMount,
      bp.fullSceneGlbUrl,
      2.4,
      onAsyncAssetReady,
      bp.fullSceneGlbYawDeg || 0,
      undefined,
      undefined,
      false,
      mats
    );

    return {
      root,
      articulatedParts,
      studioBackdropMeshes,
      optionalSurfaceMeshes: {
        leftWall,
        rightWall,
        ceiling: ceilingMesh,
        leftWallDefaultVisible: false,
        rightWallDefaultVisible: false,
      },
      surfaceAspects,
      floorDimensions: { width: floorW, depth: roomD },
      disposeGeometries: () => {
        asyncMounts.forEach((m) => {
          if (typeof m.userData?.cancelHydrate === 'function') {
            m.userData.cancelHydrate();
          }
          m.traverse((child) => {
            if (!(child instanceof THREE.Mesh)) return;
            const list = Array.isArray(child.material) ? child.material : [child.material];
            list.forEach((mat) => {
              if (mat?.userData?.isSyncClonedMat) mat.dispose();
            });
          });
        });
        geometries.forEach((g) => g.dispose());
      },
    };
  }

  if (bp.category === 'Wardrobe' || bp.shape === 'wardrobe') {
    bp.mainModules.forEach((mod: BlueprintModule, i: number) => {
      const bayX = startX + i * moduleWidth;
      const bayGroup = new THREE.Group();
      bayGroup.position.set(bayX, 0, mainRunZ);

      const depth = 0.58;
      const height = 2.36;
      const plinthH = 0.08;

      const plinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(moduleWidth, plinthH, depth - 0.04)),
        mats.plinth
      );
      plinth.position.set(0, plinthH / 2, -0.01);
      bayGroup.add(plinth);

      const sidePanelGeo = trackGeo(new THREE.BoxGeometry(0.022, height, depth));
      const leftPanel = new THREE.Mesh(sidePanelGeo, mats.cabinetCarcass);
      leftPanel.position.set(-moduleWidth / 2 + 0.011, plinthH + height / 2, 0);
      enableShadows(leftPanel);
      bayGroup.add(leftPanel);

      const rightPanel = new THREE.Mesh(sidePanelGeo, mats.cabinetCarcass);
      rightPanel.position.set(moduleWidth / 2 - 0.011, plinthH + height / 2, 0);
      enableShadows(rightPanel);
      bayGroup.add(rightPanel);

      const backPanel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(moduleWidth - 0.02, height, 0.018)),
        mats.cabinetFront
      );
      backPanel.position.set(0, plinthH + height / 2, -depth / 2 + 0.01);
      enableShadows(backPanel);
      bayGroup.add(backPanel);

      if (underCabinetLed && mod.kind !== 'vanity-desk' && mod.kind !== 'sliding-mirror') {
        const vLed = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.008, height - 0.1, 0.012)),
          mats.ledStrip
        );
        vLed.position.set(-moduleWidth / 2 + 0.028, plinthH + height / 2, depth / 2 - 0.06);
        bayGroup.add(vLed);
      }

      if (mod.kind === 'vanity-desk') {
        // Seated dresser vanity desk bay with knee clearance, drawer, illuminated mirror & upper bridge
        const deskY = plinthH + 0.72;
        const deskTopGeo = trackGeo(new THREE.BoxGeometry(moduleWidth - 0.03, 0.032, depth - 0.01));
        applyWorldSpaceBoxUVs(deskTopGeo);
        const deskTop = new THREE.Mesh(
          deskTopGeo,
          mats.countertop
        );
        deskTop.position.set(0, deskY, 0.01);
        enableShadows(deskTop);
        bayGroup.add(deskTop);

        const drawerGroup = new THREE.Group();
        drawerGroup.position.set(0, deskY - 0.075, depth / 2 + 0.006);
        const drawerBox = createProfiledDoorPanel(
          moduleWidth - 0.04,
          0.11,
          0.02,
          mats.cabinetFront,
          false,
          false
        );
        enableShadows(drawerBox);
        drawerGroup.add(drawerBox);
        const drawerPull = createHandleMesh(false, moduleWidth - 0.08);
        drawerPull.position.set(0, 0, 0.018);
        drawerGroup.add(drawerPull);
        bayGroup.add(drawerGroup);
        articulatedParts.push({
          object: drawerGroup,
          type: 'drawer',
          baseValue: depth / 2 + 0.006,
          openDelta: 0.2,
        });

        const vanityMirror = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(moduleWidth - 0.08, 0.94, 0.014)),
          mats.mirrorGlass
        );
        vanityMirror.position.set(0, deskY + 0.56, -depth / 2 + 0.03);
        bayGroup.add(vanityMirror);

        // Perfume bottle, ceramic brush holder, gold tray & mini plant on vanity desk
        const vanitySurfaceY = deskY + 0.016;
        const perfumeBottle = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.046, 0.072, 0.036, 2, 0.008)),
          mats.glassFront
        );
        perfumeBottle.position.set(-0.16, vanitySurfaceY + 0.036, -0.08);
        perfumeBottle.renderOrder = 10;
        bayGroup.add(perfumeBottle);
        const perfumeCap = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.024, 12)),
          mats.hardware
        );
        perfumeCap.position.set(-0.16, vanitySurfaceY + 0.084, -0.08);
        bayGroup.add(perfumeCap);

        const brushCup = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.028, 0.024, 0.078, 14)),
          mats.ceramicWhite
        );
        brushCup.position.set(-0.07, vanitySurfaceY + 0.039, -0.1);
        bayGroup.add(brushCup);
        [-0.008, 0.008].forEach((bx, bi) => {
          const brushStem = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.003, 0.0025, 0.11, 6)),
            mats.woodProp
          );
          brushStem.position.set(-0.07 + bx, vanitySurfaceY + 0.068, -0.1);
          brushStem.rotation.z = bi === 0 ? 0.16 : -0.18;
          bayGroup.add(brushStem);
        });

        const vanityTray = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.14, 0.008, 0.09, 2, 0.003)),
          mats.hardware
        );
        vanityTray.position.set(0.06, vanitySurfaceY + 0.004, -0.06);
        bayGroup.add(vanityTray);

        const vanityPlantMount = new THREE.Group();
        vanityPlantMount.position.set(0.18, vanitySurfaceY, -0.11);
        const vanityPlant = createPottedPlantMesh(0.55, 'ceramic');
        vanityPlantMount.add(vanityPlant);
        bayGroup.add(vanityPlantMount);
        asyncMounts.push(vanityPlantMount);
        hydrateMountWithOptionalGlb(
          vanityPlantMount,
          '/models/extracted/wardrobe-boutique-floral.glb',
          0.19,
          onAsyncAssetReady,
          0,
          0.2,
          0.2,
          false,
          mats
        );

        const vanityChair = createCatalogSeatMesh(true);
        vanityChair.position.set(0, 0, 0.48);
        bayGroup.add(vanityChair);

        if (underCabinetLed) {
          const mirrorLed = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(moduleWidth - 0.06, 0.014, 0.014)),
            mats.ledStrip
          );
          mirrorLed.position.set(0, deskY + 1.05, -depth / 2 + 0.04);
          bayGroup.add(mirrorLed);
        }

        const bridgeShelf = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(moduleWidth - 0.03, 0.022, depth - 0.02)),
          mats.cabinetCarcass
        );
        bridgeShelf.position.set(0, plinthH + 1.88, 0);
        bayGroup.add(bridgeShelf);

        const bridgeDoor = createProfiledDoorPanel(
          moduleWidth - 0.012,
          0.46,
          0.022,
          mats.cabinetFront,
          false
        );
        bridgeDoor.position.set(0, plinthH + 2.12, depth / 2 + 0.01);
        bayGroup.add(bridgeDoor);
      } else if (mod.kind === 'sliding-mirror') {
        [0.01, 0.72, 1.88, height - 0.01].forEach((sY) => {
          const shelf = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(moduleWidth - 0.03, 0.022, depth - 0.02)),
            mats.cabinetCarcass
          );
          shelf.position.set(0, plinthH + sY, 0);
          enableShadows(shelf);
          bayGroup.add(shelf);
        });

        const trackGeoRail = trackGeo(new THREE.BoxGeometry(moduleWidth - 0.01, 0.022, 0.04));
        const topTrack = new THREE.Mesh(trackGeoRail, mats.applianceSteel);
        topTrack.position.set(0, plinthH + height - 0.012, depth / 2 + 0.014);
        bayGroup.add(topTrack);

        const botTrack = new THREE.Mesh(trackGeoRail, mats.applianceSteel);
        botTrack.position.set(0, plinthH + 0.011, depth / 2 + 0.014);
        bayGroup.add(botTrack);

        const mirrorLeaf = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(moduleWidth - 0.03, height - 0.06, 0.016)),
          mats.mirrorGlass
        );
        mirrorLeaf.position.set(0, plinthH + height / 2, depth / 2 + 0.014);
        bayGroup.add(mirrorLeaf);

        const alumFrame = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.016, height - 0.05, 0.022)),
          mats.applianceSteel
        );
        alumFrame.position.set(moduleWidth / 2 - 0.02, plinthH + height / 2, depth / 2 + 0.016);
        bayGroup.add(alumFrame);
      } else {
        const isLongGown =
          wardrobeOrg.garmentStyle === 'long-dresses' &&
          (mod.kind === 'hanging-glass' || mod.kind === 'hanging-solid');
        const shelfLevels = isLongGown
          ? [0.01, 0.44, 1.88, height - 0.01]
          : [0.01, 0.72, 1.88, height - 0.01];
        shelfLevels.forEach((sY) => {
          const shelf = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(moduleWidth - 0.03, 0.022, depth - 0.02)),
            mats.cabinetCarcass
          );
          shelf.position.set(0, plinthH + sY, 0);
          enableShadows(shelf);
          bayGroup.add(shelf);
        });

        if (mod.kind === 'hanging-glass' || mod.kind === 'hanging-solid') {
          const rail = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.01, 0.01, moduleWidth - 0.05, 12)),
            mats.hardware
          );
          rail.rotation.z = Math.PI / 2;
          rail.position.set(0, plinthH + 1.76, 0);
          bayGroup.add(rail);

          // Populate top shelf (sY = 1.88) with extracted designer hatboxes, woven baskets & storage boxes
          const topShelfGlbOpts = [
            { url: '/models/extracted/wardrobe-top-hatboxes.glb', h: 0.29 },
            { url: '/models/extracted/wardrobe-woven-basket.glb', h: 0.21 },
            { url: '/models/extracted/wardrobe-top-storage-box.glb', h: 0.22 },
          ];
          const topOpt = topShelfGlbOpts[i % topShelfGlbOpts.length];
          const topShelfMount = new THREE.Group();
          topShelfMount.position.set(0, plinthH + 1.891, 0);
          bayGroup.add(topShelfMount);
          asyncMounts.push(topShelfMount);
          hydrateMountWithOptionalGlb(
            topShelfMount,
            topOpt.url,
            topOpt.h,
            onAsyncAssetReady,
            0,
            moduleWidth - 0.08,
            depth - 0.1,
            false,
            mats
          );

          // Hanging garments: instant procedural placeholders replaced by extracted GLB racks
          const garmentMount = new THREE.Group();
          const useLongSuits = isLongGown;
          const useCoats = !useLongSuits && i % 2 === 0;
          const garmentGlb = useLongSuits
            ? '/models/extracted/wardrobe-hanging-suits-long.glb'
            : useCoats
            ? '/models/extracted/wardrobe-hanging-coats.glb'
            : '/models/extracted/wardrobe-hanging-shirts.glb';
          const garmentMaxW = moduleWidth - (useLongSuits || useCoats ? 0.07 : 0.1);
          const garmentMaxD = depth - 0.12;
          const garmentTargetH = useLongSuits ? 1.24 : useCoats ? 1.0 : 0.8;
          // Uniformly scaled height estimate so the hanger tops kiss the rail at plinthH + 1.78
          const actualH = useLongSuits
            ? Math.min(garmentTargetH, garmentMaxW * (2.0 / 1.12))
            : useCoats
            ? Math.min(garmentTargetH, garmentMaxW * (1.5 / 0.82))
            : Math.min(garmentTargetH, garmentMaxW * (0.82 / 0.39));
          const garmentBaseY = plinthH + 1.78 - actualH;
          garmentMount.position.set(0, garmentBaseY, 0);

          const garmentCount =
            wardrobeOrg.hangingDensity === 'dense'
              ? 5
              : wardrobeOrg.hangingDensity === 'light'
              ? 3
              : 4;
          const spanX = 0.34;
          for (let gIdx = 0; gIdx < garmentCount; gIdx++) {
            const gx = -spanX / 2 + (gIdx / Math.max(1, garmentCount - 1)) * spanX;
            const gMat = mats.garmentAccents[(gIdx + i) % mats.garmentAccents.length];
            const gMesh = createHangingGarmentMesh(gMat, wardrobeOrg.garmentStyle);
            gMesh.position.set(gx, plinthH + 1.76 - garmentBaseY, 0);
            garmentMount.add(gMesh);
          }

          bayGroup.add(garmentMount);
          asyncMounts.push(garmentMount);
          hydrateMountWithOptionalGlb(
            garmentMount,
            garmentGlb,
            garmentTargetH,
            onAsyncAssetReady,
            0,
            garmentMaxW,
            garmentMaxD,
            false,
            mats
          );

          if (wardrobeOrg.includeTrouserRack && i % 2 === 0 && !isLongGown) {
            // Pull-out chrome trouser valet frame with neatly folded wool trousers
            const rackFrame = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(moduleWidth - 0.06, 0.014, depth - 0.08)),
              mats.hardware
            );
            rackFrame.position.set(0, plinthH + 0.64, 0.01);
            bayGroup.add(rackFrame);

            [-0.14, 0, 0.14].forEach((tx, tIdx) => {
              const trouserFold = new THREE.Mesh(
                trackGeo(new RoundedBoxGeometry(0.068, 0.38, depth - 0.12, 2, 0.016)),
                mats.garmentAccents[(tIdx + 1) % mats.garmentAccents.length]
              );
              trouserFold.position.set(tx, plinthH + 0.45, 0.01);
              enableShadows(trouserFold);
              bayGroup.add(trouserFold);
            });
          } else if (!isLongGown) {
            for (let d = 0; d < 2; d++) {
              const drw = new THREE.Mesh(
                trackGeo(new THREE.BoxGeometry(moduleWidth - 0.05, 0.26, depth - 0.04)),
                mats.cabinetFront
              );
              drw.position.set(0, plinthH + 0.18 + d * 0.28, 0.01);
              enableShadows(drw);
              bayGroup.add(drw);

              const hnd = createHandleMesh(false, moduleWidth - 0.12);
              hnd.position.set(0, plinthH + 0.22 + d * 0.28, depth / 2 + 0.01);
              bayGroup.add(hnd);
            }
          }

          const doorW = moduleWidth - 0.012;
          const doorH = height - 0.02;
          const pivot = new THREE.Group();
          pivot.position.set(-doorW / 2, plinthH + height / 2, depth / 2 + 0.012);

          if (mod.kind === 'hanging-glass') {
            const frameW = Math.max(
              0.026,
              Math.min(doorProfileSpec.frameWidthM || 0.048, 0.068)
            );
            const hasDoorBorder =
              doorProfileSpec.baseGeometry !== 'slab' ||
              doorProfileSpec.railSystem !== 'none';
            const doorMesh = new THREE.Mesh(
              trackGeo(
                new THREE.BoxGeometry(
                  hasDoorBorder ? doorW - frameW * 1.4 : doorW,
                  hasDoorBorder ? doorH - frameW * 1.4 : doorH,
                  0.014
                )
              ),
              mats.glassFront
            );
            doorMesh.position.set(doorW / 2, 0, 0);
            doorMesh.renderOrder = 10;
            pivot.add(doorMesh);

            if (hasDoorBorder) {
              const gFrameMat =
                doorProfileSpec.baseGeometry === 'elements'
                  ? mats.applianceDark
                  : mats.cabinetFront;
              const topRailG = new THREE.Mesh(
                trackGeo(new RoundedBoxGeometry(doorW, frameW, 0.02, 1, 0.002)),
                gFrameMat
              );
              topRailG.position.set(doorW / 2, doorH / 2 - frameW / 2, 0.002);
              pivot.add(topRailG);

              const botRailG = new THREE.Mesh(
                trackGeo(new RoundedBoxGeometry(doorW, frameW, 0.02, 1, 0.002)),
                gFrameMat
              );
              botRailG.position.set(doorW / 2, -doorH / 2 + frameW / 2, 0.002);
              pivot.add(botRailG);

              [frameW / 2, doorW - frameW / 2].forEach((gx) => {
                const stileG = new THREE.Mesh(
                  trackGeo(
                    new RoundedBoxGeometry(
                      frameW,
                      Math.max(0.08, doorH - frameW * 2),
                      0.02,
                      1,
                      0.002
                    )
                  ),
                  gFrameMat
                );
                stileG.position.set(gx, 0, 0.002);
                pivot.add(stileG);
              });
            }
          } else {
            const doorMesh = createProfiledDoorPanel(
              doorW,
              doorH,
              0.02,
              mats.cabinetFront,
              true
            );
            doorMesh.position.set(doorW / 2, 0, 0);
            pivot.add(doorMesh);
          }

          if (handleStyle !== 'gola-handleless' && !profileSuppressesProtrudingHandles) {
            const tallHandle = createHandleMesh(true, 0.55);
            tallHandle.position.set(doorW - 0.04, 0, 0.012);
            pivot.add(tallHandle);
          }

          bayGroup.add(pivot);
          articulatedParts.push({
            object: pivot,
            type: 'door-left',
            baseValue: 0,
            openDelta: -0.78,
          });
        } else if (mod.kind === 'tall-linen') {
          const doorW = moduleWidth - 0.012;
          const doorH = height - 0.02;
          const pivot = new THREE.Group();
          pivot.position.set(-doorW / 2, plinthH + height / 2, depth / 2 + 0.012);

          const solidDoor = createProfiledDoorPanel(
            doorW,
            doorH,
            0.02,
            mats.cabinetFront,
            true
          );
          solidDoor.position.set(doorW / 2, 0, 0);
          pivot.add(solidDoor);

          if (handleStyle !== 'gola-handleless' && !profileSuppressesProtrudingHandles) {
            const tallHandle = createHandleMesh(true, 0.5);
            tallHandle.position.set(doorW - 0.04, 0, 0.012);
            pivot.add(tallHandle);
          }

          bayGroup.add(pivot);
          articulatedParts.push({
            object: pivot,
            type: 'door-left',
            baseValue: 0,
            openDelta: -0.78,
          });
        } else {
          // Top shelf storage box / basket / hatbox on shelf bays
          const shelfTopOpts = [
            { url: '/models/extracted/wardrobe-top-storage-box.glb', h: 0.22 },
            { url: '/models/extracted/wardrobe-top-hatboxes.glb', h: 0.29 },
            { url: '/models/extracted/wardrobe-woven-basket.glb', h: 0.21 },
          ];
          const shelfTopOpt = shelfTopOpts[i % shelfTopOpts.length];
          const shelfTopMount = new THREE.Group();
          shelfTopMount.position.set(0, plinthH + 1.891, 0);
          bayGroup.add(shelfTopMount);
          asyncMounts.push(shelfTopMount);
          hydrateMountWithOptionalGlb(
            shelfTopMount,
            shelfTopOpt.url,
            shelfTopOpt.h,
            onAsyncAssetReady,
            0,
            moduleWidth - 0.08,
            depth - 0.1,
            false,
            mats
          );

          const shelfGlbSpecs = [
            { url: '/models/extracted/wardrobe-boxes-and-bags.glb', h: 0.23 },
            { url: '/models/extracted/wardrobe-folded-drawer-stack.glb', h: 0.2 },
            { url: '/models/extracted/wardrobe-folded-knitwear.glb', h: 0.21 },
          ];
          [1.04, 1.36, 1.62].forEach((sY, idx) => {
            const shelf = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(moduleWidth - 0.04, 0.02, depth - 0.03)),
              mats.cabinetCarcass
            );
            shelf.position.set(0, plinthH + sY, 0);
            bayGroup.add(shelf);

            const shelfMount = new THREE.Group();
            shelfMount.position.set(0, plinthH + sY + 0.01, 0.01);

            if (wardrobeOrg.includeBagGallery && idx >= 1) {
              const bag = createHandbagMesh(
                idx === 1 ? mats.leatherBag : mats.garmentAccents[2]
              );
              bag.position.set(-0.11, 0, 0.01);
              shelfMount.add(bag);

              const folded = createFoldedStackMesh(Math.min(4, wardrobeOrg.foldedLayers));
              folded.position.set(0.11, 0, -0.01);
              shelfMount.add(folded);
            } else {
              const folded = createFoldedStackMesh(wardrobeOrg.foldedLayers);
              folded.position.set(-0.1, 0, -0.01);
              shelfMount.add(folded);

              const folded2 = createFoldedStackMesh(
                Math.max(2, wardrobeOrg.foldedLayers - 1)
              );
              folded2.position.set(0.13, 0, -0.01);
              folded2.scale.setScalar(0.86);
              shelfMount.add(folded2);
            }

            bayGroup.add(shelfMount);
            asyncMounts.push(shelfMount);
            const spec = shelfGlbSpecs[idx % shelfGlbSpecs.length];
            hydrateMountWithOptionalGlb(
              shelfMount,
              spec.url,
              spec.h,
              onAsyncAssetReady,
              0,
              moduleWidth - 0.08,
              depth - 0.1,
              false,
              mats
            );
          });

          // Footwear display gallery inside open lower shelf section
          const isBoutiqueDual = wardrobeOrg.shoeDisplay === 'boutique-dual';
          const isAngled =
            wardrobeOrg.shoeDisplay === 'angled-tiers' || isBoutiqueDual;
          const shoeTierCount = isBoutiqueDual ? 2 : 1;

          for (let st = 0; st < shoeTierCount; st++) {
            const tierY = plinthH + 0.74 + st * 0.16;
            if (isAngled) {
              const shoeBoard = new THREE.Mesh(
                trackGeo(new THREE.BoxGeometry(moduleWidth - 0.06, 0.012, depth - 0.1)),
                mats.cabinetCarcass
              );
              shoeBoard.position.set(0, tierY, 0.02);
              shoeBoard.rotation.x = 0.22;
              bayGroup.add(shoeBoard);
            }
            const shoePair = createFootwearPairMesh(
              isAngled,
              st % 2 === 0 ? mats.leatherBag : mats.garmentAccents[0]
            );
            shoePair.position.set(-0.08, tierY + 0.01, 0.02);
            bayGroup.add(shoePair);

            if (isBoutiqueDual) {
              const shoePair2 = createFootwearPairMesh(
                isAngled,
                mats.garmentAccents[3]
              );
              shoePair2.position.set(0.12, tierY + 0.01, 0.02);
              bayGroup.add(shoePair2);
            }
          }

          const botDoor = createProfiledDoorPanel(
            moduleWidth - 0.01,
            0.7,
            0.02,
            mats.cabinetFront,
            true
          );
          botDoor.position.set(0, plinthH + 0.36, depth / 2 + 0.01);
          bayGroup.add(botDoor);
        }
      }

      root.add(bayGroup);
    });

    if (bp.hasIsland) {
      const islandW = Math.max(1.1, Math.min(2.4, bp.islandMeters));
      const islandD = 0.72;
      const islandH = 0.84;
      const islandZ = mainRunZ + 1.45;

      const islandGroup = new THREE.Group();
      islandGroup.position.set(0, 0, islandZ);

      const islandBody = new THREE.Mesh(
        trackGeo(new RoundedBoxGeometry(islandW, islandH - 0.04, islandD - 0.02, 2, 0.005)),
        mats.cabinetCarcass
      );
      islandBody.position.set(0, (islandH - 0.04) / 2, 0);
      enableShadows(islandBody);
      islandGroup.add(islandBody);

      const islandCols = Math.max(2, Math.round(islandW / 0.6));
      const islandColW = islandW / islandCols;
      for (let ic = 0; ic < islandCols; ic++) {
        const icx = -islandW / 2 + (ic + 0.5) * islandColW;
        [0.24, 0.58].forEach((rowY) => {
          const idr = createProfiledDoorPanel(
            islandColW - 0.012,
            0.31,
            0.02,
            mats.cabinetFront,
            false,
            false
          );
          idr.position.set(icx, rowY, islandD / 2);
          islandGroup.add(idr);
        });
      }

      const islandStoneTopGeo = trackGeo(new RoundedBoxGeometry(islandW + 0.04, 0.04, islandD + 0.04, 2, 0.006));
      applyWorldSpaceBoxUVs(islandStoneTopGeo);
      const islandStoneTop = new THREE.Mesh(
        islandStoneTopGeo,
        mats.countertop
      );
      islandStoneTop.position.set(0, islandH - 0.02, 0);
      enableShadows(islandStoneTop);
      islandGroup.add(islandStoneTop);

      // Wardrobe island styling: extracted hatboxes / knitwear / jewelry valet / boutique floral
      const leftIslandMount = new THREE.Group();
      leftIslandMount.position.set(-islandW * 0.28, islandH, 0.04);
      if (wardrobeOrg.includeBagGallery) {
        const wBag = createHandbagMesh(mats.leatherBag);
        leftIslandMount.add(wBag);
      } else {
        const islandFold = createFoldedStackMesh(3);
        leftIslandMount.add(islandFold);
      }
      islandGroup.add(leftIslandMount);
      asyncMounts.push(leftIslandMount);
      hydrateMountWithOptionalGlb(
        leftIslandMount,
        wardrobeOrg.includeBagGallery
          ? '/models/extracted/wardrobe-top-hatboxes.glb'
          : '/models/extracted/wardrobe-folded-knitwear.glb',
        0.22,
        onAsyncAssetReady,
        0,
        0.38,
        0.32,
        false,
        mats
      );

      if (wardrobeOrg.includeValetDrawers) {
        const wTray = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.24, 0.014, 0.16, 2, 0.004)),
          mats.hardware
        );
        wTray.position.set(0, islandH + 0.007, 0.05);
        islandGroup.add(wTray);

        [-0.05, 0.05].forEach((vx) => {
          const watchPill = new THREE.Mesh(
            trackGeo(new RoundedBoxGeometry(0.06, 0.018, 0.06, 2, 0.006)),
            mats.leatherBag
          );
          watchPill.position.set(vx, islandH + 0.018, 0.05);
          islandGroup.add(watchPill);
        });
      }

      const floralMount = new THREE.Group();
      floralMount.position.set(islandW * 0.28, islandH, -0.04);
      const wPlant = createPottedPlantMesh(0.8, 'ceramic');
      floralMount.add(wPlant);
      islandGroup.add(floralMount);
      asyncMounts.push(floralMount);
      hydrateMountWithOptionalGlb(
        floralMount,
        '/models/extracted/wardrobe-boutique-floral.glb',
        0.25,
        onAsyncAssetReady,
        0,
        0.26,
        0.26,
        false,
        mats
      );

      root.add(islandGroup);
    }
  } else {
    // KITCHEN SCENES (Modular Straight, Left/Right L-Shape, U-Shape, Island)
    let spanStartIdx: number | null = null;
    const worktopSpans: { start: number; end: number }[] = [];

    bp.mainModules.forEach((mod: BlueprintModule, i: number) => {
      const x = startX + i * moduleWidth;
      const kKind = mod.kind as KitchenModuleKind;
      const isTall =
        kKind === 'tall-oven' || kKind === 'tall-pantry' || kKind === 'tall-fridge';

      if (isTall) {
        if (spanStartIdx !== null) {
          worktopSpans.push({ start: spanStartIdx, end: i - 1 });
          spanStartIdx = null;
        }
        const tower = createTallTower(moduleWidth, kKind, mod.glbUrl);
        tower.position.set(x, 0, mainRunZ);
        root.add(tower);
      } else {
        const hasSelfContainedTop =
          Boolean(mod.glbUrl?.includes('/sims4-')) &&
          !isDoorStyledCabinetGlb(mod.glbUrl);
        if (hasSelfContainedTop) {
          if (spanStartIdx !== null) {
            worktopSpans.push({ start: spanStartIdx, end: i - 1 });
            spanStartIdx = null;
          }
        } else if (spanStartIdx === null) {
          spanStartIdx = i;
        }
        const isHob = kKind === 'base-hob';

        const baseMod = createBaseModule(moduleWidth, kKind, mod.glbUrl);
        baseMod.position.set(x, 0, mainRunZ);
        root.add(baseMod);

        const skipUpperForWindow =
          backWindowX !== null &&
          Math.abs(x - backWindowX) < 0.65 &&
          !isHob;

        const resolvedUpper: UpperCabinetStyle =
          mod.upperStyle && mod.upperStyle !== 'none'
            ? mod.upperStyle
            : mod.hasUpperCabinet === false
            ? 'none'
            : 'cabinet';

        if ((resolvedUpper !== 'none' || isHob || mod.upperGlbUrl) && !skipUpperForWindow) {
          const prevMod = i > 0 ? bp.mainModules[i - 1] : null;
          const nextMod = i < bp.mainModules.length - 1 ? bp.mainModules[i + 1] : null;
          const hasOccupiedUpperOrTall = (neighbor: BlueprintModule | null) => {
            if (!neighbor) return false;
            const nk = neighbor.kind as KitchenModuleKind;
            if (nk === 'tall-oven' || nk === 'tall-pantry' || nk === 'tall-fridge') {
              return true;
            }
            const nUpper =
              neighbor.upperStyle && neighbor.upperStyle !== 'none'
                ? neighbor.upperStyle
                : neighbor.hasUpperCabinet === false
                ? 'none'
                : 'cabinet';
            return nUpper !== 'none' || Boolean(neighbor.upperGlbUrl);
          };
          const allowWideHood =
            !hasOccupiedUpperOrTall(prevMod) && !hasOccupiedUpperOrTall(nextMod);

          const wallMod = createWallCabinet(
            moduleWidth,
            isHob,
            resolvedUpper === 'none' ? 'cabinet' : resolvedUpper,
            mod.upperGlbUrl,
            allowWideHood
          );
          wallMod.position.set(x, 0, mainRunZ - 0.11);
          root.add(wallMod);
        }
      }
    });

    if (spanStartIdx !== null) {
      worktopSpans.push({ start: spanStartIdx, end: bp.mainModules.length - 1 });
    }

    worktopSpans.forEach(({ start, end }) => {
      const baySpan = end - start + 1;
      const spanW = baySpan * moduleWidth;
      const spanCenterX = startX + ((start + end) / 2) * moduleWidth;

      const mainCounterGeo = trackGeo(new RoundedBoxGeometry(spanW + 0.01, 0.042, 0.635, 2, 0.007));
      applyWorldSpaceBoxUVs(mainCounterGeo);
      const mainCounter = new THREE.Mesh(
        mainCounterGeo,
        mats.countertop
      );
      mainCounter.position.set(spanCenterX, 0.88, mainRunZ + 0.015);
      enableShadows(mainCounter);
      root.add(mainCounter);

      const mainBacksplashGeo = trackGeo(new THREE.BoxGeometry(spanW, 0.58, 0.018));
      applyWorldSpaceBoxUVs(mainBacksplashGeo);
      const mainBacksplash = new THREE.Mesh(
        mainBacksplashGeo,
        mats.backsplash
      );
      mainBacksplash.position.set(spanCenterX, 1.18, backWallZ + 0.012);
      mainBacksplash.receiveShadow = true;
      root.add(mainBacksplash);

      if (underCabinetLed) {
        const ledWashPlane = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(spanW - 0.04, 0.46)),
          mats.ledWash
        );
        ledWashPlane.position.set(spanCenterX, 1.25, backWallZ + 0.023);
        root.add(ledWashPlane);
      }
    });

    const isTallKitchenKind = (kind: KitchenModuleKind) =>
      kind === 'tall-oven' || kind === 'tall-pantry' || kind === 'tall-fridge';

    // Stage kitchen styling & greenery across free main-run worktop bays (Y = 0.901)
    let placedMainProps = 0;
    const freeMainIndices = bp.mainModules
      .map((m, idx) => ({ m, idx }))
      .filter(({ m }) => {
        const k = m.kind as KitchenModuleKind;
        return !isTallKitchenKind(k) && k !== 'base-sink' && k !== 'base-hob';
      });

    freeMainIndices.slice(0, 4).forEach(({ idx }, propOrder) => {
      const px = startX + idx * moduleWidth;
      if (propOrder === 0) {
        if (kitchenStyle.glbUrl) {
          const isUtensilRack = kitchenStyle.glbUrl.includes('utensils-spice-caddy');
          const stylingGlbMount = new THREE.Group();
          stylingGlbMount.position.set(px, 0.901, mainRunZ - 0.05);
          root.add(stylingGlbMount);
          asyncMounts.push(stylingGlbMount);
          hydrateMountWithOptionalGlb(
            stylingGlbMount,
            kitchenStyle.glbUrl,
            isUtensilRack ? 0.48 : 0.27,
            onAsyncAssetReady,
            0,
            0.56,
            0.46,
            false,
            mats
          );
        } else {
          const mixerMount = new THREE.Group();
          mixerMount.position.set(px - 0.06, 0.901, mainRunZ - 0.05);
          if (kitchenStyle.showEspressoBar) {
            mixerMount.add(createEspressoMachineMesh());
          } else if (kitchenStyle.showUtensilCrock) {
            mixerMount.add(createUtensilCrockMesh());
          }
          root.add(mixerMount);
          asyncMounts.push(mixerMount);
          hydrateMountWithOptionalGlb(
            mixerMount,
            '/models/extracted/kfbx-stand-mixer.glb',
            0.34,
            onAsyncAssetReady,
            0,
            0.36,
            0.38,
            false,
            mats
          );
        }
      } else if (propOrder === 1) {
        if (kitchenStyle.secondaryGlbUrl) {
          const isUtensilRack =
            kitchenStyle.secondaryGlbUrl.includes('utensils-spice-caddy');
          const utensilsGlbMount = new THREE.Group();
          utensilsGlbMount.position.set(px, 0.901, mainRunZ - 0.05);
          root.add(utensilsGlbMount);
          asyncMounts.push(utensilsGlbMount);
          hydrateMountWithOptionalGlb(
            utensilsGlbMount,
            kitchenStyle.secondaryGlbUrl,
            isUtensilRack ? 0.48 : 0.27,
            onAsyncAssetReady,
            0,
            0.56,
            0.46,
            false,
            mats
          );
        } else {
          const canisterMount = new THREE.Group();
          canisterMount.position.set(px, 0.901, mainRunZ - 0.1);
          if (kitchenStyle.showKnifeBlock) {
            const kBlock = createKnifeBlockMesh();
            kBlock.position.set(-0.13, 0, 0);
            canisterMount.add(kBlock);
          } else if (kitchenStyle.showSpiceJars) {
            const jars = createSpiceJarTrioMesh();
            jars.position.set(-0.12, 0, 0);
            canisterMount.add(jars);
          }
          if (kitchenStyle.showKettle) {
            const kettle = createKettleMesh();
            kettle.position.set(0.13, 0, 0.1);
            kettle.rotation.y = -0.35;
            canisterMount.add(kettle);
          }
          root.add(canisterMount);
          asyncMounts.push(canisterMount);
          hydrateMountWithOptionalGlb(
            canisterMount,
            '/models/extracted/kfbx-canister-set.glb',
            0.22,
            onAsyncAssetReady,
            0,
            0.52,
            0.34,
            false,
            mats
          );
        }
      } else if (propOrder === 2) {
        const plantMount = new THREE.Group();
        plantMount.position.set(px, 0.901, mainRunZ - 0.09);
        if (kitchenStyle.extraPlantCount >= 1) {
          plantMount.add(createPottedPlantMesh(0.78, 'ceramic'));
        } else if (kitchenStyle.showSpiceJars) {
          plantMount.add(createSpiceJarTrioMesh());
        }
        root.add(plantMount);
        asyncMounts.push(plantMount);
        hydrateMountWithOptionalGlb(
          plantMount,
          '/models/extracted/kfbx-potted-plant.glb',
          0.3,
          onAsyncAssetReady,
          0,
          0.3,
          0.3,
          false,
          mats
        );
      } else if (propOrder === 3) {
        const cupMount = new THREE.Group();
        cupMount.position.set(px, 0.901, mainRunZ - 0.02);
        root.add(cupMount);
        asyncMounts.push(cupMount);
        hydrateMountWithOptionalGlb(
          cupMount,
          '/models/extracted/kfbx-espresso-cup-trio.glb',
          0.11,
          onAsyncAssetReady,
          0,
          0.46,
          0.38,
          false,
          mats
        );
      }
      placedMainProps++;
    });

    // Stage extracted Kitchen.fbx tea set, carafe/blender & plate stack onto free wing bays
    if (hasRightReturn || hasLeftReturn) {
      const sideMods = hasRightReturn ? bp.returnModules : bp.leftReturnModules;
      const sideX = hasRightReturn ? startX + (numBays - 1) * moduleWidth : startX;
      const rotY = hasRightReturn ? -Math.PI / 2 : Math.PI / 2;
      const freeWingIndices = sideMods
        .map((m, i) => ({ m, i }))
        .filter(({ m }) => {
          const k = m.kind as KitchenModuleKind;
          return !isTallKitchenKind(k) && k !== 'base-sink' && k !== 'base-hob';
        });
      const wingGlbs = [
        { url: '/models/extracted/kfbx-tea-set.glb', h: 0.19, w: 0.44, d: 0.44 },
        { url: '/models/extracted/kfbx-carafe-blender.glb', h: 0.34, w: 0.28, d: 0.28 },
        { url: '/models/extracted/kfbx-plate-stack.glb', h: 0.16, w: 0.34, d: 0.34 },
      ];
      freeWingIndices.slice(0, 3).forEach(({ i: wIdx }, slot) => {
        const pz = mainRunZ + (wIdx + 1) * moduleWidth;
        const spec = wingGlbs[slot];
        const wingMount = new THREE.Group();
        wingMount.position.set(sideX + (hasRightReturn ? 0.04 : -0.04), 0.901, pz);
        wingMount.rotation.y = rotY;
        root.add(wingMount);
        asyncMounts.push(wingMount);
        hydrateMountWithOptionalGlb(
          wingMount,
          spec.url,
          spec.h,
          onAsyncAssetReady,
          0,
          spec.w,
          spec.d,
          false,
          mats
        );
      });
    }

    // Ensure compact kitchens still get secondary utensil props on a free return wing bay
    if (placedMainProps <= 1 && (hasRightReturn || hasLeftReturn)) {
      const sideMods = hasRightReturn ? bp.returnModules : bp.leftReturnModules;
      const sideX = hasRightReturn ? startX + (numBays - 1) * moduleWidth : startX;
      const freeWingIdx = sideMods.findIndex((m) => {
        const k = m.kind as KitchenModuleKind;
        return !isTallKitchenKind(k) && k !== 'base-sink' && k !== 'base-hob';
      });
      if (freeWingIdx >= 0) {
        const pz = mainRunZ + (freeWingIdx + 1) * moduleWidth;
        if (placedMainProps === 1 && kitchenStyle.secondaryGlbUrl) {
          const isUtensilRack =
            kitchenStyle.secondaryGlbUrl.includes('utensils-spice-caddy');
          const wingUtensilsMount = new THREE.Group();
          wingUtensilsMount.position.set(
            sideX + (hasRightReturn ? 0.05 : -0.05),
            0.901,
            pz
          );
          wingUtensilsMount.rotation.y = hasRightReturn ? -Math.PI / 2 : Math.PI / 2;
          root.add(wingUtensilsMount);
          asyncMounts.push(wingUtensilsMount);
          hydrateMountWithOptionalGlb(
            wingUtensilsMount,
            kitchenStyle.secondaryGlbUrl,
            isUtensilRack ? 0.48 : 0.27,
            onAsyncAssetReady,
            0,
            0.56,
            0.46,
            false,
            mats
          );
        } else if (kitchenStyle.extraPlantCount >= 1) {
          const wingPlant = createPottedPlantMesh(0.85, 'terracotta');
          wingPlant.position.set(sideX, 0.901, pz - 0.11);
          root.add(wingPlant);
        }
      }
    }

    // Right Wing Return (for right L-shape or U-shape)
    if (hasRightReturn && bp.returnModules.length > 0) {
      const rightWingX = startX + (numBays - 1) * moduleWidth;
      const rightCornerTall = isTallKitchenKind(
        bp.mainModules[bp.mainModules.length - 1]?.kind as KitchenModuleKind
      );
      let rSpanStart: number | null = null;
      const rightSpans: { start: number; end: number }[] = [];

      bp.returnModules.forEach((mod, idx) => {
        const r = idx + 1;
        const rz = mainRunZ + r * moduleWidth;
        const kKind = mod.kind as KitchenModuleKind;
        const isTall = isTallKitchenKind(kKind);
        const rMod = isTall
          ? createTallTower(
              moduleWidth,
              kKind as 'tall-oven' | 'tall-pantry' | 'tall-fridge',
              mod.glbUrl
            )
          : createBaseModule(moduleWidth, kKind, mod.glbUrl);
        rMod.rotation.y = -Math.PI / 2;
        rMod.position.set(rightWingX, 0, rz);
        root.add(rMod);

        const hasWingSelfContainedTop =
          Boolean(mod.glbUrl?.includes('/sims4-')) &&
          !isDoorStyledCabinetGlb(mod.glbUrl);
        if (isTall || hasWingSelfContainedTop) {
          if (rSpanStart !== null) {
            rightSpans.push({ start: rSpanStart, end: idx - 1 });
            rSpanStart = null;
          }
        } else if (rSpanStart === null) {
          rSpanStart = idx;
        }
      });
      if (rSpanStart !== null) {
        rightSpans.push({ start: rSpanStart, end: bp.returnModules.length - 1 });
      }

      rightSpans.forEach(({ start, end }) => {
        const startZ =
          start === 0
            ? rightCornerTall
              ? mainRunZ + 0.34
              : mainRunZ + 0.3325
            : mainRunZ + 0.3 + start * moduleWidth;
        const endZ =
          mainRunZ +
          0.3 +
          (end + 1) * moduleWidth +
          (end === bp.returnModules.length - 1 ? 0.015 : 0);
        const spanLen = endZ - startZ;
        if (spanLen > 0.05) {
          const rightCounterGeo = trackGeo(new RoundedBoxGeometry(0.635, 0.042, spanLen, 2, 0.007));
          applyWorldSpaceBoxUVs(rightCounterGeo, { alignGrainAlongZ: true });
          const rightCounter = new THREE.Mesh(
            rightCounterGeo,
            mats.countertop
          );
          rightCounter.position.set(
            rightWingX - 0.015,
            0.88,
            (startZ + endZ) / 2
          );
          enableShadows(rightCounter);
          root.add(rightCounter);
        }
      });
    }

    // Left Wing Return (for left L-shape or U-shape)
    const leftMods =
      bp.shape === 'l-shape' && bp.returnSide === 'left'
        ? bp.returnModules
        : bp.leftReturnModules;
    if (hasLeftReturn && leftMods.length > 0) {
      const leftWingX = startX;
      const leftCornerTall = isTallKitchenKind(
        bp.mainModules[0]?.kind as KitchenModuleKind
      );
      let lSpanStart: number | null = null;
      const leftSpans: { start: number; end: number }[] = [];

      leftMods.forEach((mod, idx) => {
        const l = idx + 1;
        const lz = mainRunZ + l * moduleWidth;
        const kKind = mod.kind as KitchenModuleKind;
        const isTall = isTallKitchenKind(kKind);
        const lMod = isTall
          ? createTallTower(
              moduleWidth,
              kKind as 'tall-oven' | 'tall-pantry' | 'tall-fridge',
              mod.glbUrl
            )
          : createBaseModule(moduleWidth, kKind, mod.glbUrl);
        lMod.rotation.y = Math.PI / 2;
        lMod.position.set(leftWingX, 0, lz);
        root.add(lMod);

        const hasLeftSelfContainedTop =
          Boolean(mod.glbUrl?.includes('/sims4-')) &&
          !isDoorStyledCabinetGlb(mod.glbUrl);
        if (isTall || hasLeftSelfContainedTop) {
          if (lSpanStart !== null) {
            leftSpans.push({ start: lSpanStart, end: idx - 1 });
            lSpanStart = null;
          }
        } else if (lSpanStart === null) {
          lSpanStart = idx;
        }
      });
      if (lSpanStart !== null) {
        leftSpans.push({ start: lSpanStart, end: leftMods.length - 1 });
      }

      leftSpans.forEach(({ start, end }) => {
        const startZ =
          start === 0
            ? leftCornerTall
              ? mainRunZ + 0.34
              : mainRunZ + 0.3325
            : mainRunZ + 0.3 + start * moduleWidth;
        const endZ =
          mainRunZ +
          0.3 +
          (end + 1) * moduleWidth +
          (end === leftMods.length - 1 ? 0.015 : 0);
        const spanLen = endZ - startZ;
        if (spanLen > 0.05) {
          const leftCounterGeo = trackGeo(new RoundedBoxGeometry(0.635, 0.042, spanLen, 2, 0.007));
          applyWorldSpaceBoxUVs(leftCounterGeo, { alignGrainAlongZ: true });
          const leftCounter = new THREE.Mesh(
            leftCounterGeo,
            mats.countertop
          );
          leftCounter.position.set(
            leftWingX + 0.015,
            0.88,
            (startZ + endZ) / 2
          );
          enableShadows(leftCounter);
          root.add(leftCounter);
        }
      });
    }

    // Center Island (with beveled waterfall stone edges + designer bar stools + pendant lights + props)
    if (bp.hasIsland) {
      const islandBays = Math.max(2, Math.min(5, Math.round(bp.islandMeters / moduleWidth)));
      const islandW = islandBays * moduleWidth;
      const islandZ = mainRunZ + 1.48;
      const islandStartX = -islandW / 2 + moduleWidth / 2;

      const wantIslandSink =
        bp.source === 'photo-ai'
          ? Boolean(bp.islandHasSink)
          : bp.islandHasSink ?? !bp.mainModules.some((m) => m.kind === 'base-sink');
      const wantIslandHob = Boolean(bp.islandHasHob);

      for (let k = 0; k < islandBays; k++) {
        const ix = islandStartX + k * moduleWidth;
        const islandBayKind: KitchenModuleKind =
          k === 1 && wantIslandSink
            ? 'base-sink'
            : k === 1 && wantIslandHob
            ? 'base-hob'
            : 'base-drawers';
        const iMod = createBaseModule(moduleWidth, islandBayKind);
        iMod.rotation.y = Math.PI;
        iMod.position.set(ix, 0, islandZ);
        root.add(iMod);
      }

      if (wantIslandHob) {
        const islandHoodCanopy = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.68, 0.06, 0.46, 2, 0.005)),
          mats.applianceSteel
        );
        islandHoodCanopy.position.set(islandStartX + moduleWidth, 2.02, islandZ);
        enableShadows(islandHoodCanopy);
        root.add(islandHoodCanopy);

        const islandChimney = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.24, 0.62, 0.24, 2, 0.004)),
          mats.applianceSteel
        );
        islandChimney.position.set(islandStartX + moduleWidth, 2.34, islandZ);
        enableShadows(islandChimney);
        root.add(islandChimney);
      } else {
        // Warm brass architectural pendant lamps suspended over the island
        const lampCount = islandBays >= 4 ? 3 : 2;
        for (let lp = 0; lp < lampCount; lp++) {
          const lx = -((lampCount - 1) * 0.72) / 2 + lp * 0.72;
          const cord = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.62, 8)),
            mats.castIron
          );
          cord.position.set(lx, 2.34, islandZ + 0.08);
          root.add(cord);

          const shade = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.055, 0.095, 0.11, 18)),
            mats.hardware
          );
          shade.position.set(lx, 1.98, islandZ + 0.08);
          enableShadows(shade);
          root.add(shade);

          const bulb = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(0.032, 12, 10)),
            mats.ledStrip
          );
          bulb.position.set(lx, 1.93, islandZ + 0.08);
          root.add(bulb);
        }
      }

      const islandDepth = 0.88;
      const islandTopGeo = trackGeo(new RoundedBoxGeometry(islandW + 0.08, 0.042, islandDepth, 2, 0.007));
      applyWorldSpaceBoxUVs(islandTopGeo);
      const islandTop = new THREE.Mesh(
        islandTopGeo,
        mats.countertop
      );
      islandTop.position.set(0, 0.88, islandZ + 0.1);
      enableShadows(islandTop);
      root.add(islandTop);

      // Lived-in styling on island counter per KitchenStylingOption
      const boardX = islandStartX + (islandBays - 0.65) * moduleWidth;
      const safeBoardX = Math.min(islandW * 0.28, boardX);
      if (kitchenStyle.showCuttingBoard) {
        const chopBoard = new THREE.Mesh(
          trackGeo(new RoundedBoxGeometry(0.32, 0.018, 0.24, 2, 0.004)),
          mats.woodProp
        );
        chopBoard.position.set(safeBoardX, 0.91, islandZ + 0.12);
        enableShadows(chopBoard);
        root.add(chopBoard);
      }

      const bowlX = wantIslandSink || wantIslandHob ? -islandW * 0.34 : -islandW * 0.25;
      if (kitchenStyle.showFruitBowl) {
        const fruitBowlMount = new THREE.Group();
        fruitBowlMount.position.set(bowlX, 0.901, islandZ + 0.12);
        const centerBowl = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.115, 0.065, 0.062, 18)),
          mats.ceramicWhite
        );
        centerBowl.position.set(0, 0.029, 0);
        enableShadows(centerBowl);
        fruitBowlMount.add(centerBowl);

        [
          { dx: -0.028, dz: -0.01, dy: 0.054, mat: mats.garmentTerracotta },
          { dx: 0.028, dz: 0.018, dy: 0.054, mat: mats.foliageLight },
          { dx: 0.0, dz: -0.022, dy: 0.067, mat: mats.garmentTerracotta },
        ].forEach((fr) => {
          const fruit = new THREE.Mesh(fruitGeo, fr.mat);
          fruit.position.set(fr.dx, fr.dy, fr.dz);
          enableShadows(fruit);
          fruitBowlMount.add(fruit);
        });
        root.add(fruitBowlMount);
        asyncMounts.push(fruitBowlMount);
        hydrateMountWithOptionalGlb(
          fruitBowlMount,
          '/models/extracted/kfbx-fruit-bowl.glb',
          0.19,
          onAsyncAssetReady,
          0,
          0.42,
          0.42,
          false,
          mats
        );
      }

      if (kitchenStyle.extraPlantCount >= 1) {
        const islandPlantMount = new THREE.Group();
        islandPlantMount.position.set(safeBoardX + 0.18, 0.901, islandZ - 0.12);
        islandPlantMount.add(createPottedPlantMesh(0.85, 'ceramic'));
        root.add(islandPlantMount);
        asyncMounts.push(islandPlantMount);
        hydrateMountWithOptionalGlb(
          islandPlantMount,
          '/models/extracted/kfbx-potted-plant.glb',
          0.29,
          onAsyncAssetReady,
          0,
          0.28,
          0.28,
          false,
          mats
        );
      }

      if (!wantIslandSink && !wantIslandHob && islandBays >= 3) {
        const teaMount = new THREE.Group();
        teaMount.position.set(islandW * 0.24, 0.901, islandZ + 0.1);
        root.add(teaMount);
        asyncMounts.push(teaMount);
        hydrateMountWithOptionalGlb(
          teaMount,
          '/models/extracted/kfbx-tea-set.glb',
          0.18,
          onAsyncAssetReady,
          0,
          0.42,
          0.42,
          false,
          mats
        );
      }

      if (islandWaterfall) {
        const waterfallGeo = trackGeo(
          new RoundedBoxGeometry(0.042, 0.9, islandDepth, 2, 0.006)
        );
        applyWorldSpaceBoxUVs(waterfallGeo);
        const leftWaterfall = new THREE.Mesh(waterfallGeo, mats.countertop);
        leftWaterfall.position.set(-islandW / 2 - 0.02, 0.45, islandZ + 0.1);
        enableShadows(leftWaterfall);
        root.add(leftWaterfall);

        const rightWaterfall = new THREE.Mesh(waterfallGeo, mats.countertop);
        rightWaterfall.position.set(islandW / 2 + 0.02, 0.45, islandZ + 0.1);
        enableShadows(rightWaterfall);
        root.add(rightWaterfall);
      }

      if (underCabinetLed) {
        const islandKickLed = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(islandW - 0.08, 0.01, 0.015)),
          mats.ledStrip
        );
        islandKickLed.position.set(0, 0.1, islandZ + 0.44);
        root.add(islandKickLed);
      }

      if (seatingPack.silhouette === 'banquette-bench') {
        const bench = createCatalogSeatMesh(false, Math.max(1.2, islandW - 0.25));
        bench.position.set(0, 0, islandZ + 0.62);
        root.add(bench);
      } else if (seatingPack.silhouette !== 'none') {
        const maxStools = Math.min(seatingPack.maxCount || 3, islandBays);
        const spacing = seatingPack.defaultSpacingM || 0.65;
        for (let s = 0; s < maxStools; s++) {
          const sx =
            maxStools === 1
              ? 0
              : -((maxStools - 1) * spacing) / 2 + s * spacing;
          const stoolGroup = createCatalogSeatMesh(false);
          stoolGroup.position.set(sx, 0, islandZ + 0.58);
          root.add(stoolGroup);
        }
      }
    }
  }

  return {
    root,
    articulatedParts,
    studioBackdropMeshes,
    optionalSurfaceMeshes: {
      leftWall,
      rightWall,
      ceiling: ceilingMesh,
      leftWallDefaultVisible,
      rightWallDefaultVisible,
    },
    surfaceAspects,
    floorDimensions: { width: floorW, depth: roomD },
    disposeGeometries: () => {
      asyncMounts.forEach((m) => {
        if (typeof m.userData?.cancelHydrate === 'function') {
          m.userData.cancelHydrate();
        }
        m.traverse((child) => {
          if (!(child instanceof THREE.Mesh)) return;
          const list = Array.isArray(child.material) ? child.material : [child.material];
          list.forEach((mat) => {
            if (mat?.userData?.isSyncClonedMat) mat.dispose();
          });
        });
      });
      geometries.forEach((g) => g.dispose());
    },
  };
}
