import { useEffect, useRef, useState, type PointerEvent } from 'react';

interface OrbitCanvasPlayerProps {
  folder: 'burger' | 'logo';
  frameCount?: number;
  sweepSeconds?: number;
  interactive?: boolean;
  onTapClick?: () => void;
  className?: string;
}

export function OrbitCanvasPlayer({
  folder,
  frameCount = 60,
  sweepSeconds = 4.6,
  interactive = true,
  onTapClick,
  className = '',
}: OrbitCanvasPlayerProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const framesRef = useRef<Array<HTMLImageElement | null>>([]);
  const loadedCountRef = useRef(0);

  // Animation state kept in refs for zero React re-renders at 60fps
  const phaseRef = useRef(0);
  const posRef = useRef(0); // 0..1
  const targetPosRef = useRef(0);
  const manualModeRef = useRef(false);
  const resumeTimerRef = useRef<number | null>(null);
  const dragRef = useRef({ active: false, startX: 0, startPos: 0, moved: false });
  const lastDrawnIdxRef = useRef(-1);

  const [ready, setReady] = useState(false);

  // Lazy preload WebP frames only when near viewport (and half stride on saveData / 2G)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    let cancelled = false;
    let startedFullLoad = false;

    framesRef.current = new Array(frameCount).fill(null);
    loadedCountRef.current = 0;
    lastDrawnIdxRef.current = -1;
    phaseRef.current = 0;
    posRef.current = 0;
    targetPosRef.current = 0;
    manualModeRef.current = false;
    setReady(false);

    const drawImageToCanvas = (img: HTMLImageElement) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (canvas.width !== img.naturalWidth || canvas.height !== img.naturalHeight) {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
      }
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      }
    };

    const loadFrame = (idx: number, mirrorToNext = false) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (cancelled) return;
        framesRef.current[idx] = img;
        loadedCountRef.current += 1;
        if (mirrorToNext && idx + 1 < frameCount && !framesRef.current[idx + 1]) {
          framesRef.current[idx + 1] = img;
        }
        if (idx === 0) {
          drawImageToCanvas(img);
          lastDrawnIdxRef.current = 0;
          setReady(true);
        }
      };
      img.src = `/suttap-media/frames/${folder}/${String(idx).padStart(2, '0')}.webp`;
    };

    // Always show crisp frame 00 first
    loadFrame(0);

    const startSequenceLoad = () => {
      if (startedFullLoad || cancelled) return;
      startedFullLoad = true;
      const conn = (
        navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }
      ).connection;
      const lightMode =
        Boolean(conn?.saveData) ||
        conn?.effectiveType === 'slow-2g' ||
        conn?.effectiveType === '2g';
      const stride = lightMode ? 2 : 1;
      for (let i = stride; i < frameCount; i += stride) {
        loadFrame(i, lightMode);
      }
    };

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          startSequenceLoad();
          preloadObserver.disconnect();
        }
      },
      { rootMargin: '250px 0px' },
    );
    preloadObserver.observe(el);

    return () => {
      cancelled = true;
      preloadObserver.disconnect();
    };
  }, [folder, frameCount]);

  // 60fps Ping-Pong with smooth sinusoidal ease-in-out at both ends + damped drag
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    let visible = true;
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(el);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTs = performance.now();
    const omega = Math.PI / Math.max(1.5, sweepSeconds); // half-period = sweepSeconds

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (!visible) return;

      if (manualModeRef.current) {
        // Buttery damped interpolation while dragging
        posRef.current += (targetPosRef.current - posRef.current) * 0.24;
      } else if (!reducedMotion && loadedCountRef.current >= 12) {
        // Sinusoidal ping-pong: smoothly slows down at both ends, reverses at exact same speed
        phaseRef.current += dt * omega;
        posRef.current = 0.5 - 0.5 * Math.cos(phaseRef.current);
        targetPosRef.current = posRef.current;
      }

      const idx = Math.max(
        0,
        Math.min(frameCount - 1, Math.round(posRef.current * (frameCount - 1))),
      );

      if (idx !== lastDrawnIdxRef.current) {
        const img = framesRef.current[idx];
        const canvas = canvasRef.current;
        if (img && canvas) {
          if (canvas.width !== img.naturalWidth || canvas.height !== img.naturalHeight) {
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            lastDrawnIdxRef.current = idx;
          }
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    };
  }, [frameCount, sweepSeconds]);

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!interactive) return;
    if (resumeTimerRef.current) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    manualModeRef.current = true;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startPos: posRef.current,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!interactive || !dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 4) dragRef.current.moved = true;
    const width = Math.max(220, e.currentTarget.clientWidth);
    const next = dragRef.current.startPos + dx / (width * 0.72);
    targetPosRef.current = Math.max(0, Math.min(1, next));
  }

  function handlePointerUp(e: PointerEvent<HTMLDivElement>) {
    if (!interactive || !dragRef.current.active) return;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (!dragRef.current.moved && onTapClick) {
      onTapClick();
    }
    // Seamlessly resume eased ping-pong from exact current angle after 1.6s
    resumeTimerRef.current = window.setTimeout(() => {
      const clamped = Math.max(0, Math.min(1, posRef.current));
      phaseRef.current = Math.acos(1 - 2 * clamped);
      manualModeRef.current = false;
    }, 1600);
  }

  return (
    <div
      ref={wrapRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className={`relative select-none touch-pan-y ${
        interactive ? 'cursor-grab active:cursor-grabbing' : ''
      } ${className}`}
      style={{
        WebkitMaskImage:
          'radial-gradient(ellipse 78% 76% at 50% 50%, #000 60%, rgba(0,0,0,0.45) 82%, transparent 100%)',
        maskImage:
          'radial-gradient(ellipse 78% 76% at 50% 50%, #000 60%, rgba(0,0,0,0.45) 82%, transparent 100%)',
      }}
    >
      <img
        src={`/suttap-media/frames/${folder}/00.webp`}
        alt={folder === 'burger' ? 'Escultura 3D Hambúrguer sobre base NFC SUT Tap' : 'Escultura 3D de Marca sobre base NFC SUT Tap'}
        decoding="async"
        className={`absolute inset-0 w-full h-full object-contain block pointer-events-none transition-opacity duration-200 ${
          ready ? 'opacity-0' : 'opacity-100'
        }`}
      />
      <canvas
        ref={canvasRef}
        className={`w-full h-full object-contain block transition-opacity duration-200 ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
