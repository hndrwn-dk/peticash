'use client';

import { useEffect, useId, useRef } from 'react';
import Dialog from './Dialog';

interface AlertProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  type?: 'success' | 'error' | 'warning' | 'info';
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
}

/**
 * Good news appears as a short notice that leaves by itself.
 * Problems and questions open a dialog that waits for an answer.
 */
export default function Alert({
  isOpen,
  onClose,
  title,
  message,
  type = 'info',
  confirmText = 'OK',
  cancelText,
  onConfirm,
}: AlertProps) {
  const titleId = useId();
  const isNotice = type === 'success' && !onConfirm;
  const noticeOpen = isOpen && isNotice;

  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (!noticeOpen) return;
    const timer = setTimeout(() => close.current(), 4000);
    return () => clearTimeout(timer);
  }, [noticeOpen, message]);

  return (
    <>
      <div role="status" className="notice" data-open={noticeOpen}>
        {noticeOpen && (
          <>
            <svg className="h-5 w-5 shrink-0 text-green-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
            <span>{message}</span>
          </>
        )}
      </div>

      <Dialog open={isOpen && !isNotice} onClose={onClose} labelledBy={titleId} closeOnBackdrop>
        <h2 id={titleId} className="dialog-title">{title}</h2>
        <p className="mt-2 text-gray-600">{message}</p>
        <div className="dialog-actions">
          {cancelText && (
            <button type="button" onClick={onClose} className="btn-secondary">{cancelText}</button>
          )}
          <button
            type="button"
            onClick={() => {
              onConfirm?.();
              onClose();
            }}
            className={onConfirm ? 'btn-danger' : 'btn-primary'}
          >
            {confirmText}
          </button>
        </div>
      </Dialog>
    </>
  );
}
