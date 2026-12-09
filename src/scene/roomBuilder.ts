import * as THREE from 'three';
import type { DeviceId } from '../types/room';
import {
  createAcDisplayController,
  createAirParticleTexture,
  createClockFaceTexture,
  createCurtainTexture,
  createMonitorScreenTexture,
  createPaintingTexture,
  createRugTexture,
  createSkyBackdropTexture,
  createWoodPlankTexture,
  type AcDisplayController,
} from './textures';

export interface AirParticleData {
  mesh: THREE.Sprite;
  baseX: number;
  phase: number;
  progress: number;
  speedMult: number;
}

export interface RoomSceneRig {
  root: THREE.Group;
  clickables: THREE.Object3D[];
  deviceGroups: Record<DeviceId, THREE.Group>;
  lamp1: {
    light: THREE.PointLight;
    bulbMat: THREE.MeshStandardMaterial;
    shadeMat: THREE.MeshStandardMaterial;
    hoverRing: THREE.Mesh;
  };
  lamp2: {
    light: THREE.SpotLight;
    bounceLight: THREE.PointLight;
    bulbMat: THREE.MeshStandardMaterial;
    shadeMat: THREE.MeshStandardMaterial;
    beamMat: THREE.MeshBasicMaterial;
    hoverRing: THREE.Mesh;
  };
  ac: {
    display: AcDisplayController;
    displayMat: THREE.MeshStandardMaterial;
    ledMat: THREE.MeshStandardMaterial;
    louverPivot: THREE.Group;
    particlesGroup: THREE.Group;
    particles: AirParticleData[];
    hoverRing: THREE.Mesh;
  };
  lightSensor: {
    ledMat: THREE.MeshStandardMaterial;
    domeMat: THREE.MeshStandardMaterial;
    hoverRing: THREE.Mesh;
  };
  windowEnv: {
    skyMat: THREE.MeshBasicMaterial;
    nightTex: THREE.CanvasTexture;
    dayTex: THREE.CanvasTexture;
    glassMat: THREE.MeshPhysicalMaterial;
  };
  dispose: () => void;
}

function tagDeviceRecursive(obj: THREE.Object3D, deviceId: DeviceId): void {
  obj.userData.deviceId = deviceId;
  obj.traverse((child) => {
    child.userData.deviceId = deviceId;
  });
}

