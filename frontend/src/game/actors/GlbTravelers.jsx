import React, { Component, Suspense, useEffect, useLayoutEffect, useMemo } from 'react';
import { createPortal, useThree } from '@react-three/fiber';
import { Html, useGLTF } from '@react-three/drei';
import { PointLight } from 'three';
import { Explorer as PrototypeHero, LittleDragon as PrototypeDragon } from './Travelers';
import { DragonNeckwear, DragonScarfTail, ShopHat, ShopLantern } from './ShopAccessories';
import { SHOP_ITEM_BY_ID } from '../content/shopItems';

import { defaultLook } from './appearance';

export class ModelBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function ImportedActor({ name, rig, look = defaultLook, equipment, light = true }) {
  const invalidate = useThree(state => state.invalidate);
  const { scene } = useGLTF(`/game/models/${name}.glb${name === 'vietverse' ? '' : '?v=ao-dai'}`);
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
    const originalLantern = joints.lanternPivot?.children.filter((node) => node.isMesh) ?? [];
    const originalScarfTail = joints.scarfEnd?.children.filter((node) => node.isMesh) ?? [];
    return { root, joints, owned, originalLantern, originalScarfTail };
  }, [scene, light]);

  useLayoutEffect(() => {
    if (!rig) return;
    rig.current = actor.joints;
    return () => { if (rig.current === actor.joints) rig.current = {}; };
  }, [actor, rig]);
  useLayoutEffect(() => {
    const { joints, owned, originalLantern, originalScarfTail } = actor;
    if (joints.hips) {
      if (joints.braid) joints.braid.visible = false;
      joints.hat.visible = !equipment?.hat && look.hat === 'non';
      joints.khan.visible = !equipment?.hat && look.hat === 'khan';
      const coat = SHOP_ITEM_BY_ID[equipment?.coat]?.color;
      owned.get('VV_silk').color.set(coat || look.coat || defaultLook.coat);
    }
    for (const node of originalLantern) node.visible = !equipment?.lantern;
    for (const node of originalScarfTail) node.visible = !equipment?.dragonScarf;
    invalidate();
  }, [actor, look, equipment, invalidate]);
  useEffect(() => () => { actor.owned.forEach(m => m.dispose()); }, [actor]);
  const { joints } = actor;
  return (
    <>
      <primitive object={actor.root} dispose={null} />
      {joints.hips && equipment?.hat && createPortal(<ShopHat />, joints.head)}
      {joints.lanternPivot && equipment?.lantern && createPortal(
        <ShopLantern id={equipment.lantern} matRef={(material) => { joints.shopLanternMat = material; }} />,
        joints.lanternPivot,
      )}
      {joints.body && equipment?.dragonHat && createPortal(<ShopHat mini />, joints.head)}
      {joints.body && (equipment?.dragonScarf || equipment?.dragonNecklace) && createPortal(
        <DragonNeckwear scarf={equipment.dragonScarf} necklace={equipment.dragonNecklace} />, joints.body,
      )}
      {joints.scarfEnd && equipment?.dragonScarf && createPortal(<DragonScarfTail />, joints.scarfEnd)}
    </>
  );
}

export function Explorer({ rig, look, equipment, bubble, preview = false }) {
  const fallback = <PrototypeHero rig={rig} look={look} equipment={equipment} preview={preview} />;
  return <><ModelBoundary fallback={fallback}><Suspense fallback={preview ? fallback : null}>
    <ImportedActor name={look?.form === 'nu' ? 'traveler-female' : 'traveler'} rig={rig} look={look} equipment={equipment} light={!preview}/>
  </Suspense></ModelBoundary>
    {bubble && <Html position={[0,2.38,0]} center distanceFactor={14} zIndexRange={[10,0]}><div className="harbor-bubble">{bubble}</div></Html>}
  </>;
}

export function LittleDragon({ rig, equipment, bubble, onBoop }) {
  const fallback = <PrototypeDragon rig={rig} equipment={equipment} bubble={bubble} onBoop={onBoop}/>;
  return <ModelBoundary fallback={fallback}><Suspense fallback={null}>
    <group onClick={event => { event.stopPropagation(); onBoop?.(); }}
      onPointerOver={event => { event.nativeEvent.target.style.cursor = 'pointer'; }}
      onPointerOut={event => { event.nativeEvent.target.style.cursor = ''; }}>
      <ImportedActor name="vietverse" rig={rig} equipment={equipment}/>
      {bubble && <Html position={[0,1.36,0]} center distanceFactor={14} zIndexRange={[10,0]}><div className="harbor-bubble harbor-bubble--dragon">{bubble}</div></Html>}
    </group>
  </Suspense></ModelBoundary>;
}
