import { useEffect, useState } from 'react';
import { worldState } from '../state/experienceStore';

export function CustomCursor({ disabled }: { disabled: boolean }) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (disabled || typeof window === 'undefined') {
      setEnabled(false);
      document.body.classList.remove('has-custom-cursor');
      return;
    }
    const finePointer = window.matchMedia('(any-pointer: fine)').matches;
    if (!finePointer) return;

    let activeByInput = window.matchMedia('(pointer: fine)').matches;
    setEnabled(activeByInput);
    if (activeByInput) document.body.classList.add('has-custom-cursor');

    let dotEl: HTMLDivElement | null = document.querySelector('.ace-cursor-dot');
    let ringEl: HTMLDivElement | null = document.querySelector('.ace-cursor-ring');

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let domInteractive = false;
    let lastActive = false;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        if (activeByInput) {
          activeByInput = false;
          setEnabled(false);
          document.body.classList.remove('has-custom-cursor');
        }
        return;
      }
      if (!activeByInput) {
        activeByInput = true;
        setEnabled(true);
        document.body.classList.add('has-custom-cursor');
      }
      mx = e.clientX;
      my = e.clientY;
    };

    const onOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      domInteractive = Boolean(target?.closest('a, button'));
    };

    let lastMx = -1;
    let lastMy = -1;
    let lastRx = -1;
    let lastRy = -1;

    const tick = () => {
      dotEl = dotEl ?? document.querySelector('.ace-cursor-dot');
      ringEl = ringEl ?? document.querySelector('.ace-cursor-ring');
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      if (dotEl && (Math.abs(mx - lastMx) > 0.2 || Math.abs(my - lastMy) > 0.2)) {
        lastMx = mx;
        lastMy = my;
        dotEl.style.transform = `translate3d(${mx}px, ${my}px, 0) rotate(45deg)`;
      }
      if (ringEl && (Math.abs(rx - lastRx) > 0.2 || Math.abs(ry - lastRy) > 0.2)) {
        lastRx = rx;
        lastRy = ry;
        ringEl.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) rotate(45deg)`;
      }
      const nextActive = domInteractive || worldState.cardHovered;
      if (ringEl && nextActive !== lastActive) {
        lastActive = nextActive;
        ringEl.classList.toggle('is-active', nextActive);
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerover', onOver, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerover', onOver);
      document.body.classList.remove('has-custom-cursor');
    };
  }, [disabled]);

  if (!enabled) return null;
  return (
    <>
      <div className="ace-cursor-ring" aria-hidden="true" />
      <div className="ace-cursor-dot" aria-hidden="true" />
    </>
  );
}
