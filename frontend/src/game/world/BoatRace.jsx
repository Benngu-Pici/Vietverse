import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { BOOST_FROM, BOOST_HALF_WIDTH, BOOST_TO, RACE_GATES, RACE_HALF_WIDTH } from '../content/boatRace';
import { colorPart, finishParts } from './Archipelago';

function makeGate() {
  const pieces = [];
  for (const side of [-1, 1]) {
    const x = side * RACE_HALF_WIDTH;
    colorPart(pieces, new T.CylinderGeometry(0.28, 0.32, 0.28, 10).translate(x, 0.13, 0), '#704b30');
    colorPart(pieces, new T.CylinderGeometry(0.065, 0.09, 2.55, 8).translate(x, 1.45, 0), '#8e191b');
    colorPart(pieces, new T.SphereGeometry(0.23, 12, 8).scale(1, 1.25, 1).translate(x - side * 0.38, 2.12, 0), '#c86548');
    colorPart(pieces, new T.BoxGeometry(0.25, 0.38, 0.17).translate(x - side * 0.38, 2.47, 0), '#9c7a3c');
  }
  colorPart(pieces, new T.BoxGeometry(RACE_HALF_WIDTH * 2 + 0.5, 0.22, 0.20).translate(0, 2.72, 0), '#9c7a3c');
  colorPart(pieces, new T.BoxGeometry(1.5, 0.35, 0.11).translate(0, 2.49, 0), '#8e191b');
  colorPart(pieces, new T.BoxGeometry(0.2, 0.2, 0.13).rotateZ(Math.PI / 4).translate(0, 2.49, 0), '#f5efe4');
  return finishParts(pieces);
}

function makeBoostTracks() {
  const pieces = [];
  for (const gate of RACE_GATES.slice(0, -1)) {
    for (const offset of [0, 0.8, 1.6]) {
      for (const side of [-1, 1]) {
        const stripe = new T.PlaneGeometry(BOOST_HALF_WIDTH * 1.05, 0.13)
          .rotateX(-Math.PI / 2).rotateY(side * -0.47)
          .translate(side * BOOST_HALF_WIDTH * 0.44, 0.075, BOOST_FROM + offset + 0.32)
          .rotateY(gate.boostYaw).translate(gate.x, 0, gate.z);
        colorPart(pieces, stripe, offset < BOOST_TO / 2 ? '#e9f2ee' : '#c8ad78');
      }
    }
  }
  return finishParts(pieces);
}

const ACTIVE = new T.Color('#ffffff');
const INACTIVE = new T.Color('#a3a398');

export default function BoatRace({ raceRef }) {
  const gatesRef = useRef(null);
  const previousGate = useRef(0);
  const gateGeometry = useMemo(makeGate, []);
  const boostGeometry = useMemo(makeBoostTracks, []);
  useEffect(() => () => { gateGeometry.dispose(); boostGeometry.dispose(); }, [gateGeometry, boostGeometry]);

  useLayoutEffect(() => {
    const gates = gatesRef.current;
    const pose = new T.Object3D();
    RACE_GATES.forEach(({ x, z, yaw }, index) => {
      pose.position.set(x, 0, z);
      pose.rotation.y = yaw;
      pose.scale.y = index === 0 ? 1.16 : 1;
      pose.updateMatrix();
      gates.setMatrixAt(index, pose.matrix);
      gates.setColorAt(index, index === 0 ? ACTIVE : INACTIVE);
    });
    gates.instanceMatrix.needsUpdate = true;
    gates.instanceColor.needsUpdate = true;
    gates.computeBoundingSphere();
  }, []);

  useFrame(() => {
    const index = raceRef.current?.nextGate ?? 0;
    const gates = gatesRef.current;
    if (!gates || index === previousGate.current || index < 0 || index >= RACE_GATES.length) return;
    gates.setColorAt(previousGate.current, INACTIVE);
    gates.setColorAt(index, ACTIVE);
    gates.instanceColor.needsUpdate = true;
    previousGate.current = index;
  });

  return (
    <group name="Đường Đua Thuyền Hoa Đăng">
      <instancedMesh ref={gatesRef} args={[gateGeometry, undefined, RACE_GATES.length]}>
        <meshStandardMaterial vertexColors roughness={0.77} emissive="#9c7a3c" emissiveIntensity={0.12} />
      </instancedMesh>
      <mesh geometry={boostGeometry}>
        <meshBasicMaterial vertexColors transparent opacity={0.6} depthWrite={false} />
      </mesh>
    </group>
  );
}