export function buildBedroomScene(
  isSoftwareGl: boolean,
  maxAnisotropy: number,
): RoomSceneRig {
  const root = new THREE.Group();
  const clickables: THREE.Object3D[] = [];

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Tekstur Prosedural ---
  const woodFloorTex = track(createWoodPlankTexture(maxAnisotropy));
  const rugTex = track(createRugTexture(maxAnisotropy));
  const curtainTex = track(createCurtainTexture(maxAnisotropy));
  const nightTex = track(createSkyBackdropTexture('night', maxAnisotropy));
  const dayTex = track(createSkyBackdropTexture('day', maxAnisotropy));
  const clockTex = track(createClockFaceTexture(maxAnisotropy));
  const monitorTex = track(createMonitorScreenTexture(maxAnisotropy));
  const artMountainTex = track(createPaintingTexture('mountain', maxAnisotropy));
  const artSunTex = track(createPaintingTexture('sun', maxAnisotropy));
  const acDisplay = createAcDisplayController(maxAnisotropy);
  track(acDisplay.texture);
  const airParticleTex = track(createAirParticleTexture());

  // --- Material Bersama ---
  const wallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4efe6,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  const wallOuterMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe3ddd3,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  const woodLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd5ac7b,
      roughness: 0.65,
      metalness: 0.05,
    }),
  );
  const woodWarmMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xa67449,
      roughness: 0.58,
      metalness: 0.06,
    }),
  );
  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.35,
      metalness: 0.85,
    }),
  );
  const brushedSteelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.28,
      metalness: 0.88,
    }),
  );
  const whiteMatteMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.5,
      metalness: 0.08,
    }),
  );

  // =========================================================
  // 1. LANTAI & DINDING POTONGAN ISOMETRIK
  // =========================================================
  const floorGeo = track(new THREE.BoxGeometry(6.4, 0.18, 6.4));
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: woodFloorTex,
      roughness: 0.68,
      metalness: 0.04,
    }),
  );
  const floorEdgeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb79062,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );
  const floorMesh = new THREE.Mesh(floorGeo, [
    floorEdgeMat,
    floorEdgeMat,
    floorMat,
    floorEdgeMat,
    floorEdgeMat,
    floorEdgeMat,
  ]);
  floorMesh.position.set(0, -0.09, 0);
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Dinding Belakang (Z = -3.12, membentang X = -3.2 .. +3.2)
  const backWallGeo = track(new THREE.BoxGeometry(6.4, 3.25, 0.16));
  const backWall = new THREE.Mesh(backWallGeo, [
    wallOuterMat,
    wallOuterMat,
    wallOuterMat,
    wallOuterMat,
    wallMat,
    wallOuterMat,
  ]);
  backWall.position.set(0, 1.625, -3.12);
  backWall.receiveShadow = true;
  backWall.castShadow = true;
  root.add(backWall);

  // Dinding Kiri (X = -3.12) dengan lubang jendela sesungguhnya!
  // Jendela berada pada Z = -0.3 .. +1.5, Y = 0.85 .. 2.55
  const addLeftWallSegment = (zMin: number, zMax: number, yMin: number, yMax: number) => {
    const len = zMax - zMin;
    const h = yMax - yMin;
    const geo = track(new THREE.BoxGeometry(0.16, h, len));
    const mesh = new THREE.Mesh(geo, [
      wallMat,
      wallOuterMat,
      wallOuterMat,
      wallOuterMat,
      wallOuterMat,
      wallOuterMat,
    ]);
    mesh.position.set(-3.12, (yMin + yMax) / 2, (zMin + zMax) / 2);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    root.add(mesh);
  };
  // Segmen belakang jendela (Z: -3.2 .. -0.3)
  addLeftWallSegment(-3.2, -0.3, 0, 3.25);
  // Segmen depan jendela (Z: +1.5 .. +3.2)
  addLeftWallSegment(1.5, 3.2, 0, 3.25);
  // Bawah jendela (Z: -0.3 .. +1.5, Y: 0 .. 0.85)
  addLeftWallSegment(-0.3, 1.5, 0, 0.85);
  // Atas jendela (Z: -0.3 .. +1.5, Y: 2.55 .. 3.25)
  addLeftWallSegment(-0.3, 1.5, 2.55, 3.25);

  // Lis lantai (baseboard)
  const baseboardMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.75 }),
  );
  const backBase = new THREE.Mesh(track(new THREE.BoxGeometry(6.24, 0.1, 0.03)), baseboardMat);
  backBase.position.set(0.08, 0.05, -3.025);
  backBase.receiveShadow = true;
  root.add(backBase);

  const leftBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 0.1, 6.24)), baseboardMat);
  leftBase.position.set(-3.025, 0.05, 0.08);
  leftBase.receiveShadow = true;
  root.add(leftBase);

  // =========================================================
  // 2. PANEL LANGIT LUAR, JENDELA, GORDEN & PINTU
  // =========================================================
  const skyMat = track(
    new THREE.MeshBasicMaterial({
      map: nightTex,
      side: THREE.DoubleSide,
    }),
  );
  const skyPanel = new THREE.Mesh(track(new THREE.PlaneGeometry(4.8, 3.6)), skyMat);
  skyPanel.position.set(-4.35, 1.78, 0.55);
  skyPanel.rotation.y = Math.PI / 2;
  root.add(skyPanel);

  // Kusen & kaca jendela
  const windowFrameGroup = new THREE.Group();
  const winFrameMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.05 }),
  );
  const winSill = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.06, 1.92)), winFrameMat);
  winSill.position.set(-3.1, 0.85, 0.6);
  winSill.castShadow = true;
  winSill.receiveShadow = true;
  windowFrameGroup.add(winSill);

  const winTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.06, 1.88)), winFrameMat);
  winTop.position.set(-3.1, 2.55, 0.6);
  windowFrameGroup.add(winTop);

  for (const zPos of [-0.3, 0.6, 1.5]) {
    const mullion = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 1.7, 0.055)), winFrameMat);
    mullion.position.set(-3.12, 1.7, zPos);
    mullion.castShadow = true;
    windowFrameGroup.add(mullion);
  }
  const midBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.045, 1.8)), winFrameMat);
  midBar.position.set(-3.12, 1.7, 0.6);
  windowFrameGroup.add(midBar);

  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.1,
      metalness: 0.0,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    }),
  );
  const glassPane = new THREE.Mesh(track(new THREE.BoxGeometry(0.02, 1.66, 1.76)), glassMat);
  glassPane.position.set(-3.12, 1.7, 0.6);
  windowFrameGroup.add(glassPane);

  // Batang & tirai gorden kiri-kanan
  const curtainRod = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.02, 0.02, 2.35, 12)),
    darkMetalMat,
  );
  curtainRod.rotation.x = Math.PI / 2;
  curtainRod.position.set(-2.95, 2.66, 0.6);
  windowFrameGroup.add(curtainRod);

  const curtainMat = track(
    new THREE.MeshStandardMaterial({
      map: curtainTex,
      roughness: 0.85,
      metalness: 0.0,
    }),
  );
  const buildCurtainPanel = (zCenter: number) => {
    const panel = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const pleat = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.055, 0.065, 1.92, 10)),
        curtainMat,
      );
      pleat.position.set(0, 0, (i - 1.5) * 0.095);
      pleat.castShadow = true;
      pleat.receiveShadow = true;
      panel.add(pleat);
    }
    panel.position.set(-2.94, 1.68, zCenter);
    return panel;
  };
  windowFrameGroup.add(buildCurtainPanel(-0.28));
  windowFrameGroup.add(buildCurtainPanel(1.48));
  root.add(windowFrameGroup);

  // Pintu kayu di dinding kiri depan (Z = +2.38)
  const doorGroup = new THREE.Group();
  const doorFrameMat = track(new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.6 }));
  const doorLeafMat = track(new THREE.MeshStandardMaterial({ color: 0xf1e8d9, roughness: 0.58 }));
  const doorFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 2.15, 0.94)), doorFrameMat);
  doorFrame.position.set(-3.03, 1.075, 2.38);
  doorFrame.receiveShadow = true;
  doorGroup.add(doorFrame);

  const doorLeaf = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.06, 0.84)), doorLeafMat);
  doorLeaf.position.set(-3.01, 1.03, 2.38);
  doorLeaf.castShadow = true;
  doorLeaf.receiveShadow = true;
  doorGroup.add(doorLeaf);

  const doorHandle = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.035, 12, 12)),
    track(new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.25, metalness: 0.85 })),
  );
  doorHandle.position.set(-2.96, 1.02, 2.04);
  doorGroup.add(doorHandle);
  root.add(doorGroup);

  // =========================================================
  // 3. KARPET BUNDAR DI TENGAH
  // =========================================================
  const rugGeo = track(new THREE.CylinderGeometry(1.02, 1.04, 0.022, 48));
  const rugMat = track(
    new THREE.MeshStandardMaterial({
      map: rugTex,
      roughness: 0.94,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const rugMesh = new THREE.Mesh(rugGeo, rugMat);
  rugMesh.position.set(-0.25, 0.014, 0.55);
  rugMesh.receiveShadow = true;
  root.add(rugMesh);

  // =========================================================
  // 4. RAK BUKU DI SUDUT KIRI-BELAKANG
  // =========================================================
  const bookshelf = new THREE.Group();
  bookshelf.position.set(-2.72, 0, -1.78);
  const bsFrameThick = 0.04;
  const bsW = 0.44;
  const bsD = 1.25;
  const bsH = 1.92;

  const bsSideGeo = track(new THREE.BoxGeometry(bsW, bsH, bsFrameThick));
  const bsLeft = new THREE.Mesh(bsSideGeo, woodLightMat);
  bsLeft.position.set(0, bsH / 2, -bsD / 2 + bsFrameThick / 2);
  bsLeft.castShadow = true;
  bsLeft.receiveShadow = true;
  bookshelf.add(bsLeft);

  const bsRight = new THREE.Mesh(bsSideGeo, woodLightMat);
  bsRight.position.set(0, bsH / 2, bsD / 2 - bsFrameThick / 2);
  bsRight.castShadow = true;
  bsRight.receiveShadow = true;
  bookshelf.add(bsRight);

  const bsBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, bsH, bsD)), woodWarmMat);
  bsBack.position.set(-bsW / 2 + 0.015, bsH / 2, 0);
  bsBack.receiveShadow = true;
  bookshelf.add(bsBack);

  const shelfLevels = [0.06, 0.52, 0.98, 1.44, 1.9];
  const shelfGeo = track(new THREE.BoxGeometry(bsW - 0.02, 0.035, bsD - 0.04));
  const bookColors = [0x60a5fa, 0xfbbf24, 0x34d399, 0xf87171, 0xa78bfa, 0xfb923c, 0x94a3b8];
  const bookMats = bookColors.map((c) =>
    track(new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 })),
  );

  shelfLevels.forEach((sy, idx) => {
    const shelf = new THREE.Mesh(shelfGeo, woodLightMat);
    shelf.position.set(0.01, sy, 0);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    bookshelf.add(shelf);

    if (idx < shelfLevels.length - 1) {
      let zCursor = -bsD / 2 + 0.1;
      for (let b = 0; b < 9; b++) {
        if ((idx + b) % 5 === 4) {
          zCursor += 0.08;
          continue;
        }
        const bw = 0.042 + ((b * 7 + idx) % 3) * 0.014;
        const bh = 0.24 + ((b * 5 + idx * 3) % 4) * 0.032;
        const bd = 0.24;
        const book = new THREE.Mesh(
          track(new THREE.BoxGeometry(bd, bh, bw)),
          bookMats[(b + idx * 2) % bookMats.length],
        );
        book.position.set(0.04, sy + 0.018 + bh / 2, zCursor + bw / 2);
        book.castShadow = true;
        book.receiveShadow = true;
        bookshelf.add(book);
        zCursor += bw + 0.012;
        if (zCursor > bsD / 2 - 0.1) break;
      }
    }
  });
  root.add(bookshelf);

  // =========================================================
  // 5. MEJA BELAJAR, MONITOR, BUKU & KURSI KANTOR
  // =========================================================
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-1.12, 0, -2.52);

  // Daun meja
  const deskTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.88, 0.055, 0.86)), woodWarmMat);
  deskTop.position.set(0, 0.75, 0);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  deskGroup.add(deskTop);

  // Laci kanan
  const drawerCabinet = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.48, 0.725, 0.78)),
    woodLightMat,
  );
  drawerCabinet.position.set(0.65, 0.3625, 0.02);
  drawerCabinet.castShadow = true;
  drawerCabinet.receiveShadow = true;
  deskGroup.add(drawerCabinet);

  for (let d = 0; d < 3; d++) {
    const face = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.19, 0.025)), woodLightMat);
    face.position.set(0.65, 0.15 + d * 0.225, 0.415);
    deskGroup.add(face);
    const knob = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.016, 0.025)), brushedSteelMat);
    knob.position.set(0.65, 0.15 + d * 0.225, 0.435);
    deskGroup.add(knob);
  }

  // Kaki meja kiri
  const legGeo = track(new THREE.BoxGeometry(0.06, 0.725, 0.06));
  for (const lz of [-0.34, 0.34]) {
    const leg = new THREE.Mesh(legGeo, woodWarmMat);
    leg.position.set(-0.86, 0.3625, lz);
    leg.castShadow = true;
    leg.receiveShadow = true;
    deskGroup.add(leg);
  }

  // Monitor komputer
  const monBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.018, 0.18)), darkMetalMat);
  monBase.position.set(0.05, 0.786, -0.18);
  monBase.castShadow = true;
  deskGroup.add(monBase);

  const monNeck = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.16, 0.04)), darkMetalMat);
  monNeck.position.set(0.05, 0.87, -0.22);
  monNeck.castShadow = true;
  deskGroup.add(monNeck);

  const monBezel = new THREE.Mesh(track(new THREE.BoxGeometry(0.74, 0.44, 0.032)), darkMetalMat);
  monBezel.position.set(0.05, 1.06, -0.18);
  monBezel.castShadow = true;
  deskGroup.add(monBezel);

  const monScreenMat = track(
    new THREE.MeshStandardMaterial({
      map: monitorTex,
      emissiveMap: monitorTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.45,
      roughness: 0.2,
    }),
  );
  const monScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.69, 0.39)), monScreenMat);
  monScreen.position.set(0.05, 1.06, -0.162);
  deskGroup.add(monScreen);

  // Keyboard & mouse
  const kbMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.36, 0.014, 0.13)),
    track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })),
  );
  kbMesh.position.set(0.0, 0.785, 0.12);
  kbMesh.castShadow = true;
  deskGroup.add(kbMesh);

  const mouseMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.06, 0.02, 0.095)),
    whiteMatteMat,
  );
  mouseMesh.position.set(0.28, 0.788, 0.13);
  mouseMesh.castShadow = true;
  deskGroup.add(mouseMesh);

  // Buku tulis terbuka + tumpukan buku di bawah sorotan Lampu 2
  const bookOpenBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.32, 0.018, 0.24)),
    track(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 })),
  );
  bookOpenBase.position.set(-0.46, 0.787, 0.08);
  bookOpenBase.rotation.y = 0.16;
  bookOpenBase.castShadow = true;
  bookOpenBase.receiveShadow = true;
  deskGroup.add(bookOpenBase);

  const bookPages = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.29, 0.016, 0.22)),
    track(new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.85 })),
  );
  bookPages.position.set(-0.46, 0.799, 0.08);
  bookPages.rotation.y = 0.16;
  bookPages.castShadow = true;
  bookPages.receiveShadow = true;
  deskGroup.add(bookPages);

  // Mug kecil & tanaman sukulen di meja
  const mugMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.036, 0.032, 0.085, 16)),
    track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })),
  );
  mugMesh.position.set(-0.34, 0.82, -0.14);
  mugMesh.castShadow = true;
  mugMesh.receiveShadow = true;
  deskGroup.add(mugMesh);

  const potMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.065, 0.048, 0.11, 16)),
    track(new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.6 })),
  );
  potMesh.position.set(0.68, 0.835, -0.14);
  potMesh.castShadow = true;
  deskGroup.add(potMesh);

  const plantMat = track(new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.65 }));
  for (let p = 0; p < 5; p++) {
    const leaf = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 10, 10)), plantMat);
    const angle = (p / 5) * Math.PI * 2;
    leaf.scale.set(0.75, 1.4, 0.75);
    leaf.position.set(0.68 + Math.cos(angle) * 0.03, 0.92, -0.14 + Math.sin(angle) * 0.03);
    leaf.castShadow = true;
    deskGroup.add(leaf);
  }
  root.add(deskGroup);

  // Kursi kantor biru
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-1.12, 0, -1.68);
  chairGroup.rotation.y = 0.25;
  const chairFabricMat = track(
    new THREE.MeshStandardMaterial({ color: 0x5c8ab5, roughness: 0.82, metalness: 0.04 }),
  );
  // Roda & kaki bintang 5
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.035, 0.03, 0.28)), darkMetalMat);
    arm.position.set(Math.sin(a) * 0.14, 0.055, Math.cos(a) * 0.14);
    arm.rotation.y = a;
    arm.castShadow = true;
    chairGroup.add(arm);

    const wheel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 0.025, 12)), darkMetalMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(Math.sin(a) * 0.26, 0.025, Math.cos(a) * 0.26);
    chairGroup.add(wheel);
  }
  const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.38, 12)), darkMetalMat);
  stem.position.set(0, 0.26, 0);
  chairGroup.add(stem);

  const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.075, 0.44)), chairFabricMat);
  seat.position.set(0, 0.46, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  chairGroup.add(seat);

  const backPost = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.42, 0.035)), darkMetalMat);
  backPost.position.set(0, 0.65, 0.22);
  chairGroup.add(backPost);

  const backrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.42, 0.07)), chairFabricMat);
  backrest.position.set(0, 0.82, 0.2);
  backrest.castShadow = true;
  backrest.receiveShadow = true;
  chairGroup.add(backrest);
  root.add(chairGroup);

  // =========================================================
  // 6. HIASAN DINDING (LUKISAN & JAM)
  // =========================================================
  const addFrame = (x: number, y: number, w: number, h: number, tex: THREE.CanvasTexture) => {
    const fGroup = new THREE.Group();
    const border = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.05, h + 0.05, 0.03)), woodWarmMat);
    border.castShadow = true;
    fGroup.add(border);
    const art = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w, h)),
      track(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 })),
    );
    art.position.z = 0.017;
    fGroup.add(art);
    fGroup.position.set(x, y, -3.02);
    root.add(fGroup);
  };
  addFrame(-1.42, 2.02, 0.42, 0.42, artMountainTex);
  addFrame(-0.84, 1.88, 0.34, 0.34, artSunTex);

  // Jam dinding
  const clockGroup = new THREE.Group();
  clockGroup.position.set(0.32, 2.32, -3.02);
  const clockRim = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 28)),
    darkMetalMat,
  );
  clockRim.rotation.x = Math.PI / 2;
  clockRim.castShadow = true;
  clockGroup.add(clockRim);
  const clockFace = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.195, 28)),
    track(new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.4 })),
  );
  clockFace.position.z = 0.022;
  clockGroup.add(clockFace);
  root.add(clockGroup);

  // =========================================================
  // 7. TEMPAT TIDUR & NAKAS (KANAN)
  // =========================================================
  const bedGroup = new THREE.Group();
  bedGroup.position.set(1.85, 0, -1.78);

  const bedFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.56, 0.26, 2.26)), woodWarmMat);
  bedFrame.position.set(0, 0.21, 0);
  bedFrame.castShadow = true;
  bedFrame.receiveShadow = true;
  bedGroup.add(bedFrame);

  // Kaki tempat tidur
  const bedLegGeo = track(new THREE.BoxGeometry(0.08, 0.1, 0.08));
  for (const lx of [-0.7, 0.7]) {
    for (const lz of [-1.05, 1.05]) {
      const leg = new THREE.Mesh(bedLegGeo, woodWarmMat);
      leg.position.set(lx, 0.05, lz);
      leg.castShadow = true;
      bedGroup.add(leg);
    }
  }

  // Headboard menempel dinding belakang
  const headboard = new THREE.Mesh(track(new THREE.BoxGeometry(1.58, 0.96, 0.09)), woodLightMat);
  headboard.position.set(0, 0.48, -1.12);
  headboard.castShadow = true;
  headboard.receiveShadow = true;
  bedGroup.add(headboard);

  // Kasur
  const mattressMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 }));
  const mattress = new THREE.Mesh(track(new THREE.BoxGeometry(1.44, 0.2, 2.12)), mattressMat);
  mattress.position.set(0, 0.43, 0.02);
  mattress.castShadow = true;
  mattress.receiveShadow = true;
  bedGroup.add(mattress);

  // Selimut biru lembut
  const duvetMat = track(new THREE.MeshStandardMaterial({ color: 0xcbe0ed, roughness: 0.88 }));
  const duvet = new THREE.Mesh(track(new THREE.BoxGeometry(1.48, 0.12, 1.48)), duvetMat);
  duvet.position.set(0, 0.49, 0.36);
  duvet.castShadow = true;
  duvet.receiveShadow = true;
  bedGroup.add(duvet);

  // Dua bantal empuk
  const pillowGeo = track(new THREE.BoxGeometry(0.56, 0.11, 0.34));
  for (const px of [-0.36, 0.36]) {
    const pillow = new THREE.Mesh(pillowGeo, mattressMat);
    pillow.position.set(px, 0.58, -0.78);
    pillow.rotation.x = 0.12;
    pillow.castShadow = true;
    pillow.receiveShadow = true;
    bedGroup.add(pillow);
  }
  root.add(bedGroup);

  // Nakas di samping tempat tidur
  const nightstand = new THREE.Group();
  nightstand.position.set(0.68, 0, -2.68);
  const nsBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.48, 0.44)), woodLightMat);
  nsBody.position.set(0, 0.24, 0);
  nsBody.castShadow = true;
  nsBody.receiveShadow = true;
  nightstand.add(nsBody);

  const nsDrawer = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 0.16, 0.02)), woodWarmMat);
  nsDrawer.position.set(0, 0.33, 0.225);
  nightstand.add(nsDrawer);

  const nsBook = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.18, 0.03, 0.24)),
    track(new THREE.MeshStandardMaterial({ color: 0xfcd34d, roughness: 0.7 })),
  );
  nsBook.position.set(-0.04, 0.495, 0.02);
  nsBook.castShadow = true;
  nightstand.add(nsBook);
  root.add(nightstand);

  // =========================================================
  // 8. PERANGKAT 1: LAMPU 1 (LAMPU UTAMA PLAFON)
  // =========================================================
  const lamp1Group = new THREE.Group();
  lamp1Group.position.set(-0.25, 2.68, -0.15);

  const canopy = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 20)),
    brushedSteelMat,
  );
  canopy.position.y = 0.62;
  lamp1Group.add(canopy);

  const cord = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 10)),
    darkMetalMat,
  );
  cord.position.y = 0.31;
  lamp1Group.add(cord);

  // Kap lampu kubah (LatheGeometry)
  const domePoints = [
    new THREE.Vector2(0.02, 0.18),
    new THREE.Vector2(0.12, 0.17),
    new THREE.Vector2(0.28, 0.1),
    new THREE.Vector2(0.36, -0.02),
    new THREE.Vector2(0.34, -0.04),
  ];
  const lamp1ShadeGeo = track(new THREE.LatheGeometry(domePoints, 28));
  const lamp1ShadeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.38,
      metalness: 0.08,
      emissive: new THREE.Color(0xffdfa8),
      emissiveIntensity: 0.3,
      side: THREE.DoubleSide,
    }),
  );
  const lamp1Shade = new THREE.Mesh(lamp1ShadeGeo, lamp1ShadeMat);
  lamp1Shade.castShadow = true;
  lamp1Group.add(lamp1Shade);

  const lamp1Collar = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.045, 0.055, 0.06, 16)),
    track(new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.25, metalness: 0.85 })),
  );
  lamp1Collar.position.y = 0.19;
  lamp1Group.add(lamp1Collar);

  const lamp1BulbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff7ed,
      emissive: new THREE.Color(0xffdfa0),
      emissiveIntensity: 2.2,
      roughness: 0.15,
    }),
  );
  const lamp1Bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.095, 20, 16)), lamp1BulbMat);
  lamp1Bulb.position.y = -0.01;
  lamp1Group.add(lamp1Bulb);

  const lamp1HoverRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.41, 0.015, 8, 36)),
    track(new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0 })),
  );
  lamp1HoverRing.rotation.x = Math.PI / 2;
  lamp1HoverRing.position.y = -0.03;
  lamp1Group.add(lamp1HoverRing);

  const lamp1HitProxy = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.42, 12, 12)),
    track(new THREE.MeshBasicMaterial({ visible: false })),
  );
  lamp1HitProxy.position.y = 0.04;
  lamp1Group.add(lamp1HitProxy);

  const lamp1Light = new THREE.PointLight(0xffdfb0, 9.0, 16, 1.55);
  lamp1Light.position.set(0, -0.15, 0);
  if (!isSoftwareGl) {
    lamp1Light.castShadow = true;
    lamp1Light.shadow.mapSize.width = 1024;
    lamp1Light.shadow.mapSize.height = 1024;
    lamp1Light.shadow.camera.near = 0.3;
    lamp1Light.shadow.camera.far = 14;
    lamp1Light.shadow.bias = -0.0025;
    lamp1Light.shadow.normalBias = 0.035;
  }
  lamp1Group.add(lamp1Light);

  tagDeviceRecursive(lamp1Group, 'lamp1');
  clickables.push(lamp1HitProxy, lamp1Shade, lamp1Bulb);
  root.add(lamp1Group);

  // =========================================================
  // 9. PERANGKAT 2: LAMPU 2 (LAMPU BELAJAR DI MEJA)
  // =========================================================
  const lamp2Group = new THREE.Group();
  lamp2Group.position.set(-1.82, 0.778, -2.62);

  const l2Base = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.09, 0.11, 0.028, 20)),
    darkMetalMat,
  );
  l2Base.position.y = 0.014;
  l2Base.castShadow = true;
  l2Base.receiveShadow = true;
  lamp2Group.add(l2Base);

  const l2LowerArm = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.012, 0.014, 0.26, 10)),
    brushedSteelMat,
  );
  l2LowerArm.position.set(-0.02, 0.14, -0.02);
  l2LowerArm.rotation.z = 0.22;
  l2LowerArm.rotation.x = 0.15;
  l2LowerArm.castShadow = true;
  lamp2Group.add(l2LowerArm);

  const l2Joint = new THREE.Mesh(track(new THREE.SphereGeometry(0.022, 12, 12)), darkMetalMat);
  l2Joint.position.set(-0.048, 0.265, -0.04);
  lamp2Group.add(l2Joint);

  const l2UpperArm = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.011, 0.012, 0.22, 10)),
    brushedSteelMat,
  );
  l2UpperArm.position.set(0.03, 0.34, 0.02);
  l2UpperArm.rotation.z = -0.78;
  l2UpperArm.rotation.x = 0.55;
  l2UpperArm.castShadow = true;
  lamp2Group.add(l2UpperArm);

  const l2HeadGroup = new THREE.Group();
  l2HeadGroup.position.set(0.12, 0.39, 0.08);
  l2HeadGroup.rotation.z = -0.58;
  l2HeadGroup.rotation.x = 0.32;

  const lamp2ShadeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.32,
      metalness: 0.25,
      emissive: new THREE.Color(0xffe6b3),
      emissiveIntensity: 0.35,
      side: THREE.DoubleSide,
    }),
  );
  const l2Cone = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.095, 0.14, 22, 1, true)),
    lamp2ShadeMat,
  );
  l2Cone.castShadow = true;
  l2HeadGroup.add(l2Cone);

  const l2Cap = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.026, 0.036, 0.04, 16)),
    darkMetalMat,
  );
  l2Cap.position.y = 0.075;
  l2HeadGroup.add(l2Cap);

  const lamp2BulbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: new THREE.Color(0xffe094),
      emissiveIntensity: 3.8,
      roughness: 0.12,
    }),
  );
  const l2Bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.038, 14, 12)), lamp2BulbMat);
  l2Bulb.position.y = -0.035;
  l2HeadGroup.add(l2Bulb);

  const lamp2BeamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffe49e,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const l2Beam = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.36, 0.56, 24, 1, true)),
    lamp2BeamMat,
  );
  l2Beam.position.y = -0.32;
  l2HeadGroup.add(l2Beam);
  lamp2Group.add(l2HeadGroup);

  const lamp2HoverRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.14, 0.01, 8, 28)),
    track(new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0 })),
  );
  lamp2HoverRing.rotation.x = Math.PI / 2;
  lamp2HoverRing.position.y = 0.015;
  lamp2Group.add(lamp2HoverRing);

  const lamp2HitProxy = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.34, 0.48, 0.34)),
    track(new THREE.MeshBasicMaterial({ visible: false })),
  );
  lamp2HitProxy.position.set(0.03, 0.24, 0.02);
  lamp2Group.add(lamp2HitProxy);

  const lamp2Light = new THREE.SpotLight(0xffe4a8, 18.0, 7.0, Math.PI / 3.6, 0.62, 1.25);
  lamp2Light.position.set(0.12, 0.36, 0.08);
  lamp2Light.target.position.set(-1.44, 0.78, -2.42);
  if (!isSoftwareGl) {
    lamp2Light.castShadow = true;
    lamp2Light.shadow.mapSize.width = 1024;
    lamp2Light.shadow.mapSize.height = 1024;
    lamp2Light.shadow.camera.near = 0.15;
    lamp2Light.shadow.camera.far = 5.5;
    lamp2Light.shadow.bias = -0.0012;
    lamp2Light.shadow.normalBias = 0.02;
  }
  lamp2Group.add(lamp2Light);
  root.add(lamp2Light.target);

  // Cahaya pantulan lokal di atas meja agar area buku dan meja belajar tampak terang jelas
  const lamp2BounceLight = new THREE.PointLight(0xffdf9e, 3.2, 3.2, 1.45);
  lamp2BounceLight.position.set(0.18, 0.3, 0.12);
  lamp2Group.add(lamp2BounceLight);

  tagDeviceRecursive(lamp2Group, 'lamp2');
  clickables.push(lamp2HitProxy, l2Cone, l2Base);
  root.add(lamp2Group);

  // =========================================================
  // 10. PERANGKAT 3: AC DINDING & PARTIKEL UDARA
  // =========================================================
  const acGroup = new THREE.Group();
  acGroup.position.set(1.85, 2.48, -2.86);

  const acBodyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.28,
      metalness: 0.12,
    }),
  );
  const acBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.38, 0.34, 0.3)), acBodyMat);
  acBody.castShadow = true;
  acBody.receiveShadow = true;
  acGroup.add(acBody);

  // Kisi-kisi atas (intake)
  const acIntake = new THREE.Mesh(track(new THREE.BoxGeometry(1.26, 0.025, 0.18)), darkMetalMat);
  acIntake.position.set(0, 0.172, -0.02);
  acGroup.add(acIntake);

  // Strip panel depan
  const acFrontTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.36, 0.018, 0.02)),
    brushedSteelMat,
  );
  acFrontTrim.position.set(0, -0.06, 0.155);
  acGroup.add(acFrontTrim);

  // Layar digital suhu target AC
  const acDisplayMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x090d14,
      map: acDisplay.texture,
      emissiveMap: acDisplay.texture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 1.0,
      roughness: 0.18,
    }),
  );
  const acDisplayMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.28, 0.105)), acDisplayMat);
  acDisplayMesh.position.set(0.36, 0.035, 0.152);
  acGroup.add(acDisplayMesh);

  // Indikator LED status AC
  const acLedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 1.6,
      roughness: 0.2,
    }),
  );
  const acLed = new THREE.Mesh(track(new THREE.SphereGeometry(0.018, 12, 12)), acLedMat);
  acLed.position.set(0.56, 0.035, 0.154);
  acGroup.add(acLed);

  // Sirip louver AC yang membuka saat nyala
  const louverPivot = new THREE.Group();
  louverPivot.position.set(0, -0.14, 0.13);
  const louverBlade = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 0.016, 0.065)), whiteMatteMat);
  louverBlade.position.set(0, 0, -0.02);
  louverPivot.add(louverBlade);
  acGroup.add(louverPivot);

  const acHoverRing = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.44, 0.4, 0.36)),
    track(new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0 })),
  );
  acGroup.add(acHoverRing);

  const acHitProxy = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.44, 0.42, 0.42)),
    track(new THREE.MeshBasicMaterial({ visible: false })),
  );
  acGroup.add(acHitProxy);

  // Partikel hembusan udara AC (maksimal 30 partikel)
  const particlesGroup = new THREE.Group();
  const particles: AirParticleData[] = [];
  const PARTICLE_COUNT = 30;
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const pMat = track(
      new THREE.SpriteMaterial({
        map: airParticleTex,
        color: 0xbae6fd,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    const sprite = new THREE.Sprite(pMat);
    const scale = 0.16 + (i % 4) * 0.035;
    sprite.scale.set(scale, scale * 1.4, 1);
    const baseX = -0.5 + ((i * 0.37) % 1) * 1.0;
    particlesGroup.add(sprite);
    particles.push({
      mesh: sprite,
      baseX,
      phase: i * 0.65,
      progress: i / PARTICLE_COUNT,
      speedMult: 0.85 + (i % 5) * 0.08,
    });
  }
  particlesGroup.position.set(0, -0.18, 0.18);
  acGroup.add(particlesGroup);

  tagDeviceRecursive(acGroup, 'ac');
  clickables.push(acHitProxy, acBody);
  root.add(acGroup);

  // =========================================================
  // 11. SENSOR CAHAYA (LDR) DI DEKAT JENDELA
  // =========================================================
  const sensorGroup = new THREE.Group();
  sensorGroup.position.set(-3.01, 2.38, -0.58);

  const sensorCase = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.055, 0.14, 0.1)),
    whiteMatteMat,
  );
  sensorCase.castShadow = true;
  sensorCase.receiveShadow = true;
  sensorGroup.add(sensorCase);

  const sensorBezel = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.06, 0.09, 0.068)),
    darkMetalMat,
  );
  sensorBezel.position.set(0.005, 0.012, 0);
  sensorGroup.add(sensorBezel);

  // Kubah fotodioda LDR
  const sensorDomeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.2,
      metalness: 0.15,
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 0.25,
    }),
  );
  const sensorDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.022, 14, 12)),
    sensorDomeMat,
  );
  sensorDome.position.set(0.032, 0.02, 0);
  sensorGroup.add(sensorDome);

  // LED indikator status sensor cahaya
  const sensorLedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: new THREE.Color(0x34d399),
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );
  const sensorLed = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.011, 10, 10)),
    sensorLedMat,
  );
  sensorLed.position.set(0.031, -0.042, 0);
  sensorGroup.add(sensorLed);

  const sensorHoverRing = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.11, 0.2, 0.16)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        wireframe: true,
        transparent: true,
        opacity: 0,
      }),
    ),
  );
  sensorGroup.add(sensorHoverRing);

  const sensorHitProxy = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.16, 0.24, 0.2)),
    track(new THREE.MeshBasicMaterial({ visible: false })),
  );
  sensorGroup.add(sensorHitProxy);

  tagDeviceRecursive(sensorGroup, 'lightSensor');
  clickables.push(sensorHitProxy, sensorCase);
  root.add(sensorGroup);

  return {
    root,
    clickables,
    deviceGroups: {
      lamp1: lamp1Group,
      lamp2: lamp2Group,
      ac: acGroup,
      lightSensor: sensorGroup,
    },
    lamp1: {
      light: lamp1Light,
      bulbMat: lamp1BulbMat,
      shadeMat: lamp1ShadeMat,
      hoverRing: lamp1HoverRing,
    },
    lamp2: {
      light: lamp2Light,
      bounceLight: lamp2BounceLight,
      bulbMat: lamp2BulbMat,
      shadeMat: lamp2ShadeMat,
      beamMat: lamp2BeamMat,
      hoverRing: lamp2HoverRing,
    },
    ac: {
      display: acDisplay,
      displayMat: acDisplayMat,
      ledMat: acLedMat,
      louverPivot,
      particlesGroup,
      particles,
      hoverRing: acHoverRing,
    },
    lightSensor: {
      ledMat: sensorLedMat,
      domeMat: sensorDomeMat,
      hoverRing: sensorHoverRing,
    },
    windowEnv: {
      skyMat,
      nightTex,
      dayTex,
      glassMat,
    },
    dispose: () => {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
