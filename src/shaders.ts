export const particleVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform float uPixelRatio;
  uniform vec2 uMouse;
  uniform float uTurbulence;
  uniform float uMutate;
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
  varying float vSpeed;

  vec3 curlOffset(vec3 p, float t) {
    float s = sin(p.y * 0.7 + t * 0.8 + aRandom * 6.2831);
    float c = cos(p.x * 0.7 - t * 0.6 + aRandom * 3.1415);
    float z = sin(p.z * 0.7 + t * 0.9);
    return vec3(s * 0.35, c * 0.35, z * 0.35) * uTurbulence;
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

    float flowTime = uTime * (0.55 + aRandom * 0.35);
    pos += curlOffset(pos, flowTime);
    pos += normalize(pos + vec3(0.0001)) * sin(uTime * 2.2 + aRandom * 12.0) * uMutate * 0.5;

    float angle = uTime * 0.12 + p * 0.42;
    float cs = cos(angle);
    float sn = sin(angle);
    pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;

    vec2 mouseWorld = uMouse * vec2(7.5, 4.5);
    vec2 diff = pos.xy - mouseWorld;
    float dist = length(diff);
    float influence = smoothstep(3.4, 0.0, dist);
    pos.xy += normalize(diff + vec2(0.0001)) * influence * 1.25;
    pos.z += influence * 0.95;

    // Click-to-shockwave radial ripple
    float shockWave = 0.0;
    if (uShockTime >= 0.0 && uShockTime < 1.35) {
      vec2 shockOrigin = uShockCenter * vec2(7.5, 4.5);
      vec2 sDiff = pos.xy - shockOrigin;
      float sDist = length(sDiff);
      float sRadius = uShockTime * 11.5;
      float fade = 1.0 - (uShockTime / 1.35);
      shockWave = exp(-pow((sDist - sRadius) * 1.35, 2.0)) * fade;
      pos.xy += normalize(sDiff + vec2(0.0001)) * shockWave * 2.1;
      pos.z += shockWave * 1.85;
    }

    vSpeed = influence + uMutate * 0.5 + shockWave * 1.4;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vDepth = -mvPosition.z;

    float baseSize = aSize * uPixelRatio * (28.0 / max(1.5, -mvPosition.z));
    gl_PointSize = clamp(baseSize * (1.0 + influence * 0.7 + shockWave * 1.1), 1.5, 26.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const particleFragmentShader = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uTime;

  varying float vRandom;
  varying float vDepth;
  varying float vSpeed;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    float core = smoothstep(0.22, 0.0, d);
    float halo = pow(smoothstep(0.5, 0.0, d), 2.2);

    float hueMix = fract(vRandom + uTime * 0.06 + vSpeed * 0.25);
    vec3 col = mix(uColorA, uColorB, smoothstep(0.0, 0.5, hueMix));
    col = mix(col, uColorC, smoothstep(0.5, 1.0, hueMix));

    vec3 finalColor = mix(col, vec3(1.0), core * 0.75);
    float alpha = (halo * 0.78 + core * 0.62) * smoothstep(28.0, 4.0, vDepth);

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

export const crystalVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uMutate;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 displaced = position + normal * (sin(position.x * 3.0 + uTime * 1.6) * 0.06 + uMutate * 0.14);
    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const crystalFragmentShader = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uTime;
  uniform float uOpacity;

  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;

  void main() {
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(viewDir, normalize(vNormal)), 0.0), 2.6);

    float wave = 0.5 + 0.5 * sin(vNormal.x * 4.0 + vNormal.y * 3.0 + uTime * 1.2);
    vec3 irid = mix(uColorA, uColorB, wave);
    irid = mix(irid, uColorC, fresnel);

    vec3 col = irid * (0.35 + fresnel * 1.45);
    float alpha = clamp((0.08 + fresnel * 0.78) * uOpacity, 0.0, 0.9);
    gl_FragColor = vec4(col, alpha);
  }
`;

export const flareVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const flareFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec2 uMouse;

  varying vec2 vUv;

  void main() {
    vec2 uv = (vUv - 0.5) * 2.0;
    uv -= uMouse * 0.12;

    float r = length(uv);
    float angle = atan(uv.y, uv.x);

    float ring = exp(-pow((r - 0.34) * 9.0, 2.0));
    float ringR = exp(-pow((r - 0.355) * 9.0, 2.0));
    float ringB = exp(-pow((r - 0.325) * 9.0, 2.0));

    float streakH = exp(-abs(uv.y) * 22.0) * exp(-abs(uv.x) * 1.8);
    float rays = pow(max(0.0, sin(angle * 6.0 + uTime * 0.7)), 6.0) * exp(-r * 2.6);
    float core = exp(-r * 5.5);

    vec3 col = vec3(0.0);
    col.r += ringR * 0.85;
    col.g += ring * 0.75;
    col.b += ringB * 1.0;

    col += mix(uColorA, uColorB, 0.5 + 0.5 * sin(uTime + angle)) * (rays * 0.65 + streakH * 0.9);
    col += vec3(0.92, 0.98, 1.0) * core * 0.85;

    float alpha = clamp((ring + streakH + rays + core) * uIntensity, 0.0, 1.0);
    gl_FragColor = vec4(col * uIntensity, alpha * 0.85);
  }
`;

export const mosaicVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uLabVisibility;
  uniform float uMutate;

  varying vec2 vUv;
  varying float vSeed;

  void main() {
    vUv = uv;
    vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vSeed = fract(sin(dot(worldBase.xyz, vec3(12.9898, 78.233, 37.719))) * 43758.5453);

    vec3 transformed = position;
    float pulse = sin(uTime * 1.8 + vSeed * 12.0) * (0.08 + uMutate * 0.25);
    transformed *= (0.4 + 0.6 * uLabVisibility);

    vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(transformed + vec3(0.0, 0.0, pulse), 1.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const mosaicFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uLabVisibility;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  varying vec2 vUv;
  varying float vSeed;

  void main() {
    if (uLabVisibility < 0.02) discard;

    vec2 edge = smoothstep(0.0, 0.08, vUv) * smoothstep(1.0, 0.92, vUv);
    float border = 1.0 - (edge.x * edge.y);

    float shimmer = 0.5 + 0.5 * sin(uTime * 1.5 + vSeed * 18.0 + vUv.x * 3.0);
    vec3 baseCol = mix(uColorA, uColorB, shimmer);
    vec3 col = mix(baseCol * 0.25, baseCol * 1.35, border);

    float alpha = (0.14 + border * 0.55) * uLabVisibility;
    gl_FragColor = vec4(col, alpha);
  }
`;
