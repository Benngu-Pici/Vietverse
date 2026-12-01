import React, { useEffect, useMemo } from 'react';
import { Html } from '@react-three/drei';
import * as T from 'three';
import { SHOP_ITEM_BY_ID } from '../content/shopItems';
import { DragonNeckwear, DragonScarfTail, ShopHat, ShopLantern } from './ShopAccessories';

function Part({ kind = 'orb', color, at = [0, 0, 0], size = [1, 1, 1], tilt = [0, 0, 0], rough = 0.78, metal = 0.04, flat = false, emissive, emissiveIntensity = 0 }) {
  return (
    <mesh position={at} scale={size} rotation={tilt} castShadow receiveShadow>
      {kind === 'orb' && <sphereGeometry args={[0.5, 14, 10]} />}
      {kind === 'cone' && <coneGeometry args={[0.5, 1, 16]} />}
      {kind === 'tube' && <cylinderGeometry args={[0.44, 0.54, 1, 12]} />}
      {kind === 'box' && <boxGeometry args={[1, 1, 1]} />}
      <meshStandardMaterial
        color={color}
        roughness={rough}
        metalness={metal}
        flatShading={flat}
        emissive={emissive || '#000000'}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
}

export function Explorer({ rig, equipment, bubble }) {
  const coat = SHOP_ITEM_BY_ID[equipment?.coat]?.color;
  const bind = (key) => (el) => {
    if (rig?.current) rig.current[key] = el;
  };

  return (
    <group ref={bind('hips')}>
      {/* Left & Right Articulated Legs */}
      {[-1, 1].map((side) => (
        <group
          key={side}
          ref={bind(side === -1 ? 'legL' : 'legR')}
          position={[side * 0.145, 0.58, 0]}
        >
          {/* Indigo/charcoal pleated trousers */}
          <Part kind="tube" color="#343c44" at={[0, -0.22, 0]} size={[0.23, 0.46, 0.25]} rough={0.86} />
          {/* Warm chestnut boots */}
          <Part color="#5b4134" at={[0, -0.49, 0.055]} size={[0.25, 0.19, 0.37]} rough={0.76} />
          <Part color="#473126" at={[0, -0.55, 0.055]} size={[0.26, 0.06, 0.38]} rough={0.85} />
        </group>
      ))}

      {/* Upper Body & Articulated Torso */}
      <group ref={bind('torso')} position={[0, 0.58, 0]}>
        {/* Lacquer-red traditional tunic (Áo Ngũ Thân stylized) */}
        <Part kind="tube" color={coat || '#963432'} at={[0, 0.34, 0]} size={[0.66, 0.74, 0.52]} rough={0.8} />
        {/* Lower flared tunic hem */}
        <Part kind="tube" color={coat || '#842a28'} at={[0, 0.04, 0]} size={[0.74, 0.22, 0.58]} rough={0.82} />
        {/* Matte bronze-gold waist sash + tiny lacquer pouch */}
        <Part kind="tube" color="#b79659" at={[0, 0.24, 0]} size={[0.69, 0.1, 0.55]} rough={0.62} metal={0.14} />
        <Part kind="box" color="#6c4934" at={[0.31, 0.18, 0.11]} size={[0.14, 0.18, 0.14]} tilt={[0, 0.2, -0.1]} rough={0.8} />

        {/* Warm ivory woven neckerchief collar */}
        <Part kind="tube" color="#ead7ad" at={[0, 0.66, 0.01]} size={[0.56, 0.14, 0.47]} rough={0.85} />

        {/* Flowing scarf tail (secondary wind/run physics) */}
        <group ref={bind('scarfTail')} position={[0.17, 0.62, -0.22]}>
          <Part kind="box" color="#e4ca94" at={[0, -0.18, -0.04]} size={[0.14, 0.38, 0.055]} tilt={[0.22, 0.08, -0.14]} rough={0.85} />
          <Part kind="box" color="#8e191b" at={[0, -0.37, -0.08]} size={[0.13, 0.07, 0.058]} tilt={[0.25, 0.08, -0.14]} rough={0.8} />
        </group>

        {/* Handheld / Hip Brass Paper Lantern (swings with stride & glows warmly at dusk/night) */}
        <group ref={bind('lanternPivot')} position={[-0.38, 0.28, 0.12]}>
          {equipment?.lantern ? (
            <ShopLantern id={equipment.lantern} matRef={bind('shopLanternMat')} />
          ) : (
            <>
              <mesh position={[0, -0.07, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.14, 5]} />
                <meshStandardMaterial color="#4b3525" roughness={0.8} />
              </mesh>
              <mesh position={[0, -0.21, 0]} scale={[1, 1.15, 1]} castShadow>
                <sphereGeometry args={[0.115, 10, 8]} />
                <meshStandardMaterial
                  ref={bind('lanternMat')}
                  color="#f3d49b"
                  emissive="#f2a24a"
                  emissiveIntensity={0.22}
                  roughness={0.42}
                />
              </mesh>
              <mesh position={[0, -0.11, 0]}>
                <cylinderGeometry args={[0.055, 0.068, 0.04, 8]} />
                <meshStandardMaterial color="#8c6d36" roughness={0.5} metalness={0.35} />
              </mesh>
              <mesh position={[0, -0.32, 0]}>
                <cylinderGeometry args={[0.065, 0.045, 0.04, 8]} />
                <meshStandardMaterial color="#8c6d36" roughness={0.5} metalness={0.35} />
              </mesh>
            </>
          )}
          <pointLight ref={bind('lanternLight')} position={[0, -0.18, 0.1]} color="#f6b365" distance={9.5} decay={2} intensity={0} />
        </group>

        {/* Left & Right Articulated Arms */}
        {[-1, 1].map((side) => (
          <group
            key={side}
            ref={bind(side === -1 ? 'armL' : 'armR')}
            position={[side * 0.35, 0.56, 0]}
          >
            {/* Sleeved upper arm */}
            <Part kind="tube" color={coat || '#913633'} at={[side * 0.03, -0.17, 0]} size={[0.19, 0.38, 0.21]} tilt={[0, 0, side * 0.14]} rough={0.82} />
            {/* Cuff trim */}
            <Part kind="tube" color="#e4ca94" at={[side * 0.05, -0.34, 0.01]} size={[0.195, 0.06, 0.21]} tilt={[0, 0, side * 0.14]} rough={0.82} />
            {/* Expressive little hand */}
            <Part color="#e4b28a" at={[side * 0.06, -0.42, 0.025]} size={[0.16, 0.17, 0.16]} rough={0.72} />
          </group>
        ))}

        {/* Articulated Head + Blinking Eyes + Nón Lá */}
        <group ref={bind('head')} position={[0, 0.74, 0.02]}>
          {/* Warm skin head */}
          <Part color="#e4b28a" at={[0, 0.2, 0]} size={[0.64, 0.61, 0.6]} rough={0.72} />
          {/* Sculpted dark hair bob peeking beneath the conical hat */}
          <Part color="#2d2629" at={[0, 0.27, -0.06]} size={[0.68, 0.5, 0.62]} rough={0.84} />
          <Part color="#2d2629" at={[-0.25, 0.12, -0.02]} size={[0.18, 0.28, 0.28]} rough={0.84} />
          <Part color="#2d2629" at={[0.25, 0.12, -0.02]} size={[0.18, 0.28, 0.28]} rough={0.84} />

          {/* Soft rosy cheeks */}
          {[-1, 1].map((side) => (
            <Part key={side} color="#df8e7d" at={[side * 0.185, 0.13, 0.245]} size={[0.12, 0.075, 0.06]} rough={0.75} />
          ))}

          {/* Expressive Blinking Eyes (glowing softly under the hat brim like the reference video!) */}
          <group ref={bind('eyes')} position={[0, 0.21, 0.285]}>
            {[-1, 1].map((side) => (
              <group key={side} position={[side * 0.125, 0, 0]}>
                <Part color="#281d1e" at={[0, 0, 0]} size={[0.078, 0.105, 0.045]} rough={0.25} />
                <Part
                  color="#fff8e8"
                  at={[-0.015, 0.022, 0.02]}
                  size={[0.032, 0.036, 0.02]}
                  rough={0.1}
                  emissive="#fff3d6"
                  emissiveIntensity={0.75}
                />
              </group>
            ))}
          </group>

          {/* Woven Vietnamese Conical Hat (Nón Lá) with secondary bounce */}
          {equipment?.hat && <ShopHat />}
          <group ref={bind('hat')} position={[0, 0.44, -0.03]} rotation={[0.08, 0, -0.04]} visible={!equipment?.hat}>
            {/* Under-brim shadow weave */}
            <Part kind="cone" color="#c29e63" at={[0, 0.1, 0]} size={[1.48, 0.48, 1.48]} rough={0.88} flat />
            {/* Main sunlit palm-leaf cone */}
            <Part kind="cone" color="#ecd39d" at={[0, 0.14, 0]} size={[1.42, 0.47, 1.42]} rough={0.82} flat />
            {/* Subtle woven bamboo rings */}
            <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.66, 0.022, 6, 20]} />
              <meshStandardMaterial color="#b48f54" roughness={0.88} />
            </mesh>
            {/* Top cap & crimson silk knot */}
            <Part kind="cone" color="#d4b57c" at={[0, 0.31, 0]} size={[0.56, 0.2, 0.56]} rough={0.84} flat />
            <Part color="#8e191b" at={[0, 0.42, 0]} size={[0.08, 0.06, 0.08]} rough={0.65} />
            {/* Delicate crimson chin strap */}
            <mesh position={[0, -0.18, 0.12]} rotation={[0.3, 0, 0]}>
              <torusGeometry args={[0.25, 0.012, 5, 14, Math.PI]} />
              <meshStandardMaterial color="#9e2a2b" roughness={0.75} />
            </mesh>
          </group>
        </group>
      </group>

      {/* World-space editorial paper reaction bubble */}
      {bubble && (
        <Html position={[0, 2.38, 0]} center distanceFactor={14} zIndexRange={[10, 0]}>
          <div className="harbor-bubble">{bubble}</div>
        </Html>
      )}
    </group>
  );
}

