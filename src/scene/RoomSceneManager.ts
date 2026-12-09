import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { DeviceId, RoomState } from '../types/room';
import { buildBedroomScene, type RoomSceneRig } from './roomBuilder';

const DEFAULT_CAMERA_POS = new THREE.Vector3(7.3, 5.8, 7.3);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(-0.25, 0.55, -0.25);

const _tmpColorA = new THREE.Color();
const _tmpColorB = new THREE.Color();

function kelvinToColor(kelvin: number, out: THREE.Color): THREE.Color {
  // Interpolasi halus 2700K (hangat) -> 4200K (netral) -> 6500K (sejuk)
  const k = THREE.MathUtils.clamp(kelvin, 2700, 6500);
  const warm = _tmpColorA.setHex(0xffc978);
  const neutral = _tmpColorB.setHex(0xfff4e4);
  if (k <= 4200) {
    const t = (k - 2700) / (4200 - 2700);
    return out.copy(warm).lerp(neutral, t);
  }
  const cool = _tmpColorA.setHex(0xe0f2fe);
  const t = (k - 4200) / (6500 - 4200);
  return out.copy(neutral).lerp(cool, t);
}

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export interface RoomSceneCallbacks {
  onToggleDevice: (id: DeviceId) => void;
  onHoverDevice: (id: DeviceId | null) => void;
  onContextLost: (lost: boolean) => void;
}

export class RoomSceneManager {
  private container: HTMLElement;
  private callbacks: RoomSceneCallbacks;
  private isSoftwareGl: boolean;
  private reducedMotion: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private rig: RoomSceneRig;
  private hemiLight: THREE.HemisphereLight;
  private windowDirLight: THREE.DirectionalLight;
  private windowBounceLight: THREE.PointLight;
  private rimLight: THREE.DirectionalLight;
  private envTexture: THREE.Texture;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = new THREE.Vector2();
  private lastHoverCheck = 0;
  private hoveredDevice: DeviceId | null = null;
  private highlightedDevice: DeviceId | null = null;

  private targetState: RoomState;
  private animValues = {
    lamp1Intensity: 7.2,
    lamp2Intensity: 7.0,
    acLouverAngle: 0.58,
    acLedIntensity: 1.6,
    dayFactor: 0, // 0 = malam, 1 = siang
    coolTint: 0.5,
  };

  private cameraTransition: {
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  } = {
    active: false,
    targetPos: DEFAULT_CAMERA_POS.clone(),
    targetLook: DEFAULT_CAMERA_TARGET.clone(),
  };

  private clock = new THREE.Clock();
  private frameId = 0;
  private resizeTimer = 0;
  private disposed = false;
  private active = true;
  private lastWidth = 0;
  private lastHeight = 0;
  private lastDpr = 0;

  private bgNightColor = new THREE.Color(0x070b12);
  private bgDayColor = new THREE.Color(0x6f97c4);
  private lamp1Color = new THREE.Color(0xffdfb0);

