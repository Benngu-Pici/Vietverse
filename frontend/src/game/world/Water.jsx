import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { MOORING_V2, SEA_FLOOR, WORLD_SIZE, terrainHeight } from './terrain';

const DEPTH_SAMPLES = 281;
const MAX_DEPTH = -SEA_FLOOR;
const TILE_SIZE = 44;
const TILES_PER_SIDE = 5;
const TILE_CENTERS = Array.from({ length: TILES_PER_SIDE ** 2 }, (_, i) => [
  (i % TILES_PER_SIDE - 2) * TILE_SIZE, 0, (Math.floor(i / TILES_PER_SIDE) - 2) * TILE_SIZE,
]);

function makeDepthTexture() {
  const pixels = new Uint8Array(DEPTH_SAMPLES * DEPTH_SAMPLES);
  const step = WORLD_SIZE / (DEPTH_SAMPLES - 1);
  for (let row = 0; row < DEPTH_SAMPLES; row++) {
    const z = row * step - WORLD_SIZE / 2;
    for (let column = 0; column < DEPTH_SAMPLES; column++) {
      const x = column * step - WORLD_SIZE / 2;
      const depth = T.MathUtils.clamp(-terrainHeight(x, z) / MAX_DEPTH, 0, 1);
      pixels[row * DEPTH_SAMPLES + column] = Math.round(depth * 255);
    }
  }
  const texture = new T.DataTexture(pixels, DEPTH_SAMPLES, DEPTH_SAMPLES, T.RedFormat);
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const vertexShader = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    float w1 = 0.032 * sin(world.x * 0.85 + uTime * 1.45) * cos(world.z * 0.65 - uTime * 0.95);
    float w2 = 0.018 * sin(world.x * 1.90 - world.z * 1.35 + uTime * 2.10);
    world.y += w1 + w2;
    vWorldPos = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uShallowColor;
  uniform vec3 uMidColor;
  uniform vec3 uDeepColor;
  uniform vec3 uFoamColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uNightFactor;
  uniform vec3 uLanternPos;
  uniform vec3 uLanternColor;
  uniform vec3 uBoatPos;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform vec4 uRipples[4]; // xyz = world pos, w = start time
  uniform sampler2D uDepth;
  uniform vec2 uMooring;

  varying vec3 vWorldPos;

  // Smooth value noise for organic stylized caustics and foam breakup
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float causticPattern(vec2 p, float t) {
    float n1 = noise(p * 0.75 + vec2(t * 0.28, t * 0.16));
    float n2 = noise(p * 1.15 - vec2(t * 0.22, -t * 0.31));
    float c = abs(n1 - n2);
    return 1.0 - smoothstep(0.0, 0.16, c);
  }

  void main() {
    float x = vWorldPos.x;
    float z = vWorldPos.z;

    // World XZ maps to the centers of the sampled terrain texels.
    vec2 islandUv = vWorldPos.xz / ${WORLD_SIZE.toFixed(1)} + 0.5;
    vec2 depthUv = (islandUv * ${(DEPTH_SAMPLES - 1).toFixed(1)} + 0.5) / ${DEPTH_SAMPLES.toFixed(1)};
    float depthT = texture2D(uDepth, depthUv).r;
    float depth = depthT * ${MAX_DEPTH.toFixed(2)};
    float n = noise(vWorldPos.xz * 0.65 + vec2(uTime * 0.18, -uTime * 0.12));

    // Stylized 3-stop turquoise/jade water color
    vec3 col = mix(uShallowColor, uMidColor, smoothstep(0.0, 0.45, depthT));
    col = mix(col, uDeepColor, smoothstep(0.35, 1.0, depthT));

    // Animated shallow-water caustics shimmer
    float caustics = causticPattern(vWorldPos.xz * 1.1, uTime);
    col += uFoamColor * caustics * mix(0.16, 0.05, depthT) * (1.0 - uNightFactor * 0.65);

    // Stylized horizontal water drift streaks (like cozy indie diorama water)
    float streak = smoothstep(0.76, 0.92, noise(vec2(x * 0.55 - uTime * 0.24, z * 2.2)));
    col = mix(col, uFoamColor, streak * 0.11 * (1.0 - uNightFactor * 0.5));

    // Animated shoreline lapping foam
    float waveLap = 0.035 * sin(uTime * 2.1 + x * 0.7 + z * 0.4 + n * 2.8);
    float shoreBand1 = 1.0 - smoothstep(0.025, 0.13, depth + waveLap);
    float shoreBand2 = 1.0 - smoothstep(0.018, 0.065, abs(depth - (0.22 + waveLap)));
    float foam = shoreBand1 * mix(0.36, 0.76, n) + shoreBand2 * 0.28 * smoothstep(0.3, 0.65, n);
    float postDistance = length(vWorldPos.xz - uMooring);
    foam = max(foam, (1.0 - smoothstep(0.026, 0.075, abs(postDistance - 0.22 - waveLap))) * 0.46);

    // Floating sampan boat wake / collar foam
    vec2 boatDelta = vWorldPos.xz - uBoatPos.xz;
    // Boat oriented slightly along x
    float boatD = length(vec2(boatDelta.x * 0.52, boatDelta.y * 1.15));
    float boatRing = 1.0 - smoothstep(0.0, 0.09, abs(boatD - (0.73 + 0.04 * sin(uTime * 2.0))));
    float boatCollar = (1.0 - smoothstep(0.54, 0.75, boatD)) * 0.55;
    foam = max(foam, boatRing * 0.55 + boatCollar);

    // Interactive expanding water ripples (splashes / footsteps near shore)
    for (int i = 0; i < 4; i++) {
      float age = uTime - uRipples[i].w;
      if (age > 0.0 && age < 2.2) {
        float dist = length(vWorldPos.xz - uRipples[i].xz);
        float radius = 0.15 + age * 1.15;
        float fade = (1.0 - age / 2.2);
        float ripple = (1.0 - smoothstep(0.0, 0.085, abs(dist - radius))) * fade * fade;
        foam = max(foam, ripple * 0.85);
      }
    }

    // Subtle analytical normal from waves + noise for crisp specular sun glints
    float nx = 0.045 * cos(x * 0.85 + uTime * 1.45) + 0.03 * cos(x * 1.9 - z * 1.35 + uTime * 2.1) + (n - 0.5) * 0.08;
    float nz = -0.035 * sin(z * 0.65 - uTime * 0.95) - 0.025 * cos(x * 1.9 - z * 1.35 + uTime * 2.1);
    vec3 N = normalize(vec3(-nx, 1.0, -nz));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);

    float spec = pow(max(dot(N, H), 0.0), 64.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

    // Sunlit sparkling highlights + soft sky reflection
    col += uSunColor * spec * mix(0.45, 0.15, uNightFactor);
    col = mix(col, uFogColor * 0.98, fresnel * 0.24);

    // Warm reflection from player/bridge lanterns at dusk & night
    if (uNightFactor > 0.02) {
      float dLantern = length(vWorldPos.xz - uLanternPos.xz);
      float glow = exp(-dLantern * 0.22) * uNightFactor;
      float shimmer = 0.72 + 0.28 * sin(x * 3.5 + uTime * 3.0) * cos(z * 3.0 - uTime * 2.2);
      col += uLanternColor * glow * 0.42 * shimmer;

      // Bridge center warm lantern reflection
      float dBridge = min(length(vWorldPos.xz - vec2(0.0, 18.9)), length(vWorldPos.xz - vec2(20.8, 2.0)));
      col += uLanternColor * exp(-dBridge * 0.32) * uNightFactor * 0.20 * shimmer;

      // Boat bow lantern reflection
      float dBoatGlow = length(vWorldPos.xz - (uBoatPos.xz + vec2(1.3, 0.0)));
      col += uLanternColor * exp(-dBoatGlow * 0.38) * uNightFactor * 0.34 * shimmer;
    }

    // Apply foam on top
    col = mix(col, uFoamColor, clamp(foam, 0.0, 0.92));

    // Distance fog matching Three.js scene fog
    float camDist = length(cameraPosition - vWorldPos);
    float fogFactor = smoothstep(uFogNear, uFogFar, camDist);
    col = mix(col, uFogColor, fogFactor);

    float alpha = mix(0.34, 0.83, depthT);
    gl_FragColor = vec4(col, mix(alpha, 0.96, clamp(foam, 0.0, 1.0)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export default React.memo(function Water({ moodRef, lanternPosRef, boatPosRef, ripplesRef }) {
  const depthTexture = useMemo(makeDepthTexture, []);
  const geometry = useMemo(() => {
    const tile = new T.PlaneGeometry(TILE_SIZE, TILE_SIZE, 36, 36).rotateX(-Math.PI / 2);
    tile.computeBoundingSphere();
    tile.boundingSphere.radius += 0.05;
    return tile;
  }, []);
  const material = useMemo(() => new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uDepth: { value: depthTexture },
      uMooring: { value: new T.Vector2(MOORING_V2.x, MOORING_V2.z) },
      uShallowColor: { value: new T.Color('#77c8ba') },
      uMidColor: { value: new T.Color('#3f9b93') },
      uDeepColor: { value: new T.Color('#276c70') },
      uFoamColor: { value: new T.Color('#f4f2e6') },
      uSunDir: { value: new T.Vector3(-13, 20, 12).normalize() },
      uSunColor: { value: new T.Color('#fff2d4') },
      uNightFactor: { value: 0 },
      uLanternPos: { value: new T.Vector3(0, 1, 2) },
      uLanternColor: { value: new T.Color('#f5b46e') },
      uBoatPos: { value: new T.Vector3(5.6, 0, -0.3) },
      uFogColor: { value: new T.Color('#d7dcc2') },
      uFogNear: { value: 34 },
      uFogFar: { value: 78 },
      uRipples: {
        value: [
          new T.Vector4(0, 0, 0, -10),
          new T.Vector4(0, 0, 0, -10),
          new T.Vector4(0, 0, 0, -10),
          new T.Vector4(0, 0, 0, -10),
        ],
      },
    },
  }), [depthTexture]);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
    depthTexture.dispose();
  }, [geometry, material, depthTexture]);

  useFrame(({ clock }) => {
    const u = material.uniforms;
    u.uTime.value = clock.elapsedTime;
    const m = moodRef.current;
    if (m) {
      u.uShallowColor.value.copy(m.waterShallow);
      u.uMidColor.value.copy(m.waterMid);
      u.uDeepColor.value.copy(m.waterDeep);
      u.uFoamColor.value.copy(m.waterFoam);
      u.uSunColor.value.copy(m.sunColor);
      u.uSunDir.value.copy(m.sunPos).normalize();
      u.uNightFactor.value = m.nightFactor;
      u.uFogColor.value.copy(m.fogColor);
    }
    if (lanternPosRef?.current) {
      u.uLanternPos.value.copy(lanternPosRef.current);
    }
    if (boatPosRef?.current) {
      u.uBoatPos.value.copy(boatPosRef.current);
    }
    if (ripplesRef?.current) {
      for (let i = 0; i < 4; i++) {
        u.uRipples.value[i].copy(ripplesRef.current[i]);
      }
    }
  });

  return (
    <group name="Mặt nước quần đảo">
      {TILE_CENTERS.map((position, index) => (
        <mesh key={index} position={position} geometry={geometry} material={material} />
      ))}
    </group>
  );
});
