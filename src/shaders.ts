export const particleVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform float uPixelRatio;
  uniform vec2 uMouse;
  uniform float uTurbulence;
  uniform float uMutate;
  uniform float uAudio;
  uniform vec2 uShockCenter;
  uniform float uShockTime;

  attribute vec3 aPos0;
  attribute vec3 aPos1;
  attribute vec3 aPos2;
  attribute vec3 aPos3;
  attribute float aRandom;
  attribute float aSize;

  varying float vRandom;
  varying float vDepth;
  varying float vEnergy;

  vec3 flowNoise(vec3 p, float t) {
    float s = sin(p.y * 0.55 + t * 0.65 + aRandom * 6.2831);
    float c = cos(p.x * 0.55 - t * 0.5 + aRandom * 3.1415);
    float z = sin(p.z * 0.5 + t * 0.72 + aRandom * 4.2);
    return vec3(s, c, z) * 0.24 * uTurbulence;
  }

  void main() {
    vRandom = aRandom;

    float p = clamp(uProgress, 0.0, 3.0);
    vec3 pos = aPos0;

    if (p < 1.0) {
      float t = smoothstep(0.0, 1.0, p);
      pos = mix(aPos0, aPos1, t);
    } else if (p < 2.0) {
      float t = smoothstep(0.0, 1.0, p - 1.0);
      pos = mix(aPos1, aPos2, t);
    } else {
      float t = smoothstep(0.0, 1.0, p - 2.0);
      pos = mix(aPos2, aPos3, t);
    }

    // Continuous vertical parallax glide (world drifts gently up as user scrolls down)
    float flowTime = uTime * (0.45 + aRandom * 0.35);
    pos += flowNoise(pos, flowTime);
    pos += normalize(pos + vec3(0.0001)) * sin(uTime * 2.1 + aRandom * 10.0) * uMutate * 0.45;

    // Gentle orbital spin + live audio breathing
    float audioPulse = 1.0 + uAudio * 0.08 * sin(uTime * 4.0 + aRandom * 6.28);
    pos *= audioPulse;
    float angle = uTime * 0.09 + p * 0.38;
    float cs = cos(angle);
    float sn = sin(angle);
    pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;

    // Delicate cursor magnetic drift
    vec2 mouseWorld = uMouse * vec2(7.5, 4.5);
    vec2 diff = pos.xy - mouseWorld;
    float dist = length(diff);
    float influence = smoothstep(2.9, 0.0, dist);
    pos.xy += normalize(diff + vec2(0.0001)) * influence * 0.75;
    pos.z += influence * 0.55;

    // Click-to-shockwave radial ripple
    float shockWave = 0.0;
    if (uShockTime >= 0.0 && uShockTime < 1.35) {
      vec2 shockOrigin = uShockCenter * vec2(7.5, 4.5);
      vec2 sDiff = pos.xy - shockOrigin;
      float sDist = length(sDiff);
      float sRadius = uShockTime * 12.0;
      float fade = 1.0 - (uShockTime / 1.35);
      shockWave = exp(-pow((sDist - sRadius) * 1.4, 2.0)) * fade;
      pos.xy += normalize(sDiff + vec2(0.0001)) * shockWave * 1.85;
      pos.z += shockWave * 1.5;
    }

    vEnergy = influence * 0.7 + uMutate * 0.45 + shockWave * 1.3 + uAudio * 0.65;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vDepth = -mvPosition.z;

    // Crisp fine stardust (not blobby dots)
    float twinkle = 0.72 + 0.28 * sin(uTime * (2.2 + aRandom * 3.0) + aRandom * 25.0);
    float baseSize = aSize * uPixelRatio * (19.0 / max(1.8, -mvPosition.z)) * twinkle;
    gl_PointSize = clamp(baseSize * (1.0 + influence * 0.45 + shockWave * 0.9 + uAudio * 0.38), 1.0, 15.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const particleFragmentShader = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uTime;
  uniform float uDimFactor;

  varying float vRandom;
  varying float vDepth;
  varying float vEnergy;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    // Ultra-sharp jewel core + delicate halo
    float core = smoothstep(0.18, 0.0, d);
    float halo = pow(smoothstep(0.5, 0.0, d), 3.0);

    float hueMix = fract(vRandom + uTime * 0.04 + vEnergy * 0.2);
    vec3 col = mix(uColorA, uColorB, smoothstep(0.0, 0.52, hueMix));
    col = mix(col, uColorC, smoothstep(0.52, 1.0, hueMix));

    vec3 finalColor = mix(col, vec3(1.0, 0.98, 0.95), core * 0.72);
    float alpha = (halo * 0.58 + core * 0.85) * smoothstep(32.0, 3.5, vDepth) * uDimFactor;

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

export const shardVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vSeed;

  void main() {
    vUv = uv;
    vec4 worldOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vSeed = fract(sin(dot(worldOrigin.xyz, vec3(12.9898, 78.233, 37.719))) * 43758.5453);

    vec3 pos = position;
    // Vertical scroll glide + gentle float
    float driftY = sin(uTime * (0.4 + vSeed * 0.35) + vSeed * 6.2831) * 0.25;
    vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(pos + vec3(0.0, driftY, 0.0), 1.0);
    mvPos.y += (uProgress - 1.0) * (1.2 + vSeed * 2.2);

    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const shardFragmentShader = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vSeed;

  void main() {
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - abs(dot(viewDir, normalize(vNormal))), 1.8);

    // Prismatic streak gradient down each thin glass shard
    float streak = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
    float edgeGlow = pow(1.0 - abs(vUv.x - 0.5) * 2.0, 3.0);

    vec3 irid = mix(uColorC, uColorA, smoothstep(0.0, 0.5, vUv.y + sin(uTime * 0.5 + vSeed * 6.0) * 0.15));
    irid = mix(irid, uColorB, fresnel);

    vec3 col = mix(irid * 0.55, vec3(1.0, 0.98, 0.92), edgeGlow * 0.58);
    float alpha = (0.08 + edgeGlow * 0.48 + fresnel * 0.25) * streak;

    gl_FragColor = vec4(col, alpha * 0.72);
  }
`;

export const ribbonVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uMutate;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    vUv = uv;
    vec3 displaced = position + normal * (sin(position.x * 2.4 + uTime * 1.1) * 0.04 + uMutate * 0.12);
    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const ribbonFragmentShader = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uTime;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(viewDir, normalize(vNormal)), 0.0), 2.8);

    float wave = 0.5 + 0.5 * sin(vUv.x * 12.566 - uTime * 0.9 + vNormal.y * 2.5);
    vec3 irid = mix(uColorA, uColorB, wave);
    irid = mix(irid, uColorC, fresnel * 0.85);

    vec3 col = irid * (0.25 + fresnel * 1.35);
    float alpha = clamp((0.04 + fresnel * 0.72) * uOpacity, 0.0, 0.82);
    gl_FragColor = vec4(col, alpha);
  }
`;

export const haloVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const haloFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec2 uMouse;

  varying vec2 vUv;

  void main() {
    vec2 uv = (vUv - 0.5) * 2.0;
    uv -= uMouse * 0.06;

    float r = length(uv);
    float ring = exp(-pow((r - 0.32) * 14.0, 2.0));
    float ringR = exp(-pow((r - 0.33) * 14.0, 2.0));
    float ringB = exp(-pow((r - 0.31) * 14.0, 2.0));
    float softCore = exp(-r * 6.5) * 0.28;
    float streakH = exp(-abs(uv.y) * 34.0) * exp(-abs(uv.x) * 2.6) * 0.38;

    vec3 col = vec3(0.0);
    col.r += ringR * 0.65;
    col.g += ring * 0.55;
    col.b += ringB * 0.85;
    col += mix(uColorA, uColorB, 0.5 + 0.5 * sin(uTime * 0.6 + uv.x * 2.0)) * (softCore + streakH);

    float alpha = clamp((ring * 0.7 + softCore + streakH) * uIntensity, 0.0, 0.65);
    gl_FragColor = vec4(col * uIntensity, alpha);
  }
`;