  constructor(
    container: HTMLElement,
    initialState: RoomState,
    reducedMotion: boolean,
    callbacks: RoomSceneCallbacks,
  ) {
    this.container = container;
    this.targetState = initialState;
    this.reducedMotion = reducedMotion;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.lastWidth = width;
    this.lastHeight = height;
    this.lastDpr = dpr;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.position = 'absolute';
    this.renderer.domElement.style.top = '0';
    this.renderer.domElement.style.left = '0';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = this.bgNightColor.clone();
    this.scene.fog = new THREE.FogExp2(0x232832, 0.018);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    this.scene.environmentIntensity = 0.35;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    this.camera.position.copy(DEFAULT_CAMERA_POS);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(DEFAULT_CAMERA_TARGET);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.minPolarAngle = 0.22;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.06;
    this.controls.minAzimuthAngle = -0.05;
    this.controls.maxAzimuthAngle = Math.PI / 2 + 0.05;
    this.controls.minDistance = 4.5;
    this.controls.maxDistance = 15.5;
    this.controls.enablePan = false;
    this.controls.update();

    this.controls.addEventListener('start', this.handleOrbitStart);

    // Pencahayaan dasar: Hemisphere (langit/lantai) + Cahaya Jendela + Bounce Siang + Rim Light
    this.hemiLight = new THREE.HemisphereLight(0x223254, 0x0d111a, 0.06);
    this.scene.add(this.hemiLight);

    this.windowDirLight = new THREE.DirectionalLight(0x5373b8, 0.11);
    this.windowDirLight.position.set(-7.5, 4.8, 1.4);
    this.windowDirLight.target.position.set(0.4, 0.4, 0.2);
    if (!this.isSoftwareGl) {
      this.windowDirLight.castShadow = true;
      this.windowDirLight.shadow.mapSize.width = 1024;
      this.windowDirLight.shadow.mapSize.height = 1024;
      this.windowDirLight.shadow.camera.near = 1;
      this.windowDirLight.shadow.camera.far = 18;
      this.windowDirLight.shadow.camera.left = -5;
      this.windowDirLight.shadow.camera.right = 5;
      this.windowDirLight.shadow.camera.top = 5;
      this.windowDirLight.shadow.camera.bottom = -5;
      this.windowDirLight.shadow.bias = -0.0008;
      this.windowDirLight.shadow.normalBias = 0.025;
    }
    this.scene.add(this.windowDirLight);
    this.scene.add(this.windowDirLight.target);

    this.windowBounceLight = new THREE.PointLight(0xfff3d6, 0, 10, 1.4);
    this.windowBounceLight.position.set(-2.3, 1.85, 0.6);
    this.scene.add(this.windowBounceLight);

    this.rimLight = new THREE.DirectionalLight(0xcbd5e1, 0.03);
    this.rimLight.position.set(6, 7, 6);
    this.scene.add(this.rimLight);

    // Bangun ruangan & perangkat
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.rig = buildBedroomScene(this.isSoftwareGl, maxAnisotropy);
    this.scene.add(this.rig.root);

    // Sinkronkan nilai animasi awal agar langsung sesuai state awal
    this.syncInitialVisuals(initialState);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
  }

  private syncInitialVisuals(s: RoomState): void {
    this.animValues.lamp1Intensity = s.lamp1.on ? (s.lamp1.brightness / 100) * 12.0 : 0;
    this.animValues.lamp2Intensity = s.lamp2.on ? (s.lamp2.brightness / 100) * 18.0 : 0;
    this.animValues.acLouverAngle = s.ac.on ? 0.58 : 0.0;
    this.animValues.acLedIntensity = s.ac.on ? 1.8 : 0.0;
    this.animValues.dayFactor = s.room.timeOfDay === 'day' ? 1 : 0;
    this.rig.windowEnv.skyMat.map =
      s.room.timeOfDay === 'day' ? this.rig.windowEnv.dayTex : this.rig.windowEnv.nightTex;
    this.rig.windowEnv.skyMat.needsUpdate = true;
    this.rig.ac.display.update(s.ac.on, s.ac.targetTemp, s.ac.mode, s.ac.fan);
  }

  public updateState(nextState: RoomState): void {
    const prevTime = this.targetState.room.timeOfDay;
    this.targetState = nextState;

    if (prevTime !== nextState.room.timeOfDay) {
      this.rig.windowEnv.skyMat.map =
        nextState.room.timeOfDay === 'day'
          ? this.rig.windowEnv.dayTex
          : this.rig.windowEnv.nightTex;
      this.rig.windowEnv.skyMat.needsUpdate = true;
    }

    this.rig.ac.display.update(
      nextState.ac.on,
      nextState.ac.targetTemp,
      nextState.ac.mode,
      nextState.ac.fan,
    );
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  public setHighlightedDevice(deviceId: DeviceId | null): void {
    this.highlightedDevice = deviceId;
  }

  public resetCamera(): void {
    this.cameraTransition.targetPos.copy(DEFAULT_CAMERA_POS);
    this.cameraTransition.targetLook.copy(DEFAULT_CAMERA_TARGET);
    this.cameraTransition.active = true;
  }

  public focusDevice(deviceId: DeviceId): void {
    if (deviceId === 'lamp1') {
      this.cameraTransition.targetPos.set(4.8, 4.4, 5.2);
      this.cameraTransition.targetLook.set(-0.25, 1.9, -0.15);
    } else if (deviceId === 'lamp2') {
      this.cameraTransition.targetPos.set(2.2, 3.0, 1.8);
      this.cameraTransition.targetLook.set(-1.35, 0.95, -2.35);
    } else if (deviceId === 'ac') {
      this.cameraTransition.targetPos.set(4.5, 4.2, 2.5);
      this.cameraTransition.targetLook.set(1.75, 2.05, -2.55);
    } else {
      this.cameraTransition.targetPos.set(1.8, 3.6, 3.6);
      this.cameraTransition.targetLook.set(-2.95, 2.15, -0.55);
    }
    this.cameraTransition.active = true;
  }

  private handleOrbitStart = (): void => {
    this.cameraTransition.active = false;
  };

  public setActive(active: boolean): void {
    if (this.disposed || this.active === active) return;
    this.active = active;
    if (!active) {
      cancelAnimationFrame(this.frameId);
      window.clearTimeout(this.frameId);
      this.frameId = 0;
      return;
    }
    this.clock.getDelta();
    this.onResize();
    this.tick();
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerleave', this.onPointerLeave);
    dom.addEventListener('webglcontextlost', this.onWebglLost);
    dom.addEventListener('webglcontextrestored', this.onWebglRestored);
    window.addEventListener('resize', this.scheduleResize);
  }

  private unbindEvents(): void {
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerleave', this.onPointerLeave);
    dom.removeEventListener('webglcontextlost', this.onWebglLost);
    dom.removeEventListener('webglcontextrestored', this.onWebglRestored);
    window.removeEventListener('resize', this.scheduleResize);
  }

  private scheduleResize = (): void => {
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => {
      this.onResize();
    }, 16);
  };

