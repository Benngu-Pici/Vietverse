import React, { useEffect, useRef } from 'react';

export function useHelm(callbacksRef) {
  const ref = useRef({ keys: new Set(), stick: { x: 0, y: 0 }, path: [], jumpQueued: false, fieldQueued: null });

  useEffect(() => {
    const helm = ref.current;
    const movement = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

    function press(e) {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;

      if (movement.includes(e.code) || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (movement.includes(e.code)) {
          e.preventDefault();
          helm.path = [];
        }
        helm.keys.add(e.code);
        return;
      }

      if (e.code === 'Space') {
        if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY') return;
        e.preventDefault();
        if (!e.repeat) helm.jumpQueued = true;
        return;
      }

      if (!e.repeat && callbacksRef?.current) {
        if (e.code === 'KeyE') helm.useQueued = true;
        else if (e.code === 'KeyF') {
          e.preventDefault();
          helm.fieldQueued = performance.now() / 1000;
        }
        else if (e.code === 'Digit1') callbacksRef.current.onEmote?.('wave');
        else if (e.code === 'Digit2') callbacksRef.current.onEmote?.('pet');
        else if (e.code === 'Digit3') callbacksRef.current.onEmote?.('cheer');
        else if (e.code === 'Digit4') callbacksRef.current.onEmote?.('sit');
        else if (e.code === 'KeyN') callbacksRef.current.onCycleMood?.();
      }
    }

    function release(e) {
      helm.keys.delete(e.code);
    }

    function reset() {
      helm.keys.clear();
      helm.path = [];
      helm.stick = { x: 0, y: 0 };
      helm.jumpQueued = false;
      helm.useQueued = false;
      helm.fieldQueued = null;
    }

    window.addEventListener('keydown', press);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', reset);
      reset();
    };
  }, [callbacksRef]);

  return ref;
}

export function Joystick({ helm }) {
  const knob = useRef();
  const active = useRef(null);

  const reset = () => {
    active.current = null;
    helm.current.stick = { x: 0, y: 0 };
    knob.current?.style.setProperty('transform', 'none');
  };

  useEffect(() => {
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', reset);
    };
  }, [helm]);

  function move(e) {
    if (e.pointerId !== active.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2;
    const y = e.clientY - r.top - r.height / 2;
    const n = Math.max(1, Math.hypot(x, y) / (r.width * 0.32));
    const dx = x / n;
    const dy = y / n;
    helm.current.stick = { x: dx / (r.width * 0.32), y: dy / (r.width * 0.32) };
    helm.current.path = [];
    knob.current.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  }

  return (
    <div
      className="harbor-stick"
      aria-label="Cần điều khiển di chuyển"
      onPointerDown={(e) => {
        if (active.current !== null) return;
        active.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
      onLostPointerCapture={reset}
      onPointerUp={(e) => {
        if (active.current === e.pointerId) reset();
      }}
      onPointerCancel={reset}
    >
      <span ref={knob} />
    </div>
  );
}