// Sculpted, articulated, living Pink Vietverse Dragon ("Rồng Hồng")
export function LittleDragon({ rig, equipment, bubble, onBoop }) {
  const bind = (key) => (el) => {
    if (rig?.current) rig.current[key] = el;
  };
  const bindTail = (idx) => (el) => {
    if (rig?.current) {
      if (!rig.current.tailSegs) rig.current.tailSegs = [];
      rig.current.tailSegs[idx] = el;
    }
  };

  // Custom curved tapered wing membrane geometry for graceful silhouette
  const wingGeo = useMemo(() => {
    const shape = new T.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.28, 0.24, 0.56, 0.16);
    shape.quadraticCurveTo(0.42, -0.02, 0.36, -0.2);
    shape.quadraticCurveTo(0.2, -0.08, 0.14, -0.24);
    shape.quadraticCurveTo(0.05, -0.12, 0, -0.15);
    shape.closePath();
    const g = new T.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 });
    g.center();
    g.translate(0.26, 0.03, 0);
    return g;
  }, []);

  useEffect(() => {
    return () => {
      wingGeo.dispose();
    };
  }, [wingGeo]);

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onBoop?.();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
    >
      <group ref={bind('body')}>
        {/* Plump blush-pink body + warm cream belly */}
        <Part color="#eea1a5" at={[0, 0, 0]} size={[0.74, 0.8, 0.78]} rough={0.68} />
        <Part color="#fae0c3" at={[0, -0.04, 0.23]} size={[0.56, 0.58, 0.42]} rough={0.72} />
        {/* Little cream belly ribs */}
        {[-0.14, 0.02, 0.15].map((by, idx) => (
          <Part key={idx} color="#f3cfa9" at={[0, by, 0.41 - Math.abs(by) * 0.2]} size={[0.34 - idx * 0.02, 0.04, 0.05]} rough={0.78} />
        ))}

        {/* Slate-blue Vietverse neckerchief + fluttering tail */}
        {!equipment?.dragonScarf && <Part kind="tube" color="#5f7896" at={[0, 0.25, 0.02]} size={[0.68, 0.13, 0.64]} rough={0.82} />}
        {(equipment?.dragonScarf || equipment?.dragonNecklace) && (
          <DragonNeckwear scarf={equipment.dragonScarf} necklace={equipment.dragonNecklace} />
        )}
        <group ref={bind('scarfEnd')} position={[0.14, 0.22, -0.29]}>
          {equipment?.dragonScarf ? <DragonScarfTail /> : (
            <Part kind="box" color="#5f7896" at={[0, -0.12, -0.06]} size={[0.15, 0.26, 0.045]} tilt={[0.4, 0.1, -0.12]} rough={0.82} />
          )}
        </group>

        {/* Tiny parchment heritage scroll charm on chest */}
        <mesh position={[0.09, 0.16, 0.43]} rotation={[-0.1, 0.18, -0.12]} castShadow>
          <boxGeometry args={[0.21, 0.26, 0.022]} />
          <meshStandardMaterial color="#faf1da" roughness={0.85} />
        </mesh>
        <mesh position={[0.09, 0.16, 0.443]} rotation={[-0.1, 0.18, -0.12]}>
          <boxGeometry args={[0.11, 0.11, 0.008]} />
          <meshStandardMaterial color="#8e191b" roughness={0.7} />
        </mesh>

        {/* Cute front & hind paws */}
        {[-1, 1].map((side) => (
          <React.Fragment key={side}>
            <group ref={bind(side === -1 ? 'pawL' : 'pawR')} position={[side * 0.31, 0.04, 0.22]}>
              <Part color="#e8989d" at={[0, -0.06, 0.08]} size={[0.21, 0.17, 0.24]} tilt={[0.3, side * 0.2, 0]} rough={0.7} />
            </group>
            <group ref={bind(side === -1 ? 'footL' : 'footR')} position={[side * 0.23, -0.34, 0.06]}>
              <Part color="#e8989d" at={[0, -0.05, 0.06]} size={[0.24, 0.18, 0.28]} rough={0.7} />
            </group>
          </React.Fragment>
        ))}

        {/* Articulated Left & Right Dragon Wings (2-part root + wingtip!) */}
        {[-1, 1].map((side) => (
          <group
            key={side}
            ref={bind(side === -1 ? 'wingL' : 'wingR')}
            position={[side * 0.3, 0.16, -0.14]}
            rotation={[0.14, side * -0.25, 0]}
          >
            {/* Inner wing bone & coral membrane */}
            <mesh
              geometry={wingGeo}
              scale={[side * 1.1, 1.05, 1]}
              castShadow
            >
              <meshStandardMaterial color="#e68f9a" roughness={0.62} />
            </mesh>
            {/* Outer articulated wingtip for silky flapping */}
            <group
              ref={bind(side === -1 ? 'wingTipL' : 'wingTipR')}
              position={[side * 0.56, 0.16, 0]}
            >
              <mesh
                geometry={wingGeo}
                scale={[side * 0.72, 0.76, 0.85]}
                rotation={[0, 0, side * -0.18]}
                castShadow
              >
                <meshStandardMaterial color="#f4b6bc" roughness={0.58} />
              </mesh>
            </group>
          </group>
        ))}

        {/* Articulated Expressive Head */}
        <group ref={bind('head')} position={[0, 0.54, 0.08]}>
          {equipment?.dragonHat && <ShopHat mini prototype />}
          {/* Rounded cheeks & skull */}
          <Part color="#f1a7ac" at={[0, 0, 0]} size={[0.92, 0.78, 0.82]} rough={0.65} />
          {/* Cute peach snout */}
          <Part color="#f6ceb9" at={[0, -0.11, 0.36]} size={[0.54, 0.31, 0.36]} rough={0.7} />
          {/* Nose tip & tiny nostrils */}
          <Part color="#a15058" at={[0, -0.02, 0.52]} size={[0.15, 0.09, 0.08]} rough={0.45} />
          {/* Rosy glowing blush cheeks */}
          {[-1, 1].map((side) => (
            <Part key={side} color="#e57d8a" at={[side * 0.31, -0.07, 0.32]} size={[0.16, 0.09, 0.08]} rough={0.65} />
          ))}

          {/* Blinking Expressive Eyes with bright twin sparkles */}
          <group ref={bind('eyes')} position={[0, 0.07, 0.38]}>
            {[-1, 1].map((side) => (
              <group key={side} position={[side * 0.21, 0, 0]}>
                <Part color="#3d242e" at={[0, 0, 0]} size={[0.11, 0.14, 0.065]} rough={0.18} />
                <Part
                  color="#fff8ec"
                  at={[-0.02, 0.032, 0.028]}
                  size={[0.044, 0.048, 0.024]}
                  rough={0.08}
                  emissive="#fff6e0"
                  emissiveIntensity={0.7}
                />
                <Part color="#fff8ec" at={[0.02, -0.024, 0.026]} size={[0.022, 0.022, 0.018]} rough={0.1} />
              </group>
            ))}
          </group>

          {/* Curved Jade-Teal Dragon Horns with matte bronze cuffs */}
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 0.25, 0.34, -0.04]} rotation={[0.1, 0, -side * 0.36]}>
              <Part kind="tube" color="#c4a265" at={[0, 0.03, 0]} size={[0.17, 0.06, 0.17]} rough={0.5} metal={0.25} />
              <Part kind="cone" color="#7db9bc" at={[0, 0.22, 0]} size={[0.16, 0.42, 0.17]} rough={0.5} />
            </group>
          ))}

          {/* Expressive little ear fins */}
          {[-1, 1].map((side) => (
            <group key={side} ref={bind(side === -1 ? 'earL' : 'earR')} position={[side * 0.44, 0.04, -0.02]} rotation={[0, side * -0.2, side * 0.32]}>
              <Part color="#dc8d96" at={[side * 0.08, 0, 0]} size={[0.26, 0.15, 0.16]} rough={0.68} />
            </group>
          ))}

          {/* Fiery Apricot-Coral Hair Crest / Mane */}
          <group ref={bind('mane')} position={[0, 0.37, 0.04]}>
            {[0, 1, 2].map((i) => (
              <Part
                key={i}
                kind="cone"
                color={i === 1 ? '#e29864' : '#d68557'}
                at={[(i - 1) * 0.1, 0.06 + (i === 1 ? 0.06 : 0), -i * 0.04]}
                size={[0.2, 0.3 + (i === 1 ? 0.09 : 0), 0.2]}
                tilt={[-0.22, 0, (i - 1) * -0.28 - 0.15]}
                rough={0.72}
              />
            ))}
          </group>
        </group>

        {/* 6-Segment Articulated Undulating Tail + Coral-Jade Tail Fin */}
        <group position={[0, -0.16, -0.32]}>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const s = 0.36 - i * 0.042;
            return (
              <group key={i} ref={bindTail(i)} position={[0, 0, -i * 0.16]}>
                <Part color={i % 2 ? '#e99da1' : '#f1a7ac'} at={[0, 0, 0]} size={[s, s * 0.94, s * 1.15]} rough={0.68} />
                {/* Cute dorsal coral ridge spikes */}
                {i < 5 && (
                  <Part
                    kind="cone"
                    color="#df9464"
                    at={[0, s * 0.56, 0]}
                    size={[0.09, 0.14 - i * 0.014, 0.11]}
                    tilt={[-0.35, 0, 0]}
                    rough={0.72}
                  />
                )}
                {/* Expressive tail-tip plume/fin */}
                {i === 5 && (
                  <group position={[0, 0.03, -0.13]}>
                    <Part kind="cone" color="#7db9bc" at={[0, 0.04, -0.05]} size={[0.22, 0.26, 0.1]} tilt={[-Math.PI / 2 - 0.2, 0, 0]} rough={0.55} />
                    <Part kind="cone" color="#e39765" at={[0, -0.02, -0.06]} size={[0.17, 0.22, 0.09]} tilt={[-Math.PI / 2 + 0.25, 0, 0]} rough={0.6} />
                  </group>
                )}
              </group>
            );
          })}
        </group>
      </group>

      {/* World-space dragon reaction bubble */}
      {bubble && (
        <Html position={[0, 1.32, 0]} center distanceFactor={14} zIndexRange={[10, 0]}>
          <div className="harbor-bubble harbor-bubble--dragon">{bubble}</div>
        </Html>
      )}
    </group>
  );
}
