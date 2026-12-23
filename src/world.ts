import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  crystalFragmentShader,
  crystalVertexShader,
  flareFragmentShader,
  flareVertexShader,
  mosaicFragmentShader,
  mosaicVertexShader,
  particleFragmentShader,
  particleVertexShader,
} from './shaders';

export interface PalettePreset {
  name: string;
  colorA: THREE.Color;
  colorB: THREE.Color;
  colorC: THREE.Color;
  turbulence: number;
}

export const PALETTE_PRESETS: PalettePreset[] = [
  {
    name: 'COSMIC HELIX',
    colorA: new THREE.Color('#67e8f9'),
    colorB: new THREE.Color('#a855f7'),
    colorC: new THREE.Color('#f472b6'),
    turbulence: 0.45,
  },
  {
    name: 'CYBER MATRIX',
    colorA: new THREE.Color('#38bdf8'),
    colorB: new THREE.Color('#34d399'),
    colorC: new THREE.Color('#fde047'),
    turbulence: 0.65,
  },
  {
    name: 'SOLAR FLARE',
    colorA: new THREE.Color('#f43f5e'),
    colorB: new THREE.Color('#fb923c'),
    colorC: new THREE.Color('#c084fc'),
    turbulence: 0.85,
  },
  {
    name: 'MONOCHROME LAB',
    colorA: new THREE.Color('#e2e8f0'),
    colorB: new THREE.Color('#818cf8'),
    colorC: new THREE.Color('#22d3ee'),
    turbulence: 0.35,
  },
];

export class WebGLWorld {
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();

  private particleMat: THREE.ShaderMaterial;
  private crystalMat: THREE.ShaderMaterial;
  private crystalMesh: THREE.Mesh;
  private flareMat: THREE.ShaderMaterial;
  private mosaicMat: THREE.ShaderMaterial;
  private mosaicMesh: THREE.InstancedMesh;

  private targetProgress = 0;
  private currentProgress = 0;
  private mouse = new THREE.Vector2(0, 0);
  private targetMouse = new THREE.Vector2(0, 0);
  private mutateBoost = 0;
  private shockTime = -1;

  private targetColorA = PALETTE_PRESETS[0].colorA.clone();
  private targetColorB = PALETTE_PRESETS[0].colorB.clone();
  private targetColorC = PALETTE_PRESETS[0].colorC.clone();
  private targetTurbulence = PALETTE_PRESETS[0].turbulence;

  private onStageUpdate?: (progress: number, activeStage: number) => void;

  constructor(
    canvas: HTMLCanvasElement,
    onStageUpdate?: (progress: number, activeStage: number) => void
  ) {
    this.onStageUpdate = onStageUpdate;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor('#040409', 1);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    this.camera.position.set(0, 0, 11.5);

    const { geometry, material } = this.createParticles(75000);
    this.particleMat = material;
    const points = new THREE.Points(geometry, this.particleMat);
    points.frustumCulled = false;
    this.scene.add(points);

    // Central iridescent Fresnel crystal core
    this.crystalMat = new THREE.ShaderMaterial({
      vertexShader: crystalVertexShader,
      fragmentShader: crystalFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uMutate: { value: 0 },
        uOpacity: { value: 0.6 },
        uColorA: { value: PALETTE_PRESETS[0].colorA.clone() },
        uColorB: { value: PALETTE_PRESETS[0].colorB.clone() },
        uColorC: { value: PALETTE_PRESETS[0].colorC.clone() },
      },
    });
    this.crystalMesh = new THREE.Mesh(
      new THREE.TorusKnotGeometry(1.55, 0.36, 180, 28),
      this.crystalMat
    );
    this.crystalMesh.position.set(0, 0, -1.5);
    this.scene.add(this.crystalMesh);

