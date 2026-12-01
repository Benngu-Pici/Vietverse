import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { colorPart, DRUM_PLAZA, finishParts } from './Archipelago';
import {
  FIREFLY_PATH, LIGHTHOUSE, LIGHTHOUSE_ITEMS, STONE_LANTERNS, STONE_REWARD, stairHeightAt,
} from './puzzleActivity';
import { surface } from './terrain';

const STONE = '#786d61';
const DARK_STONE = '#544a41';
const PAPER = '#e9dbc0';
const BRONZE = '#9c7a3c';
const LACQUER = '#8e191b';

function box(parts, color, x, y, z, w, h, d) {
  colorPart(parts, new T.BoxGeometry(w, h, d).translate(x, y, z), color);
}

const DIGITS = {
  '0': [0, 1, 2, 4, 5, 6],
  '1': [2, 6],
  '2': [0, 2, 3, 4, 5],
  '4': [1, 2, 3, 6],
  '5': [0, 1, 3, 4, 6],
};
const STROKES = [
  [0, 0.092, 0.052, 0.014], [-0.03, 0.047, 0.014, 0.064], [0.03, 0.047, 0.014, 0.064],
  [0, 0, 0.052, 0.014], [0, -0.092, 0.052, 0.014], [-0.03, -0.047, 0.014, 0.064], [0.03, -0.047, 0.014, 0.064],
];

function makeStoneLanterns() {
  const parts = [];
  for (const { x, y, z, id } of STONE_LANTERNS) {
    box(parts, DARK_STONE, x, y + 0.07, z, 0.78, 0.17, 0.76);
    box(parts, STONE, x, y + 0.42, z, 0.49, 0.63, 0.47);
    box(parts, DARK_STONE, x, y + 0.78, z, 0.60, 0.10, 0.60);
    for (const side of [-1, 1]) {
      for (const depth of [-1, 1]) box(parts, STONE, x + side * 0.23, y + 0.98, z + depth * 0.23, 0.08, 0.34, 0.08);
    }
    colorPart(parts, new T.CylinderGeometry(0.16, 0.49, 0.27, 4).rotateY(Math.PI / 4).translate(x, y + 1.23, z), DARK_STONE);
    box(parts, DARK_STONE, x, y + 0.45, z + 0.242, 0.43, 0.30, 0.045);
    for (const [index, digit] of Array.from(id).entries()) {
      for (const segment of DIGITS[digit]) {
        const [dx, dy, w, h] = STROKES[segment];
        box(parts, PAPER, x + (index - 1.5) * 0.092 + dx, y + 0.45 + dy, z + 0.268, w, h, 0.009);
      }
    }
  }
  return finishParts(parts);
}

function makeStoneChest(opened) {
  const { x, y, z } = STONE_REWARD;
  const parts = [];
  box(parts, DARK_STONE, x, y + 0.08, z, 1.39, 0.16, 1.08);
  box(parts, LACQUER, x, y + 0.28, z, 1.04, 0.30, 0.68);
  const lid = new T.BoxGeometry(1.09, 0.16, 0.70).translate(0, 0.04, 0.34)
    .rotateX(opened ? -1.8 : 0).translate(x, y + 0.42, z - 0.34);
  colorPart(parts, lid, '#681012');
  box(parts, BRONZE, x, y + 0.36, z + 0.35, 0.18, 0.17, 0.07);
  box(parts, BRONZE, x, y + 0.13, z, 1.11, 0.055, 0.72);
  return finishParts(parts);
}

