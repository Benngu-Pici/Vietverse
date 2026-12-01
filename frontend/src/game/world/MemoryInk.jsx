import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, MathUtils, SRGBColorSpace } from 'three';
import { STORY_SITES_V2 } from './storySites';
import { surface } from './terrain';

// Each rubbing is registered to the surface of an existing prop in the diorama.
const rubbings = {
  hanoi: { offset: [0.61, 0.89, 0.10], size: [0.70, 0.45], tilt: -Math.PI / 2,
    text: 'Vân ngói hiện trên bản dập của An Nhiên.' },
  danang: { offset: [-0.27, 0.89, 0.02], size: [1.25, 0.62], tilt: -Math.PI / 2,
    text: 'Một nét chú giải hiện dọc nếp gấp hải đồ của Hải An.' },
  saigon: { offset: [0, 1.52, -0.25], size: [0.49, 0.35], tilt: 0,
    text: 'Dấu bưu điện hiện trên tấm bưu ảnh của Minh Khang.' },
};

function rubbingTexture(id) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 144;
  const pen = canvas.getContext('2d');
  pen.strokeStyle = '#a43b2b';
  pen.fillStyle = '#a43b2b';
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  pen.lineWidth = 7;
  pen.beginPath();
  if (id === 'hanoi') {
    // Three overlapping petals of the roof-tile rubbing.
    for (const x of [69, 128, 187]) {
      pen.moveTo(128, 119);
      pen.quadraticCurveTo(x - 26, 83, x, 27);
      pen.quadraticCurveTo(x + 30, 75, 128, 119);
    }
  } else if (id === 'danang') {
    pen.setLineDash([6, 10]);
    pen.moveTo(20, 103);
    pen.bezierCurveTo(77, 128, 108, 22, 185, 45);
    pen.stroke();
    pen.setLineDash([]);
    pen.beginPath();
    pen.moveTo(193, 42); pen.lineTo(208, 15); pen.lineTo(219, 63); pen.closePath();
  } else {
    pen.arc(86, 71, 43, 0, Math.PI * 2);
    pen.moveTo(118, 71); pen.arc(86, 71, 32, 0, Math.PI * 2);
    for (const y of [51, 73, 95]) {
      pen.moveTo(125, y);
      pen.bezierCurveTo(156, y - 18, 186, y + 17, 231, y - 2);
    }
  }
  pen.strokeStyle = '#f8dfab';
  pen.lineWidth = 13;
  pen.stroke();
  pen.strokeStyle = '#a43b2b';
  pen.lineWidth = 7;
  pen.stroke();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function Mark({ site, night, moodRef, lanternPosRef, onReveal }) {
  const mesh = useRef();
  const reading = useRef(false);
  const mark = rubbings[site.id];
  const [dx, dy, dz] = mark.offset;
  const texture = useMemo(() => rubbingTexture(site.id), [site.id]);
  useEffect(() => () => texture.dispose(), [texture]);
  useFrame(() => {
    const object = mesh.current;
    const distance = object.position.distanceTo(lanternPosRef.current);
    const strength = night ? MathUtils.smoothstep(moodRef.current.nightFactor, 0.65, 0.94)
      * (1 - MathUtils.smoothstep(distance, 1.1, 2.8)) : 0;
    object.visible = strength > 0.01;
    object.material.opacity = strength;
    const readable = strength > (reading.current ? 0.24 : 0.42);
    if (readable !== reading.current) {
      reading.current = readable;
      onReveal(site.id, readable ? mark.text : '');
    }
  });
  return (
    <mesh ref={mesh} position={[site.x + dx, surface(site.x, site.z) + dy, site.z + dz]}
      rotation-x={mark.tilt} visible={false} renderOrder={2}>
      <planeGeometry args={mark.size} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

export default function MemoryInk(props) {
  return STORY_SITES_V2.map(site => <Mark key={site.id} site={site} {...props} />);
}
