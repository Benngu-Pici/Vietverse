import React, { useEffect, useRef } from 'react';
import { getCardById } from '../content/cardCatalog';
import { HERITAGE_CHESTS, MAP_FRAGMENTS, TREASURES } from '../content/treasures';
import { BRIDGES, REGIONS, terrainHeight } from '../world/terrain';

const WIDTH = 480;
const HEIGHT = 352;
const projectX = (x) => (x + 70) * 3.15 + 20;
const projectZ = (z) => (z + 65) * 2.37 + 23;

const tearNorth = [[13, 107], [52, 101], [76, 113], [98, 106], [133, 115], [161, 104], [212, 111],
  [240, 104], [280, 120], [310, 108], [347, 115], [391, 101], [425, 110], [467, 101]];
const tearSouth = [[13, 224], [41, 216], [72, 230], [109, 217], [147, 229], [181, 216], [205, 225],
  [237, 215], [261, 229], [292, 223], [323, 235], [365, 218], [394, 230], [434, 218], [467, 229]];
const paperPieces = [
  { id: 'shipwreck', shape: [[13, 13], [467, 13], ...[...tearNorth].reverse()], labelY: 62 },
  { id: 'river-chest', shape: [...tearNorth, ...[...tearSouth].reverse()], labelY: 166 },
  { id: 'river-bottle', shape: [...tearSouth, [467, 339], [13, 339]], labelY: 284 },
];

function traceTerrain(ctx, level) {
  const increment = 1.5;
  ctx.beginPath();
  for (let z = -64; z < 61; z += increment) {
    for (let x = -66; x < 65; x += increment) {
      const corners = [[x, z], [x + increment, z], [x + increment, z + increment], [x, z + increment]];
      const heights = corners.map(([cx, cz]) => terrainHeight(cx, cz) - level);
      const crossings = [];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        if ((heights[i] >= 0) === (heights[j] >= 0)) continue;
        const amount = heights[i] / (heights[i] - heights[j]);
        const [ax, az] = corners[i];
        const [bx, bz] = corners[j];
        crossings.push([projectX(ax + (bx - ax) * amount), projectZ(az + (bz - az) * amount)]);
      }
      for (let i = 0; i < crossings.length; i += 2) {
        ctx.moveTo(...crossings[i]);
        ctx.lineTo(...crossings[i + 1]);
      }
    }
  }
  ctx.stroke();
}

function paintMap(canvas, progress) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const styles = getComputedStyle(canvas);
  const token = (name) => styles.getPropertyValue(`--vv-${name}`).trim();
  const ink = token('ink-secondary');
  const paper = token('paper');
  const bronze = token('bronze');
  const lacquer = token('lacquer');
  const serif = token('font-serif') || "'Playfair Display', 'Be Vietnam Pro', serif";
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const drawing = document.createElement('canvas');
  drawing.width = WIDTH * 2;
  drawing.height = HEIGHT * 2;
  const sketch = drawing.getContext('2d');
  if (!sketch) return;
  sketch.scale(2, 2);
  sketch.lineCap = 'round';
  sketch.fillStyle = paper;
  sketch.fillRect(0, 0, WIDTH, HEIGHT);
  sketch.fillStyle = ink;
  sketch.globalAlpha = 0.10;
  for (let n = 0; n < 800; n++) {
    sketch.fillRect((n * 151.31) % WIDTH, (n * 79.79) % HEIGHT, 0.7 + (n % 5) * 0.28, 0.45);
  }
  sketch.globalAlpha = 0.76;
  sketch.strokeStyle = ink;
  sketch.lineWidth = 1.75;
  traceTerrain(sketch, 0.08);
  sketch.globalAlpha = 0.27;
  sketch.lineWidth = 0.95;
  for (const level of [0.32, 0.65, 1.1, 2.2, 4]) traceTerrain(sketch, level);
  sketch.globalAlpha = 0.83;
  sketch.strokeStyle = bronze;
  sketch.setLineDash([2, 3]);
  sketch.lineWidth = 2;
  for (const bridge of BRIDGES) {
    sketch.beginPath();
    sketch.moveTo(projectX(bridge.x0), projectZ(bridge.z0));
    sketch.lineTo(projectX(bridge.x1), projectZ(bridge.z1));
    sketch.stroke();
  }
  sketch.setLineDash([]);
  sketch.textAlign = 'center';
  sketch.font = `italic 15px ${serif}`;
  sketch.strokeStyle = paper;
  sketch.lineWidth = 3;
  for (const region of REGIONS) {
    const x = projectX(region.center.x);
    const y = projectZ(region.center.z) + 7;
    sketch.strokeText(region.shortName, x, y);
    sketch.fillText(region.shortName, x, y);
  }
  sketch.font = `bold 14px ${serif}`;
  sketch.fillText('B', 426, 42);
  sketch.strokeStyle = ink;
  sketch.lineWidth = 1.25;
  sketch.beginPath();
  sketch.moveTo(426, 74);
  sketch.lineTo(426, 48);
  sketch.lineTo(420, 60);
  sketch.moveTo(426, 48);
  sketch.lineTo(432, 60);
  sketch.stroke();

  for (const site of HERITAGE_CHESTS) {
    if (!site.requires.every((id) => progress.mapFragments[id])) continue;
    const x = projectX(site.x);
    const y = projectZ(site.z);
    sketch.strokeStyle = lacquer;
    sketch.lineWidth = 2.4;
    sketch.beginPath();
    sketch.moveTo(x - 5, y - 5);
    sketch.lineTo(x + 5, y + 5);
    sketch.moveTo(x + 5, y - 5);
    sketch.lineTo(x - 5, y + 5);
    sketch.stroke();
    sketch.fillStyle = lacquer;
    sketch.fillText(site.seal.slice(3), x + 14, y + 4);
  }

  for (const { id, shape, labelY } of paperPieces) {
    const owned = progress.mapFragments[id];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(...shape[0]);
    for (const point of shape.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = token('paper-warm');
    ctx.fill();
    if (owned) {
      ctx.clip();
      ctx.drawImage(drawing, 0, 0, WIDTH, HEIGHT);
    } else {
      ctx.strokeStyle = token('border-strong');
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = `italic 17px ${serif}`;
      ctx.fillStyle = ink;
      ctx.fillText('Mảnh giấy thất lạc', WIDTH / 2, labelY);
    }
    ctx.restore();
  }
}

