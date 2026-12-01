import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { bridgePosts, MOORING, riverRocks } from './ground';

const contacts = [
  ...bridgePosts.map(([x, z]) => new T.Vector3(x, z, 0.093)),
  new T.Vector3(MOORING.x, MOORING.z, 0.09),
  ...riverRocks.map(({ x, z, r }) => new T.Vector3(x, z, r)),
];

const vertexShader = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec2 vBanks;
  varying float vWave;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    float w1 = 0.032 * sin(world.x * 0.85 + uTime * 1.45) * cos(world.z * 0.65 - uTime * 0.95);
    float w2 = 0.018 * sin(world.x * 1.90 - world.z * 1.35 + uTime * 2.10);
    world.y += w1 + w2;
    vWave = w1 + w2;
    vWorldPos = world.xyz;
    // One column per metre, aligned with the sand mesh's shoreline vertices.
    float centre = 0.9 * sin(world.x * 0.17);
    vBanks = vec2(centre - 3.5 - 0.48 * sin(world.x * 0.34 - 1.0),
                  centre + 3.5 + 0.48 * sin(world.x * 0.34 + 1.0));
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
  uniform vec3 uContacts[${contacts.length}]; // x, z, waterline radius

  varying vec3 vWorldPos;
  varying float vWave;
  varying vec2 vBanks;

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

    float northEdge = vBanks.x;
    float southEdge = vBanks.y;

    // Distance from the nearest river bank inside the water channel
    float dNorth = z - northEdge;
    float dSouth = southEdge - z;
    float shoreDist = min(dNorth, dSouth);

    // Depth factor (0 right at shoreline -> 1 in center of river)
    float depthT = clamp(shoreDist / 3.4, 0.0, 1.0);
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
    float waveLap = 0.12 * sin(uTime * 2.1 + x * 0.7 + n * 2.8);
    float shoreBand1 = 1.0 - smoothstep(0.05, 0.42, shoreDist + waveLap);
    float shoreBand2 = (1.0 - smoothstep(0.0, 0.14, abs(shoreDist - (0.68 + 0.18 * sin(uTime * 1.6 - x * 0.55))))) *
      smoothstep(0.35, 0.72, n);
    float foam = clamp(shoreBand1 * 0.88 + shoreBand2 * 0.45, 0.0, 1.0);

    for (int i = 0; i < ${contacts.length}; i++) {
      vec3 contact = uContacts[i];
      vec2 delta = vWorldPos.xz - contact.xy;
      if (abs(delta.x) > contact.z + 0.35) continue;
      float d = length(delta) - contact.z;
      float ring = 1.0 - smoothstep(0.02, 0.085, abs(d - 0.14 - 0.045 * sin(uTime * 2.4 + contact.y)));
      foam = max(foam, (1.0 - smoothstep(0.03, 0.17, d)) * 0.78 + ring * 0.42);
    }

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
      float dBridge = length(vWorldPos.xz - vec2(0.0, 0.0));
      col += uLanternColor * exp(-dBridge * 0.25) * uNightFactor * 0.26 * shimmer;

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

export default function Water({ moodRef, lanternPosRef, boatPosRef, ripplesRef }) {
  const matRef = useRef();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uContacts: { value: contacts },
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
    }),
    []
  );

  useFrame(({ clock }) => {
    const mat = matRef.current;
    if (!mat) return;
    const u = mat.uniforms;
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
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]} receiveShadow>
      <planeGeometry args={[170, 13, 170, 16]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