function makeLighthouseStairs() {
  const { x, stairsFootZ, stairsTopZ, railEndZ, halfWidth, topY } = LIGHTHOUSE;
  const parts = [];
  const stepCount = 34;
  const stepDepth = (stairsFootZ - stairsTopZ) / stepCount;
  for (let index = 0; index < stepCount; index++) {
    const z = stairsFootZ - stepDepth * (index + 0.5);
    const y = stairHeightAt(z);
    box(parts, index % 3 === 0 ? '#989080' : STONE, x, y - 0.21, z, halfWidth * 2, 0.42, stepDepth + 0.012);
  }
  box(parts, STONE, x, topY - 0.15, (railEndZ + stairsTopZ) / 2, halfWidth * 2, 0.30, stairsTopZ - railEndZ);
  const span = new T.Vector3();
  const vertical = new T.Vector3(0, 1, 0);
  for (const side of [-1, 1]) {
    const edge = x + side * (halfWidth - 0.07);
    let previous = null;
    for (let index = 0; index <= 8; index++) {
      const z = stairsFootZ - (stairsFootZ - railEndZ) * index / 8;
      const y = Math.max(stairHeightAt(z), surface(edge, z));
      box(parts, DARK_STONE, edge, y + 0.37, z, 0.12, 0.81, 0.14);
      if (index > 0 && index % 2 === 0) {
        const height = Math.max(0.18, y - surface(edge, z));
        box(parts, STONE, edge, y - height * 0.5 - 0.11, z, 0.22, height + 0.24, 0.23);
      }
      const point = new T.Vector3(edge, y + 0.78, z);
      if (previous) {
        span.subVectors(point, previous);
        const orientation = new T.Quaternion().setFromUnitVectors(vertical, span.clone().normalize());
        const midpoint = previous.clone().lerp(point, 0.5);
        colorPart(parts, new T.BoxGeometry(0.10, span.length() + 0.05, 0.10)
          .applyQuaternion(orientation).translate(midpoint.x, midpoint.y, midpoint.z), DARK_STONE);
      }
      previous = point;
    }
  }
  return finishParts(parts);
}