  private onWebglLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private onWebglRestored = (): void => {
    this.callbacks.onContextLost(false);
  };

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private pickDevice(): DeviceId | null {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.rig.clickables, false);
    if (hits.length === 0) return null;
    const id = hits[0].object.userData.deviceId as DeviceId | undefined;
    return id ?? null;
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.pointerDownPos.set(e.clientX, e.clientY);
  };

  private onPointerUp = (e: PointerEvent): void => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return;

    this.updatePointerNdc(e);
    const hitId = this.pickDevice();
    if (hitId) {
      this.callbacks.onToggleDevice(hitId);
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 50) return;
    this.lastHoverCheck = now;

    this.updatePointerNdc(e);
    const hitId = this.pickDevice();
    if (hitId !== this.hoveredDevice) {
      this.hoveredDevice = hitId;
      this.renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
      this.callbacks.onHoverDevice(hitId);
    }
  };

  private onPointerLeave = (): void => {
    if (this.hoveredDevice !== null) {
      this.hoveredDevice = null;
      this.renderer.domElement.style.cursor = 'grab';
      this.callbacks.onHoverDevice(null);
    }
  };

  public onResize = (): void => {
    if (this.disposed || !this.active) return;
    const cw = this.container.clientWidth;
    const ch = this.container.clientHeight;
    if (cw <= 0 || ch <= 0) return;

    const width = Math.max(cw, 320);
    const height = Math.max(ch, 240);
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    if (width === this.lastWidth && height === this.lastHeight && dpr === this.lastDpr) {
      return;
    }

    this.lastWidth = width;
    this.lastHeight = height;
    this.lastDpr = dpr;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed || !this.active) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = (): void => {
    if (this.disposed || !this.active) return;

    const rawDelta = this.clock.getDelta();
    const delta = Math.min(rawDelta, 0.05);
    const lambda = this.reducedMotion ? 100 : 12;

    const s = this.targetState;

    // 1. Transisi Lampu 1 (lampu utama plafon)
    const targetL1 = s.lamp1.on ? (s.lamp1.brightness / 100) * 12.0 : 0;
    this.animValues.lamp1Intensity = THREE.MathUtils.damp(
      this.animValues.lamp1Intensity,
      targetL1,
      lambda,
      delta,
    );
    kelvinToColor(s.lamp1.colorTemp, this.lamp1Color);
    this.rig.lamp1.light.color.copy(this.lamp1Color);
    this.rig.lamp1.light.intensity = this.animValues.lamp1Intensity;

    const l1GlowRatio = this.animValues.lamp1Intensity / 12.0;
    this.rig.lamp1.bulbMat.emissive.copy(this.lamp1Color);
    this.rig.lamp1.bulbMat.emissiveIntensity = l1GlowRatio * 3.0;
    this.rig.lamp1.shadeMat.emissive.copy(this.lamp1Color);
    this.rig.lamp1.shadeMat.emissiveIntensity = l1GlowRatio * 0.48;

    // 2. Transisi Lampu 2 (lampu belajar) - diperkuat agar tetap terang jelas saat lampu utama mati
    const targetL2 = s.lamp2.on ? (s.lamp2.brightness / 100) * 18.0 : 0;
    this.animValues.lamp2Intensity = THREE.MathUtils.damp(
      this.animValues.lamp2Intensity,
      targetL2,
      lambda,
      delta,
    );
    this.rig.lamp2.light.intensity = this.animValues.lamp2Intensity;

    const l2GlowRatio = this.animValues.lamp2Intensity / 18.0;
    this.rig.lamp2.bounceLight.intensity = l2GlowRatio * 3.6;
    this.rig.lamp2.bulbMat.emissiveIntensity = l2GlowRatio * 4.6;
    this.rig.lamp2.shadeMat.emissiveIntensity = l2GlowRatio * 0.98;
    this.rig.lamp2.beamMat.opacity =
      l2GlowRatio * (s.lamp1.on ? 0.045 : 0.14);

    // 3. Transisi Siang / Malam & Suhu Ruangan (Malam benar-benar gelap, Pagi cerah alami)
    const targetDay = s.room.timeOfDay === 'day' ? 1 : 0;
    this.animValues.dayFactor = THREE.MathUtils.damp(
      this.animValues.dayFactor,
      targetDay,
      8,
      delta,
    );
    const df = this.animValues.dayFactor;

    // Suhu ruang dingin -> sentuhan ambient tipis lebih sejuk
    const targetCool = THREE.MathUtils.clamp((30 - s.room.temp) / 14, 0, 1);
    this.animValues.coolTint = THREE.MathUtils.damp(
      this.animValues.coolTint,
      targetCool,
      4,
      delta,
    );

    const skyColor = _tmpColorA
      .setHex(0x223254)
      .lerp(_tmpColorB.setHex(0xe0f0ff), df);
    this.hemiLight.color.copy(skyColor);
    const groundColor = _tmpColorA
      .setHex(0x0d111a)
      .lerp(_tmpColorB.setHex(0x9c8265), df);
    this.hemiLight.groundColor.copy(groundColor);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.06, 1.25, df);

    const dirColor = _tmpColorA
      .setHex(0x5373b8)
      .lerp(_tmpColorB.setHex(0xfff3d6), df);
    this.windowDirLight.color.copy(dirColor);
    this.windowDirLight.intensity = THREE.MathUtils.lerp(0.11, 2.95, df);

    this.windowBounceLight.intensity = THREE.MathUtils.lerp(0.0, 3.2, df);
    this.rimLight.intensity = THREE.MathUtils.lerp(0.03, 0.36, df);

    this.rig.windowEnv.glassMat.emissive.setHex(0xfff5d6);
    this.rig.windowEnv.glassMat.emissiveIntensity = THREE.MathUtils.lerp(0.0, 0.24, df);
    this.rig.windowEnv.glassMat.opacity = THREE.MathUtils.lerp(0.16, 0.24, df);

    const bgColor = (this.scene.background as THREE.Color).copy(this.bgNightColor).lerp(
      this.bgDayColor,
      df,
    );
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(bgColor);
    }

    // IBL lingkungan rendah sekali di malam hari agar gelap realistis, cerah di pagi hari
    this.scene.environmentIntensity =
      THREE.MathUtils.lerp(0.035, 0.72, df) +
      this.animValues.coolTint * THREE.MathUtils.lerp(0.01, 0.04, df);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(0.95, 1.22, df);

    // 4. Transisi AC (LED, Louver, Partikel Hembusan Udara)
    const targetLouver = s.ac.on ? 0.58 : 0.0;
    this.animValues.acLouverAngle = THREE.MathUtils.damp(
      this.animValues.acLouverAngle,
      targetLouver,
      10,
      delta,
    );
    this.rig.ac.louverPivot.rotation.x = this.animValues.acLouverAngle;

    const targetLed = s.ac.on ? 1.8 : 0.0;
    this.animValues.acLedIntensity = THREE.MathUtils.damp(
      this.animValues.acLedIntensity,
      targetLed,
      12,
      delta,
    );
    this.rig.ac.ledMat.emissiveIntensity = this.animValues.acLedIntensity;
    this.rig.ac.displayMat.emissiveIntensity = s.ac.on ? 1.0 : 0.0;

    // Partikel udara AC: dimatikan saat AC mati atau prefers-reduced-motion aktif
    const showParticles = s.ac.on && !this.reducedMotion;
    this.rig.ac.particlesGroup.visible = showParticles;
    if (showParticles) {
      // Makin rendah suhu target (16°C vs 30°C), makin banyak & cepat partikelnya
      const chillFactor = THREE.MathUtils.clamp((30 - s.ac.targetTemp) / 14, 0.15, 1);
      const fanMult =
        s.ac.fan === 'high' ? 1.35 : s.ac.fan === 'low' ? 0.65 : s.ac.fan === 'medium' ? 1.0 : 0.95;
      const activeCount = Math.round(THREE.MathUtils.lerp(12, 30, chillFactor));
      const baseSpeed = THREE.MathUtils.lerp(0.38, 0.95, chillFactor) * fanMult;

      for (let i = 0; i < this.rig.ac.particles.length; i++) {
        const p = this.rig.ac.particles[i];
        if (i >= activeCount) {
          p.mesh.visible = false;
          continue;
        }
        p.mesh.visible = true;
        p.progress = (p.progress + delta * baseSpeed * p.speedMult) % 1;

        const yDrop = -p.progress * 1.48;
        const zPush = p.progress * 1.25;
        const swayX = Math.sin(p.progress * Math.PI * 2 + p.phase) * 0.06;
        p.mesh.position.set(p.baseX + swayX, yDrop, zPush);

        // Fade in di sirip AC, fade out lembut menuju kasur
        const fade = Math.sin(p.progress * Math.PI);
        (p.mesh.material as THREE.SpriteMaterial).opacity =
          fade * THREE.MathUtils.lerp(0.28, 0.56, chillFactor);
      }
    }

    // 5. Status LED Sensor Cahaya & Sorotan hover / fokus kartu kontrol
    const sensorActive = s.room.lightSensor;
    this.rig.lightSensor.ledMat.emissive.setHex(
      sensorActive ? (s.room.timeOfDay === 'night' ? 0xfbbf24 : 0x34d399) : 0x1e293b,
    );
    this.rig.lightSensor.ledMat.emissiveIntensity = sensorActive ? 1.8 : 0.0;
    this.rig.lightSensor.domeMat.emissiveIntensity =
      sensorActive && s.room.timeOfDay === 'day' ? 0.45 : 0.08;

    const activeHighlight = this.hoveredDevice ?? this.highlightedDevice;
    (this.rig.lamp1.hoverRing.material as THREE.MeshBasicMaterial).opacity =
      activeHighlight === 'lamp1' ? 0.75 : 0;
    (this.rig.lamp2.hoverRing.material as THREE.MeshBasicMaterial).opacity =
      activeHighlight === 'lamp2' ? 0.75 : 0;
    (this.rig.ac.hoverRing.material as THREE.MeshBasicMaterial).opacity =
      activeHighlight === 'ac' ? 0.55 : 0;
    (this.rig.lightSensor.hoverRing.material as THREE.MeshBasicMaterial).opacity =
      activeHighlight === 'lightSensor' ? 0.65 : 0;

    // 6. Transisi fokus kamera lembut
    if (this.cameraTransition.active) {
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        this.cameraTransition.targetPos.x,
        6,
        delta,
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        this.cameraTransition.targetPos.y,
        6,
        delta,
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        this.cameraTransition.targetPos.z,
        6,
        delta,
      );
      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        this.cameraTransition.targetLook.x,
        6,
        delta,
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        this.cameraTransition.targetLook.y,
        6,
        delta,
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        this.cameraTransition.targetLook.z,
        6,
        delta,
      );

      if (
        this.camera.position.distanceTo(this.cameraTransition.targetPos) < 0.03 &&
        this.controls.target.distanceTo(this.cameraTransition.targetLook) < 0.03
      ) {
        this.cameraTransition.active = false;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    this.active = false;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.clearTimeout(this.resizeTimer);
    this.controls.removeEventListener('start', this.handleOrbitStart);
    this.unbindEvents();
    this.controls.dispose();
    this.rig.dispose();
    this.envTexture.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
