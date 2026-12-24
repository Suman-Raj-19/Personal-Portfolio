import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { audioEngine } from './audio';
import {
  haloFragmentShader,
  haloVertexShader,
  particleFragmentShader,
  particleVertexShader,
  ribbonFragmentShader,
  ribbonVertexShader,
  shardFragmentShader,
  shardVertexShader,
} from './shaders';

export interface PalettePreset {
  name: string;
  colorA: THREE.Color;
  colorB: THREE.Color;
  colorC: THREE.Color;
  turbulence: number;
}

// First preset matches @jerrythewebdev's iconic champagne-gold / violet / cyan obsidian palette
export const PALETTE_PRESETS: PalettePreset[] = [
  {
    name: 'AURORA NOIR',
    colorA: new THREE.Color('#7dd3fc'), // crisp ice cyan
    colorB: new THREE.Color('#a78bfa'), // royal violet
    colorC: new THREE.Color('#f5d08a'), // champagne gold stardust
    turbulence: 0.42,
  },
  {
    name: 'CYBER MATRIX',
    colorA: new THREE.Color('#38bdf8'),
    colorB: new THREE.Color('#34d399'),
    colorC: new THREE.Color('#fde047'),
    turbulence: 0.6,
  },
  {
    name: 'SOLAR FLARE',
    colorA: new THREE.Color('#fb7185'),
    colorB: new THREE.Color('#fb923c'),
    colorC: new THREE.Color('#c084fc'),
    turbulence: 0.78,
  },
  {
    name: 'MONOCHROME LAB',
    colorA: new THREE.Color('#f1f5f9'),
    colorB: new THREE.Color('#94a3b8'),
    colorC: new THREE.Color('#67e8f9'),
    turbulence: 0.3,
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
  private particlePoints: THREE.Points;
  private shardMat: THREE.ShaderMaterial;
  private shardMesh: THREE.InstancedMesh;
  private ribbonMat: THREE.ShaderMaterial;
  private ribbonMesh: THREE.Mesh;
  private haloMat: THREE.ShaderMaterial;
  private haloQuad: THREE.Mesh;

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

  private onScrollFrame?: (progress: number, activeStage: number) => void;

  constructor(
    canvas: HTMLCanvasElement,
    onScrollFrame?: (progress: number, activeStage: number) => void
  ) {
    this.onScrollFrame = onScrollFrame;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor('#030307', 1);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      48,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    this.camera.position.set(0, 0, 12.2);

    // 1. Fine iridescent stardust particle field (65k crisp jewel points)
    const { geometry, material } = this.createParticles(65000);
    this.particleMat = material;
    this.particlePoints = new THREE.Points(geometry, this.particleMat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);

    // 2. Signature diagonal prismatic glass light shards
    const shards = this.createGlassShards(28);
    this.shardMesh = shards.mesh;
    this.shardMat = shards.material;
    this.scene.add(this.shardMesh);

    // 3. Delicate sculpted Fresnel figure-eight / ribbon curve
    const curvePts: THREE.Vector3[] = [];
    const segments = 120;
    for (let i = 0; i <= segments; i++) {
      const t = (i / segments) * Math.PI * 2;
      const denom = 1 + Math.sin(t) * Math.sin(t);
      const x = (3.8 * Math.cos(t)) / denom;
      const y = (3.8 * Math.sin(t) * Math.cos(t)) / denom;
      const z = Math.sin(t * 2.0) * 1.1;
      curvePts.push(new THREE.Vector3(x, y, z));
    }
    const ribbonCurve = new THREE.CatmullRomCurve3(curvePts, true);
    this.ribbonMat = new THREE.ShaderMaterial({
      vertexShader: ribbonVertexShader,
      fragmentShader: ribbonFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uMutate: { value: 0 },
        uOpacity: { value: 0.55 },
        uColorA: { value: PALETTE_PRESETS[0].colorA.clone() },
        uColorB: { value: PALETTE_PRESETS[0].colorB.clone() },
        uColorC: { value: PALETTE_PRESETS[0].colorC.clone() },
      },
    });
    this.ribbonMesh = new THREE.Mesh(
      new THREE.TubeGeometry(ribbonCurve, 220, 0.09, 20, true),
      this.ribbonMat
    );
    this.ribbonMesh.position.set(0, 0, -1.2);
    this.scene.add(this.ribbonMesh);

    // 4. Subtle chromatic ring halo (never washes out cards)
    this.haloMat = new THREE.ShaderMaterial({
      vertexShader: haloVertexShader,
      fragmentShader: haloFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.45 },
        uColorA: { value: PALETTE_PRESETS[0].colorA.clone() },
        uColorB: { value: PALETTE_PRESETS[0].colorB.clone() },
        uMouse: { value: new THREE.Vector2() },
      },
    });
    this.haloQuad = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), this.haloMat);
    this.haloQuad.position.set(0, 0, -4.0);
    this.scene.add(this.haloQuad);

    // 5. Refined cinematic bloom (subtle jewel sparkle, zero haze)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.42,
      0.45,
      0.34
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
      // Mostly tiny sharp stardust with rare brighter stars
      sizes[i] = r > 0.96 ? 1.8 + Math.random() * 1.4 : 0.45 + Math.random() * 1.1;

      // 0: Hero — twisted vertical helical spine + wide obsidian starfield
      if (i < count * 0.58) {
        const y = (Math.random() - 0.5) * 14.0;
        const strand = i % 2 === 0 ? 0 : Math.PI;
        const helix = y * 0.85 + strand;
        const radius = 0.5 + Math.pow(Math.random(), 2.1) * 2.2;
        pos0[i3] = Math.cos(helix) * radius + (Math.random() - 0.5) * 0.35;
        pos0[i3 + 1] = y;
        pos0[i3 + 2] = Math.sin(helix) * radius + (Math.random() - 0.5) * 0.35;
      } else {
        pos0[i3] = (Math.random() - 0.5) * 24.0;
        pos0[i3 + 1] = (Math.random() - 0.5) * 16.0;
        pos0[i3 + 2] = (Math.random() - 0.5) * 12.0 - 1.0;
      }

      // 1: Selected Work — open sweeping orbital rings framing the staggered cards
      if (i < count * 0.62) {
        const theta = Math.random() * Math.PI * 2;
        const ringBand = 4.6 + (i % 3) * 1.4 + (Math.random() - 0.5) * 0.65;
        pos1[i3] = Math.cos(theta) * ringBand;
        pos1[i3 + 1] = (Math.random() - 0.5) * 10.5;
        pos1[i3 + 2] = Math.sin(theta) * ringBand * 0.55 - 2.0;
      } else {
        pos1[i3] = (Math.random() - 0.5) * 26.0;
        pos1[i3 + 1] = (Math.random() - 0.5) * 18.0;
        pos1[i3 + 2] = (Math.random() - 0.5) * 14.0 - 3.0;
      }

      // 2: Tech Stack & Lab — graceful sweeping spiral galaxy
      const arm = i % 3;
      const t2 = Math.pow(Math.random(), 0.78) * 9.0;
      const swirl = t2 * 1.15 + (arm * Math.PI * 2) / 3;
      const scatter = (Math.random() - 0.5) * (0.3 + t2 * 0.16);
      pos2[i3] = Math.cos(swirl) * t2 + scatter;
      pos2[i3 + 1] = (Math.random() - 0.5) * (1.8 / (1.0 + t2 * 0.3));
      pos2[i3 + 2] = Math.sin(swirl) * t2 + scatter;

      // 3: Collaborate — signature glowing twisted figure-eight infinity ribbon
      const u = Math.random() * Math.PI * 2;
      const spread = (Math.random() - 0.5) * (i < count * 0.7 ? 0.55 : 4.2);
      const scale = 4.5;
      const denom = 1 + Math.sin(u) * Math.sin(u);
      const lx = (scale * Math.cos(u)) / denom;
      const ly = (scale * Math.sin(u) * Math.cos(u)) / denom;
      const twist = u * 2.0;
      if (i < count * 0.75) {
        pos3[i3] = lx + Math.cos(twist) * spread;
        pos3[i3 + 1] = ly + Math.sin(twist) * spread;
        pos3[i3 + 2] = Math.sin(u * 2.0) * 1.4 + (Math.random() - 0.5) * 0.35;
      } else {
        // Golden floor & space dust scattering
        pos3[i3] = (Math.random() - 0.5) * 19.0;
        pos3[i3 + 1] = -2.8 + (Math.random() - 0.5) * 8.5;
        pos3[i3 + 2] = (Math.random() - 0.5) * 10.0 - 1.5;
      }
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
        uAudio: { value: 0 },
        uShockCenter: { value: new THREE.Vector2() },
        uShockTime: { value: -1 },
        uDimFactor: { value: 1.0 },
        uColorA: { value: PALETTE_PRESETS[0].colorA.clone() },
        uColorB: { value: PALETTE_PRESETS[0].colorB.clone() },
        uColorC: { value: PALETTE_PRESETS[0].colorC.clone() },
      },
    });

    return { geometry, material };
  }

  private createGlassShards(count: number) {
    const geom = new THREE.PlaneGeometry(0.14, 2.8);
    const material = new THREE.ShaderMaterial({
      vertexShader: shardVertexShader,
      fragmentShader: shardFragmentShader,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uColorA: { value: PALETTE_PRESETS[0].colorA.clone() },
        uColorB: { value: PALETTE_PRESETS[0].colorB.clone() },
        uColorC: { value: PALETTE_PRESETS[0].colorC.clone() },
      },
    });

    const mesh = new THREE.InstancedMesh(geom, material, count);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (2.6 + Math.random() * 5.8);
      const y = (Math.random() - 0.5) * 11.0;
      const z = -1.5 - Math.random() * 5.0;
      dummy.position.set(x, y, z);
      dummy.rotation.set(
        (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 0.5,
        side * (0.35 + Math.random() * 0.55)
      );
      const s = 0.65 + Math.random() * 1.15;
      dummy.scale.set(s * (0.7 + Math.random() * 0.7), s, 1);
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
    this.mutateBoost = 0.9;
  }

  public triggerMutate() {
    this.mutateBoost = 1.15;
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
      this.shockTime += delta * 1.4;
      if (this.shockTime >= 1.35) this.shockTime = -1;
    }

    this.currentProgress = THREE.MathUtils.lerp(
      this.currentProgress,
      this.targetProgress,
      0.07
    );
    this.mouse.lerp(this.targetMouse, 0.07);
    this.mutateBoost = THREE.MathUtils.lerp(this.mutateBoost, 0, 0.045);

    this.particleMat.uniforms.uColorA.value.lerp(this.targetColorA, 0.05);
    this.particleMat.uniforms.uColorB.value.lerp(this.targetColorB, 0.05);
    this.particleMat.uniforms.uColorC.value.lerp(this.targetColorC, 0.05);
    this.particleMat.uniforms.uTurbulence.value = THREE.MathUtils.lerp(
      this.particleMat.uniforms.uTurbulence.value,
      this.targetTurbulence,
      0.05
    );

    // Subtle dim on Work section so frosted glass cards pop with zero visual clutter
    const workProximity = Math.exp(-Math.pow(this.currentProgress - 1.0, 2) * 1.9);
    const finaleProximity = Math.exp(-Math.pow(this.currentProgress - 3.0, 2) * 1.8);

    const audioEnergy = audioEngine.getEnergy();
    this.particleMat.uniforms.uTime.value = elapsed;
    this.particleMat.uniforms.uProgress.value = this.currentProgress;
    this.particleMat.uniforms.uMouse.value.copy(this.mouse);
    this.particleMat.uniforms.uMutate.value = this.mutateBoost;
    this.particleMat.uniforms.uAudio.value = audioEnergy;
    this.particleMat.uniforms.uShockTime.value = this.shockTime;
    this.particleMat.uniforms.uDimFactor.value = 1.0 - workProximity * 0.28 + audioEnergy * 0.14;

    // Glass shards drift vertically with scroll
    this.shardMat.uniforms.uTime.value = elapsed;
    this.shardMat.uniforms.uProgress.value = this.currentProgress;
    this.shardMat.uniforms.uColorA.value.copy(this.particleMat.uniforms.uColorA.value);
    this.shardMat.uniforms.uColorB.value.copy(this.particleMat.uniforms.uColorB.value);
    this.shardMat.uniforms.uColorC.value.copy(this.particleMat.uniforms.uColorC.value);

    // Twisted infinity ribbon sweeps into prominence on Hero & Finale
    this.ribbonMesh.rotation.z =
      Math.sin(elapsed * 0.22) * 0.14 + (1.0 - finaleProximity) * 0.48;
    this.ribbonMesh.rotation.y = elapsed * 0.1 + this.mouse.x * 0.28;
    this.ribbonMesh.rotation.x = this.mouse.y * 0.2 + this.currentProgress * 0.22;
    const ribbonScale = 0.85 + finaleProximity * 0.24 + this.mutateBoost * 0.1 + audioEnergy * 0.08;
    this.ribbonMesh.scale.setScalar(ribbonScale);
    this.ribbonMat.uniforms.uTime.value = elapsed;
    this.ribbonMat.uniforms.uMutate.value = this.mutateBoost + audioEnergy * 0.45;
    this.ribbonMat.uniforms.uOpacity.value = 0.34 + finaleProximity * 0.46 - workProximity * 0.16 + audioEnergy * 0.18;
    this.ribbonMat.uniforms.uColorA.value.copy(this.particleMat.uniforms.uColorA.value);
    this.ribbonMat.uniforms.uColorB.value.copy(this.particleMat.uniforms.uColorB.value);
    this.ribbonMat.uniforms.uColorC.value.copy(this.particleMat.uniforms.uColorC.value);

    // Subtle chromatic ring halo (restrained and tasteful)
    this.haloMat.uniforms.uTime.value = elapsed;
    this.haloMat.uniforms.uIntensity.value =
      0.32 + Math.exp(-Math.pow(this.currentProgress - 2.0, 2) * 1.8) * 0.36 - workProximity * 0.14;
    this.haloMat.uniforms.uMouse.value.copy(this.mouse);
    this.haloMat.uniforms.uColorA.value.copy(this.particleMat.uniforms.uColorA.value);
    this.haloMat.uniforms.uColorB.value.copy(this.particleMat.uniforms.uColorB.value);

    // Continuous vertical parallax camera motion as user scrolls top -> bottom
    this.camera.position.x = THREE.MathUtils.lerp(
      this.camera.position.x,
      this.mouse.x * 0.72,
      0.05
    );
    this.camera.position.y = THREE.MathUtils.lerp(
      this.camera.position.y,
      this.mouse.y * 0.45 + (1.0 - this.currentProgress) * 0.65,
      0.05
    );
    this.camera.lookAt(0, (1.0 - this.currentProgress) * 0.2, 0);

    const activeStage = Math.round(this.currentProgress);
    this.onScrollFrame?.(this.currentProgress, activeStage);

    this.composer.render();
  };
}
