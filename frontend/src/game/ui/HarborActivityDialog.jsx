import React, { useLayoutEffect, useRef } from 'react';

export default function HarborActivityDialog({ titleId, title, onClose, children }) {
  const dialogRef = useRef(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const previousFocus = document.activeElement;
    const game = dialog.closest('main');
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      const target = previousFocus?.isConnected && previousFocus !== document.body ? previousFocus : game;
      target?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog ref={dialogRef} className="vv-modal-card harbor-activity-dialog" aria-labelledby={titleId}
      onClick={(event) => { if (event.target === dialogRef.current) onClose(); }}
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <header className="vv-modal-head">
        <h2 id={titleId}>{title}</h2>
        <button className="harbor-emote-btn" type="button" aria-label="Đóng" onClick={onClose}>Đóng</button>
      </header>
      <div className="harbor-activity-body">{children}</div>
    </dialog>
  );
}