const beamVertex = `
  varying vec2 beamUV;
  varying vec3 viewNormal;
  varying vec3 viewVector;
  void main() {
    beamUV = uv;
    viewNormal = normalMatrix * normal;
    vec4 projected = modelViewMatrix * vec4(position, 1.0);
    viewVector = -projected.xyz;
    gl_Position = projectionMatrix * projected;
  }
`;
const beamFragment = `
  varying vec2 beamUV;
  varying vec3 viewNormal;
  varying vec3 viewVector;
  uniform float strength;
  void main() {
    float interior = abs(dot(normalize(viewNormal), normalize(viewVector)));
    float opacity = (1.0 - smoothstep(0.36, 1.0, beamUV.y)) * (1.0 - 0.38 * beamUV.y);
    gl_FragColor = vec4(vec3(1.0, 0.82, 0.57), strength * opacity * smoothstep(0.0, 0.63, interior));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export default React.memo(function Puzzles({ progress, activityRef, night, stairsRef }) {
  const drumPulse = useRef();
  const lights = useRef();
  const beam = useRef();
  const dummy = useMemo(() => new T.Object3D(), []);
  const flameColor = useMemo(() => new T.Color('#edc988'), []);
  const flyColor = useMemo(() => new T.Color('#bace87'), []);
  const beamUniforms = useMemo(() => ({ strength: { value: 0.30 } }), []);
  const landmarks = useMemo(() => ({
    lanterns: makeStoneLanterns(),
    stairs: makeLighthouseStairs(),
    closedChest: makeStoneChest(false),
    openedChest: makeStoneChest(true),
  }), []);
  useEffect(() => () => Object.values(landmarks).forEach((geometry) => geometry.dispose()), [landmarks]);

  useFrame(({ clock }) => {
    if (!drumPulse.current || !lights.current) return;
    const time = clock.elapsedTime;
    const activity = activityRef.current;
    const pulseAge = time - activity.drumFlash;
    drumPulse.current.visible = pulseAge < 0.41;
    if (pulseAge < 0.41) {
      drumPulse.current.scale.setScalar(1 + pulseAge * 3.5);
      drumPulse.current.material.opacity = 0.72 * (1 - pulseAge / 0.41);
    }

    let lightCount = 0;
    const writeLight = (x, y, z, size, color) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(size, size * 1.3, size);
      dummy.updateMatrix();
      lights.current.setMatrixAt(lightCount, dummy.matrix);
      lights.current.setColorAt(lightCount++, color);
    };
    const litCount = progress.puzzleSteps.stoneGate ? STONE_LANTERNS.length : activity.stoneCount;
    for (let index = 0; index < litCount; index++) {
      const { x, y, z } = STONE_LANTERNS[index];
      writeLight(x, y + 0.98, z, 0.16 + 0.025 * Math.sin(time * 9 + index), flameColor);
    }
    if (night && !progress.puzzleSteps.fireflies) {
      const center = activity.fireflies || FIREFLY_PATH[0];
      for (let index = 0; index < 10; index++) {
        const phase = time * 2.8 + index * 2.4;
        const radius = 0.30 + 0.055 * index;
        writeLight(center.x + Math.cos(phase) * radius, center.y + 0.86 + 0.32 * Math.sin(phase * 1.21),
          center.z + Math.sin(phase) * radius, 0.039 + 0.028 * (1 + Math.sin(phase * 1.6)), flyColor);
      }
    }
    lights.current.count = lightCount;
    if (lightCount) {
      lights.current.instanceMatrix.needsUpdate = true;
      lights.current.instanceColor.needsUpdate = true;
    }

    if (beam.current) {
      beam.current.rotation.y = time * 0.49;
      beamUniforms.strength.value = night ? 0.51 : 0.32;
    }
  });

  const { puzzleSteps, lighthouseLit } = progress;
  const { x, z } = DRUM_PLAZA;
  const beamLength = 39;
  return (
    <>
      <mesh geometry={landmarks.lanterns}>
        <meshStandardMaterial vertexColors roughness={0.92} />
      </mesh>
      <mesh ref={stairsRef} geometry={landmarks.stairs}>
        <meshStandardMaterial vertexColors roughness={0.96} />
      </mesh>
      {puzzleSteps.stoneGate && (
        <mesh geometry={puzzleSteps.stoneReward ? landmarks.openedChest : landmarks.closedChest}>
          <meshStandardMaterial vertexColors roughness={0.84} />
        </mesh>
      )}
      <mesh ref={drumPulse} position={[x, surface(x, z) + 0.39, z]} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[1.94, 2.03, 48]} />
        <meshBasicMaterial color="#d9b576" transparent depthWrite={false} side={T.DoubleSide} forceSinglePass />
      </mesh>
      {LIGHTHOUSE_ITEMS.filter(({ id }) => !puzzleSteps[id]).map(({ id, x, y, z }) => (
        <mesh key={id} position={[x, y + 0.20, z]} rotation-z={id === 'lens' ? Math.PI / 2 : 0.13}>
          {id === 'lens' ? <cylinderGeometry args={[0.24, 0.24, 0.14, 12]} /> : <sphereGeometry args={[0.24, 10, 8]} />}
          <meshStandardMaterial color={id === 'lens' ? '#87c2b4' : '#b68b56'}
            emissive={id === 'lens' ? '#448e83' : '#6d4b22'} emissiveIntensity={0.48} metalness={0.16} roughness={0.36} />
        </mesh>
      ))}
      <instancedMesh ref={lights} args={[null, null, 13]} count={0} frustumCulled={false}>
        <icosahedronGeometry args={[1, 0]} />
        <meshBasicMaterial />
      </instancedMesh>
      {lighthouseLit && (
        <group ref={beam} position={[LIGHTHOUSE.x, LIGHTHOUSE.lampY, LIGHTHOUSE.z]}>
          <mesh>
            <cylinderGeometry args={[0.938, 0.962, 0.70, 8]} />
            <meshBasicMaterial color="#f0d5a1" />
          </mesh>
          <mesh position-x={0.92 + beamLength / 2} rotation-z={-Math.PI / 2}>
            <cylinderGeometry args={[4.5, 0.28, beamLength, 22, 1, true]} />
            <shaderMaterial vertexShader={beamVertex} fragmentShader={beamFragment} uniforms={beamUniforms}
              transparent depthWrite={false} side={T.DoubleSide} forceSinglePass />
          </mesh>
        </group>
      )}
    </>
  );
});
