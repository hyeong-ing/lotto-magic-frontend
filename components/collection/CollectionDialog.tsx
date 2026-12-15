'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './CollectionPage.module.css';

type Props = {
    children: (close: () => void) => ReactNode;
    onClose: () => void;
};

export default function CollectionDialog({ children, onClose }: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [closing, setClosing] = useState(false);

    useEffect(() => {
        const dialog = dialogRef.current;
        const opener = document.activeElement;
        const originalOverflow = document.body.style.overflow;
        dialog?.showModal();
        dialog?.querySelector<HTMLElement>('h2[tabindex="-1"]')?.focus({ preventScroll: true });
        document.body.style.overflow = 'hidden';
        return () => {
            dialog?.close();
            document.body.style.overflow = originalOverflow;
            if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
        };
    }, []);

    useEffect(() => {
        if (!closing) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        // 애니메이션이 사용자 스타일로 비활성화된 경우에도 닫기와 초점 복귀를 완료한다.
        const timer = window.setTimeout(onClose, reduced ? 0 : 210);
        return () => window.clearTimeout(timer);
    }, [closing, onClose]);

    function handleClose() {
        setClosing(true);
    }

    return (
        <dialog ref={dialogRef} className={styles.dialog} data-closing={closing || undefined}
            aria-labelledby="collection-dialog-title"
            onKeyDown={event => {
                if (event.key !== 'Tab') return;
                const controls = event.currentTarget.querySelectorAll<HTMLElement>('button:enabled, a[href]');
                const first = controls[0];
                const last = controls[controls.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last?.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first?.focus();
                }
            }}
            onCancel={event => { event.preventDefault(); handleClose(); }}
            onClick={event => {
                if (event.target !== event.currentTarget) return;
                const rect = event.currentTarget.getBoundingClientRect();
                if (event.clientX < rect.left || event.clientX > rect.right ||
                    event.clientY < rect.top || event.clientY > rect.bottom) handleClose();
            }}
            onAnimationEnd={event => {
                if (closing && event.target === event.currentTarget) onClose();
            }}>
            <span className={styles.handle} aria-hidden="true" />
            <button type="button" onClick={handleClose} aria-label="닫기" className={styles.close}>×</button>
            {children(handleClose)}
        </dialog>
    );
}
