import React from 'react';
import HarborActivityDialog from './HarborActivityDialog';

export default function HudMenu({ onClose, children }) {
  return (
    <HarborActivityDialog titleId="harbor-bag-title" title="Túi Hành Lý" onClose={onClose}>
      <div className="harbor-bag-actions" onClick={(event) => {
        if (event.target.closest('button[aria-haspopup="dialog"]')) onClose();
      }}>
        {children}
      </div>
    </HarborActivityDialog>
  );
}