export default function TreasureMapModal({ progress, onClose }) {
  const dialog = useRef();
  const canvas = useRef();
  const count = MAP_FRAGMENTS.filter(({ id }) => progress.mapFragments[id]).length;
  const found = TREASURES.filter(({ id }) => progress.treasuresFound[id]);
  const seals = Object.keys(progress.heritageSeals).map(getCardById).filter(Boolean).sort((a, b) => a.seal - b.seal);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  useEffect(() => paintMap(canvas.current, progress), [progress]);

  return (
    <dialog ref={dialog} className="vv-modal-card harbor-treasure-dialog" aria-labelledby="harbor-treasure-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <header className="vv-modal-head">
        <div className="vv-modal-kicker">
          <h2 id="harbor-treasure-title">Bản Đồ Kho Báu</h2>
          <p>{count}/{MAP_FRAGMENTS.length} Mảnh Bản Đồ Cổ · {found.length}/{TREASURES.length} kho báu</p>
        </div>
        <button type="button" className="vv-modal-close" onClick={onClose} aria-label="Đóng bản đồ" autoFocus>✕</button>
      </header>
      <div className="vv-modal-body">
        <canvas ref={canvas} className="harbor-treasure-map" width={WIDTH * 2} height={HEIGHT * 2} role="img"
          aria-label={`Bản đồ mực tàu quần đảo, đã ghép ${count} trên 3 mảnh.`} />
        <ul className="harbor-fragment-list">
          {MAP_FRAGMENTS.map(({ id, name, clue }) => (
            <li key={id}>
              <strong>{name}</strong>
              <span>{progress.mapFragments[id] ? '✓ Đã ghép' : clue}</span>
            </li>
          ))}
        </ul>
        {HERITAGE_CHESTS.some(({ requires }) => requires.every((id) => progress.mapFragments[id])) && (
          <ul className="harbor-fragment-list">
            {HERITAGE_CHESTS.filter(({ requires }) => requires.every((id) => progress.mapFragments[id])).map((site) => (
              <li key={site.id}>
                <strong>Mảnh Ấn {getCardById(site.seal).seal} · {getCardById(site.seal).name}</strong>
                <span>{progress.treasuresFound[site.id] ? '✓ Đã mở rương' : site.region === 'lang' ? 'Bãi cát phía đông nam Làng Bến' : 'Đài Vọng Cảnh trên đỉnh Đồi Trúc'}</span>
              </li>
            ))}
          </ul>
        )}
        {seals.length > 0 && (
          <section aria-label="Mảnh Ấn Bản Sắc đã thu thập" className="harbor-found-seals">
            {seals.map((card) => <img key={card.id} src={card.thumb || card.image} alt={`Mảnh Ấn ${card.seal} · ${card.name}`} loading="lazy" decoding="async" />)}
          </section>
        )}
      </div>
    </dialog>
  );
}