    this.flareMat = new THREE.ShaderMaterial({
      vertexShader: flareVertexShader,
      fragmentShader: flareFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.4 },
        uColorA: { value: PALETTE_PRESETS[0].colorA.clone() },
        uColorB: { value: PALETTE_PRESETS[0].colorB.clone() },
        uMouse: { value: new THREE.Vector2() },
      },
    });
    const flareQuad = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), this.flareMat);
    flareQuad.position.set(0, 0, -3.5);
    this.scene.add(flareQuad);

    const mosaic = this.createMosaicTunnel(1200);
    this.mosaicMesh = mosaic.mesh;
    this.mosaicMat = mosaic.material;
    this.scene.add(this.mosaicMesh);

    // Post-processing: RenderPass -> UnrealBloomPass -> OutputPass
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.54,
      0.5,
      0.28
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointermove', this.handlePointerMove);
    this.animate();
  }

  private createParticles(count: number) {
    const pos0 = new Float32Array(count * 3);
    const pos1 = new Float32Array(count * 3);
    const pos2 = new Float32Array(count * 3);
    const pos3 = new Float32Array(count * 3);
    const randoms = new Float32Array(count);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const r = Math.random();
      randoms[i] = r;
      sizes[i] = 0.6 + Math.random() * 1.9;

      // 0: Vertical iridescent spine + ambient starfield
      if (i < count * 0.72) {
        const y = (Math.random() - 0.5) * 14.0;
        const helix = y * 1.45 + (i % 3) * 2.094;
        const radius = 0.45 + Math.pow(Math.random(), 2.0) * 1.65;
        pos0[i3] = Math.cos(helix) * radius;
        pos0[i3 + 1] = y;
        pos0[i3 + 2] = Math.sin(helix) * radius;
      } else {
        pos0[i3] = (Math.random() - 0.5) * 22.0;
        pos0[i3 + 1] = (Math.random() - 0.5) * 14.0;
        pos0[i3 + 2] = (Math.random() - 0.5) * 12.0;
      }

      // 1: Selected Work — energy core & halo inside mosaic tunnel
      const phi1 = Math.acos(2 * Math.random() - 1);
      const theta1 = Math.random() * Math.PI * 2;
      const rad1 =
        i < count * 0.55 ? Math.pow(Math.random(), 0.6) * 2.3 : 3.2 + Math.random() * 4.5;
      pos1[i3] = rad1 * Math.sin(phi1) * Math.cos(theta1);
      pos1[i3 + 1] = rad1 * Math.sin(phi1) * Math.sin(theta1);
      pos1[i3 + 2] = rad1 * Math.cos(phi1) * 0.65;

      // 2: Tech & Lab — swirling chromatic vortex
      const arm = i % 4;
      const t2 = Math.pow(Math.random(), 0.75) * 8.0;
      const swirl = t2 * 1.35 + (arm * Math.PI) / 2;
      const scatter = (Math.random() - 0.5) * (0.4 + t2 * 0.22);
      pos2[i3] = Math.cos(swirl) * t2 + scatter;
      pos2[i3 + 1] = (Math.random() - 0.5) * (2.6 / (1.0 + t2 * 0.25));
      pos2[i3 + 2] = Math.sin(swirl) * t2 + scatter;

      // 3: Collaborate — twisted figure-eight infinity ribbon
      const u = Math.random() * Math.PI * 2;
      const ribbonWidth = (Math.random() - 0.5) * 1.1;
      const scale = 4.6;
      const denom = 1 + Math.sin(u) * Math.sin(u);
      const lx = (scale * Math.cos(u)) / denom;
      const ly = (scale * Math.sin(u) * Math.cos(u)) / denom;
      const twist = u * 2.0;
      pos3[i3] = lx + Math.cos(twist) * ribbonWidth * 0.45;
      pos3[i3 + 1] = ly + Math.sin(twist) * ribbonWidth * 0.45;
      pos3[i3 + 2] = Math.sin(u * 2.0) * 1.8 + (Math.random() - 0.5) * 0.4;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(pos0, 3));
    geometry.setAttribute('aPos0', new THREE.BufferAttribute(pos0, 3));
    geometry.setAttribute('aPos1', new THREE.BufferAttribute(pos1, 3));
    geometry.setAttribute('aPos2', new THREE.BufferAttribute(pos2, 3));
    geometry.setAttribute('aPos3', new THREE.BufferAttribute(pos3, 3));
    geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uMouse: { value: new THREE.Vector2() },
        uTurbulence: { value: PALETTE_PRESETS[0].turbulence },
        uMutate: { value: 0 },
        uShockCenter: { value: new THREE.Vector2() },
        uShockTime: { value: -1 },
        uColorA: { value: PALETTE_PRESETS[0].colorA.clone() },
        uColorB: { value: PALETTE_PRESETS[0].colorB.clone() },
        uColorC: { value: PALETTE_PRESETS[0].colorC.clone() },
      },
    });

    return { geometry, material };
  }

  private createMosaicTunnel(count: number) {
    const geom = new THREE.PlaneGeometry(0.42, 0.28);
    const material = new THREE.ShaderMaterial({
      vertexShader: mosaicVertexShader,
      fragmentShader: mosaicFragmentShader,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uLabVisibility: { value: 0 },
        uMutate: { value: 0 },
        uColorA: { value: PALETTE_PRESETS[0].colorA.clone() },
        uColorB: { value: PALETTE_PRESETS[0].colorB.clone() },
      },
    });

    const mesh = new THREE.InstancedMesh(geom, material, count);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const ring = Math.floor(i / 40);
      const angle = ((i % 40) / 40) * Math.PI * 2 + ring * 0.14;
      const radius = 3.8 + (ring % 4) * 0.55;
      const z = (ring - 15) * 0.65;

      dummy.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, z);
      dummy.lookAt(0, 0, z);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;

    return { mesh, material };
  }

  public setProgress(progress: number) {
    this.targetProgress = THREE.MathUtils.clamp(progress, 0, 3);
  }

  public applyPreset(index: number) {
    const preset = PALETTE_PRESETS[index] ?? PALETTE_PRESETS[0];
    this.targetColorA.copy(preset.colorA);
    this.targetColorB.copy(preset.colorB);
    this.targetColorC.copy(preset.colorC);
    this.targetTurbulence = preset.turbulence;
    this.mutateBoost = 1.0;
  }

  public triggerMutate() {
    this.mutateBoost = 1.25;
  }

  public triggerShockwave(ndcX: number, ndcY: number) {
    this.particleMat.uniforms.uShockCenter.value.set(ndcX, ndcY);
    this.shockTime = 0;
  }

  private handleResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.composer.setSize(window.innerWidth, window.innerHeight);
    this.bloomPass.setSize(window.innerWidth, window.innerHeight);
    const pr = Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(pr);
    this.particleMat.uniforms.uPixelRatio.value = pr;
  };

  private handlePointerMove = (e: PointerEvent) => {
    this.targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.targetMouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
  };

  private animate = () => {
    requestAnimationFrame(this.animate);
    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    if (this.shockTime >= 0) {
      this.shockTime += delta * 1.45;
      if (this.shockTime >= 1.35) this.shockTime = -1;
    }

    this.currentProgress = THREE.MathUtils.lerp(
      this.currentProgress,
      this.targetProgress,
      0.065
    );
    this.mouse.lerp(this.targetMouse, 0.08);
    this.mutateBoost = THREE.MathUtils.lerp(this.mutateBoost, 0, 0.05);

    this.particleMat.uniforms.uColorA.value.lerp(this.targetColorA, 0.05);
    this.particleMat.uniforms.uColorB.value.lerp(this.targetColorB, 0.05);
    this.particleMat.uniforms.uColorC.value.lerp(this.targetColorC, 0.05);
    this.particleMat.uniforms.uTurbulence.value = THREE.MathUtils.lerp(
      this.particleMat.uniforms.uTurbulence.value,
      this.targetTurbulence,
      0.05
    );

    this.particleMat.uniforms.uTime.value = elapsed;
    this.particleMat.uniforms.uProgress.value = this.currentProgress;
    this.particleMat.uniforms.uMouse.value.copy(this.mouse);
    this.particleMat.uniforms.uMutate.value = this.mutateBoost;
    this.particleMat.uniforms.uShockTime.value = this.shockTime;

    // Crystal core animation & visibility (strongest in stages 0 & 2)
    this.crystalMesh.rotation.x = elapsed * 0.22 + this.mouse.y * 0.35;
    this.crystalMesh.rotation.y = elapsed * 0.3 + this.mouse.x * 0.35;
    const crystalScale = 0.85 + Math.sin(elapsed * 0.8) * 0.05 + this.mutateBoost * 0.15;
    this.crystalMesh.scale.setScalar(crystalScale);
    this.crystalMat.uniforms.uTime.value = elapsed;
    this.crystalMat.uniforms.uMutate.value = this.mutateBoost;
    this.crystalMat.uniforms.uColorA.value.copy(this.particleMat.uniforms.uColorA.value);
    this.crystalMat.uniforms.uColorB.value.copy(this.particleMat.uniforms.uColorB.value);
    this.crystalMat.uniforms.uColorC.value.copy(this.particleMat.uniforms.uColorC.value);
    this.crystalMat.uniforms.uOpacity.value =
      0.42 + Math.exp(-Math.pow(this.currentProgress - 2.0, 2) * 1.8) * 0.45;

    // Soften center flare on Stage 1 so the luminous core blends gently with the translucent cards
    const stage1Weight = Math.exp(-Math.pow(this.currentProgress - 1.0, 2) * 2.2);
    const flarePeak =
      stage1Weight * 0.18 +
      Math.exp(-Math.pow(this.currentProgress - 2.0, 2) * 1.6) * 0.68 +
      0.16;
    this.bloomPass.strength = 0.54 - stage1Weight * 0.18;
    this.flareMat.uniforms.uTime.value = elapsed;
    this.flareMat.uniforms.uIntensity.value = flarePeak;
    this.flareMat.uniforms.uMouse.value.copy(this.mouse);
    this.flareMat.uniforms.uColorA.value.copy(this.particleMat.uniforms.uColorA.value);
    this.flareMat.uniforms.uColorB.value.copy(this.particleMat.uniforms.uColorB.value);

    // Mosaic tunnel visibility peaks at stage 1
    const labVis = Math.exp(-Math.pow(this.currentProgress - 1.0, 2) * 2.4);
    this.mosaicMat.uniforms.uTime.value = elapsed;
    this.mosaicMat.uniforms.uLabVisibility.value = labVis;
    this.mosaicMat.uniforms.uMutate.value = this.mutateBoost;
    this.mosaicMat.uniforms.uColorA.value.copy(this.particleMat.uniforms.uColorA.value);
    this.mosaicMat.uniforms.uColorB.value.copy(this.particleMat.uniforms.uColorB.value);
    this.mosaicMesh.rotation.z = elapsed * 0.08;

    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, this.mouse.x * 0.85, 0.05);
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, this.mouse.y * 0.6, 0.05);
    this.camera.lookAt(0, 0, 0);

    const activeStage = Math.round(this.currentProgress);
    this.onStageUpdate?.(this.currentProgress, activeStage);

    this.composer.render();
  };
}
