import { BufferAttribute, Color, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const REMOTE_HATS = { toc: 0, non: 1, khan: 2 };
const SWING = { legL: 1, legR: -1, armL: -0.65, armR: 0.65 };

// Bake the same geometry and pigments used by the local avatar into one batch per body form.
// Keep the hat and limb information in vertex attributes so each instance can vary freely.
export function bakeRemoteAvatar(scene) {
  scene.updateWorldMatrix(true, true);
  const parts = [];
  const pivot = new Vector3();
  const white = new Color(1, 1, 1);
  scene.traverse((node) => {
    if (!node.isMesh) return;
    let hat = 0;
    let swing = 0;
    let hidden = false;
    for (let joint = node.parent; joint && joint !== scene; joint = joint.parent) {
      const socket = joint.userData.socket;
      if (socket === 'braid') hidden = true;
      if (socket === 'hat') hat = REMOTE_HATS.non;
      if (socket === 'khan') hat = REMOTE_HATS.khan;
      if (SWING[socket]) {
        swing = SWING[socket];
        pivot.setFromMatrixPosition(joint.matrixWorld);
      }
    }
    if (hidden) return;

    const geometry = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    geometry.applyMatrix4(node.matrixWorld);
    const count = geometry.attributes.position.count;
    const sourceColors = geometry.getAttribute('color');
    const base = node.material.color || white;
    const colors = new Float32Array(count * 3);
    const style = new Float32Array(count * 2);
    const limb = new Float32Array(count * 4);
    for (let i = 0; i < count; i += 1) {
      colors[i * 3] = (sourceColors?.getX(i) ?? 1) * base.r;
      colors[i * 3 + 1] = (sourceColors?.getY(i) ?? 1) * base.g;
      colors[i * 3 + 2] = (sourceColors?.getZ(i) ?? 1) * base.b;
      style[i * 2] = node.material.name === 'VV_silk' ? 1 : 0;
      style[i * 2 + 1] = hat;
      limb[i * 4] = pivot.x;
      limb[i * 4 + 1] = pivot.y;
      limb[i * 4 + 2] = pivot.z;
      limb[i * 4 + 3] = swing;
    }
    for (const name of Object.keys(geometry.attributes)) {
      if (name !== 'position' && name !== 'normal') geometry.deleteAttribute(name);
    }
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    geometry.setAttribute('avatarStyle', new BufferAttribute(style, 2));
    geometry.setAttribute('avatarLimb', new BufferAttribute(limb, 4));
    parts.push(geometry);
  });
  try {
    return mergeGeometries(parts, false);
  } finally {
    parts.forEach((part) => part.dispose());
  }
}

export function shadeRemoteAvatar(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      attribute vec2 avatarStyle;
      attribute vec4 avatarLimb;
      attribute vec2 instanceStyle;
      vec3 swingLimb(vec3 p, float angle) {
        float c = cos(angle), s = sin(angle);
        return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
      }`)
    .replace('#include <color_vertex>', 'vColor = color * mix(vec3(1.0), instanceColor, avatarStyle.x);')
    .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      float swing = avatarLimb.w * instanceStyle.y;
      objectNormal = swingLimb(objectNormal, swing);`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed = avatarLimb.xyz + swingLimb(transformed - avatarLimb.xyz, swing);
      if (avatarStyle.y > 0.5 && abs(avatarStyle.y - instanceStyle.x) > 0.5) {
        transformed = vec3(0.0);
      }`);
}
