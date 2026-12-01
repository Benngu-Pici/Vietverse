import React, { Component, Suspense, useEffect, useLayoutEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { Html, useGLTF } from '@react-three/drei';
import { PointLight } from 'three';
import { Explorer as PrototypeHero, LittleDragon as PrototypeDragon } from './Travelers';

import { defaultLook } from './appearance';

class ModelBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function ImportedActor({ name, rig, look = defaultLook, light = true }) {
  const invalidate = useThree(state => state.invalidate);
  const { scene } = useGLTF('/game/models/' + name + '.glb');
  const actor = useMemo(() => {
    const root = scene.clone(true);
    const joints = {}, owned = new Map();
    root.traverse(node => {
      if (node.userData.socket) joints[node.userData.socket] = node;
      if (!node.isMesh) return;
      node.castShadow = node.receiveShadow = true;
      const base = node.material;
      if (base.name === 'VV_silk' || base.name === 'VV_lamp') {
        if (!owned.has(base.name)) owned.set(base.name, base.clone());
        node.material = owned.get(base.name);
      }
    });
    if (joints.body) joints.tailSegs = Array.from({ length: 6 }, (_, i) => joints['tail' + i]);
    if (joints.lanternPivot) {
      joints.lanternMat = owned.get('VV_lamp');
      joints.lanternMat.emissive.set('#efa350');
      joints.lanternMat.emissiveIntensity = .17;
      if (light) {
        joints.lanternLight = new PointLight('#f6b365', 0, 9.5, 2);
        joints.lanternLight.position.set(0, -.18, .1);
        joints.lanternPivot.add(joints.lanternLight);
      }
    }
    return { root, joints, owned };
  }, [scene, light]);

  useLayoutEffect(() => {
    if (!rig) return;
    rig.current = actor.joints;
    return () => { if (rig.current === actor.joints) rig.current = {}; };
  }, [actor, rig]);
  useLayoutEffect(() => {
    const { joints, owned } = actor;
    if (!joints.hips) return;
    if (joints.braid) joints.braid.visible = false;
    joints.hat.visible = look.hat === 'non';
    joints.khan.visible = look.hat === 'khan';
    owned.get('VV_silk').color.set(look.coat || defaultLook.coat);
    invalidate();
  }, [actor, look, invalidate]);
  useEffect(() => () => { actor.owned.forEach(m => m.dispose()); }, [actor]);
  return <primitive object={actor.root} dispose={null} />;
}

export function Explorer({ rig, look, bubble, preview = false }) {
  const fallback = <PrototypeHero rig={rig}/>;
  return <><ModelBoundary fallback={fallback}><Suspense fallback={preview ? fallback : null}>
    <ImportedActor name={look?.form === 'nu' ? 'traveler-female' : 'traveler'} rig={rig} look={look} light={!preview}/>
  </Suspense></ModelBoundary>
    {bubble && <Html position={[0,2.38,0]} center distanceFactor={14} zIndexRange={[10,0]}><div className="harbor-bubble">{bubble}</div></Html>}
  </>;
}

export function LittleDragon({ rig, bubble, onBoop }) {
  const fallback = <PrototypeDragon rig={rig} bubble={bubble} onBoop={onBoop}/>;
  return <ModelBoundary fallback={fallback}><Suspense fallback={null}>
    <group onClick={event => { event.stopPropagation(); onBoop?.(); }}
      onPointerOver={event => { event.nativeEvent.target.style.cursor = 'pointer'; }}
      onPointerOut={event => { event.nativeEvent.target.style.cursor = ''; }}>
      <ImportedActor name="vietverse" rig={rig}/>
      {bubble && <Html position={[0,1.36,0]} center distanceFactor={14} zIndexRange={[10,0]}><div className="harbor-bubble harbor-bubble--dragon">{bubble}</div></Html>}
    </group>
  </Suspense></ModelBoundary>;
}
