'use client';

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from 'react';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  wide?: boolean;
  closeOnBackdrop?: boolean;
  children: ReactNode;
}

/** How far a flick carries on after the finger lifts, in px. Velocity is in px per ms. */
const project = (velocity: number, rate = 0.998) => (velocity * rate) / (1 - rate);

/** Pulling past the end gives way less and less */
const rubberband = (distance: number, size: number) => (distance * size * 0.55) / (size + 0.55 * distance);

/**
 * A native modal dialog: the browser keeps focus inside, handles Escape and restores focus on close.
 * On phones it is a sheet that can be pulled down by its handle.
 */
export default function Dialog({ open, onClose, labelledBy, wide = false, closeOnBackdrop = false, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ from: number; base: number; y: number; time: number; velocity: number } | null>(null);
  // Keeps the last content while the dialog fades out, and starts fresh each time it opens.
  const [shown, setShown] = useState<{ open: boolean; content: ReactNode; session: number }>({
    open: false,
    content: null,
    session: 0,
  });

  if (open && (!shown.open || shown.content !== children)) {
    setShown({ open: true, content: children, session: shown.open ? shown.session : shown.session + 1 });
  } else if (!open && shown.open) {
    setShown({ ...shown, open: false });
  }

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleClick = (event: MouseEvent) => {
    if (closeOnBackdrop && event.target === event.currentTarget) onClose();
  };

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    const dialog = ref.current;
    if (!dialog || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    // Start from where the sheet is on screen, even if it is still moving
    const base = new DOMMatrix(getComputedStyle(dialog).transform).m42;
    drag.current = { from: event.clientY, base, y: base, time: event.timeStamp, velocity: 0 };
    dialog.style.transition = 'none';
    dialog.style.transform = `translateY(${base}px)`;
  };

  const moveDrag = (event: PointerEvent) => {
    const dialog = ref.current;
    const current = drag.current;
    if (!dialog || !current) return;
    const pulled = current.base + event.clientY - current.from;
    const y = pulled < 0 ? -rubberband(-pulled, dialog.offsetHeight) : pulled;
    const elapsed = event.timeStamp - current.time;
    if (elapsed > 0) {
      current.velocity = 0.6 * ((y - current.y) / elapsed) + 0.4 * current.velocity;
      current.time = event.timeStamp;
    }
    current.y = y;
    dialog.style.transform = `translateY(${y}px)`;
  };

  const endDrag = (event: PointerEvent) => {
    const dialog = ref.current;
    const current = drag.current;
    if (!dialog || !current) return;
    drag.current = null;
    // Hand over to the CSS transition, which continues from the current position
    dialog.style.transition = '';
    dialog.style.transform = '';
    const paused = event.timeStamp - current.time > 80;
    const landing = current.y + project(paused ? 0 : current.velocity);
    if (event.type === 'pointerup' && landing > dialog.offsetHeight / 2) onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      className={`dialog ${wide ? 'dialog-wide' : ''}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={handleClick}
    >
      <div
        className="sheet-handle"
        aria-hidden="true"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      />
      <div key={shown.session} className="dialog-body">{shown.content}</div>
    </dialog>
  );
}
