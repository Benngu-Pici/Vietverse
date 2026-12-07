import React from 'react';
import HarborActivityDialog from './HarborActivityDialog';

const CHAPTERS = ['Phút đầu ở Làng Bến', 'Gom Mảnh Ấn', 'Qua màn sương', 'Lễ hội Bến Vạn Sắc'];

export default function JournalModal({ goal, seals, treasures, fish, onPin, onClose, errands, onNotes }) {
  return (
    <HarborActivityDialog titleId="harbor-journey-title" title="Sổ Hành Trình" onClose={onClose}>
      <p className="harbor-journal-counts">{seals}/7 Mảnh Ấn · {treasures}/15 kho báu · {fish}/8 loài cá</p>
      <ol className="harbor-journey">
        {CHAPTERS.map((title, i) => (
          <li key={title} aria-current={i + 1 === goal.chapter ? 'step' : undefined}>
            <strong>Hồi {i + 1} · {title}</strong>
            {i + 1 === goal.chapter && <p>{goal.title}</p>}
          </li>
        ))}
      </ol>
      <button className="harbor-home" type="button" onClick={() => { onPin(goal); onClose(); }}>Ghim lên bản đồ</button>
      {errands && <section>
        <h3>Lời nhờ của Bến</h3>
        <ul>
          {errands.tasks.map(({ id, title }) => <li key={id}>
            {errands.done[id] ? '✓ ' : ''}{title}
            {id === 'card' && !errands.done.card && <button className="vv-link-btn" type="button" onClick={onNotes}>Mở sổ tay</button>}
          </li>)}
        </ul>
        {errands.rewarded ? <p>Đã nhận một lượt hỏi Rồng Hồng hôm nay.</p> : <p>Xong ba việc để nhận một lượt hỏi Rồng Hồng.</p>}
      </section>}
    </HarborActivityDialog>
  );
}
