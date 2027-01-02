import { useEffect, useRef, useState } from 'react';
import {
  VIDEO_CLOCK_TRACKS,
  type ClockTrackId,
  type ScreenQuadFrame,
} from './videoClockTracks';

interface LiveClockDemoVideoProps {
  trackId: ClockTrackId;
  src: string;
  poster: string;
  title: string;
}

interface BrasiliaClock {
  time: string;
  shortDate: string; // e.g. "SEX, 02 JAN"
  longDate: string;  // e.g. "Sexta-feira, 2 de janeiro"
}

function getBrasiliaClock(now = new Date()): BrasiliaClock {
  const tz = 'America/Sao_Paulo';
  const time = new Intl.DateTimeFormat('pt-BR', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);

  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: tz,
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  }).formatToParts(now);

  const wk = (parts.find((p) => p.type === 'weekday')?.value ?? '')
    .replace(/\./g, '')
    .toUpperCase();
  const day = parts.find((p) => p.type === 'day')?.value ?? '';
  const mon = (parts.find((p) => p.type === 'month')?.value ?? '')
    .replace(/\./g, '')
    .toUpperCase();
  const shortDate = `${wk}, ${day} ${mon}`;

  const rawLong = new Intl.DateTimeFormat('pt-BR', {
    timeZone: tz,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now);
  const longDate = rawLong.charAt(0).toUpperCase() + rawLong.slice(1);

  return { time, shortDate, longDate };
}

/**
 * Computes the exact CSS matrix3d() projective homography that maps
 * a (srcW x srcH) HTML overlay (transform-origin: 0 0) onto arbitrary
 * 2D destination quad corners (TL, TR, BR, BL) in container pixels.
 */
function quadToMatrix3d(
  srcW: number,
  srcH: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
): string | null {
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const sx = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const sy = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(det) < 1e-6) return null;

  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;

  const a = (x1 - x0 + g * x1) / srcW;
  const b = (x3 - x0 + h * x3) / srcH;
  const c = x0;
  const d = (y1 - y0 + g * y1) / srcW;
  const e = (y3 - y0 + h * y3) / srcH;
  const f = y0;
  const gS = g / srcW;
  const hS = h / srcH;

  return `matrix3d(${a},${d},0,${gS},${b},${e},0,${hS},0,0,1,0,${c},${f},0,1)`;
}

function sampleTrack(frames: ScreenQuadFrame[], mediaTime: number, fps: number): ScreenQuadFrame {
  const fFloat = Math.max(0, Math.min(frames.length - 1, mediaTime * fps));
  const i0 = Math.floor(fFloat);
  const i1 = Math.min(frames.length - 1, i0 + 1);
  const t = fFloat - i0;
  if (t <= 1e-4 || i0 === i1) return frames[i0];
  const a = frames[i0];
  const b = frames[i1];
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
    a[3] + (b[3] - a[3]) * t,
    a[4] + (b[4] - a[4]) * t,
    a[5] + (b[5] - a[5]) * t,
    a[6] + (b[6] - a[6]) * t,
    a[7] + (b[7] - a[7]) * t,
    a[8] + (b[8] - a[8]) * t,
    a[9] + (b[9] - a[9]) * t,
  ];
}

type VideoWithVFC = HTMLVideoElement & {
  requestVideoFrameCallback?: (
    cb: (now: DOMHighResTimeStamp, meta: { mediaTime: number }) => void,
  ) => number;
  cancelVideoFrameCallback?: (handle: number) => void;
};

export function LiveClockDemoVideo({ trackId, src, poster, title }: LiveClockDemoVideoProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const lockGroupRef = useRef<HTMLDivElement>(null);
  const statusGroupRef = useRef<HTMLDivElement>(null);

  const [clock, setClock] = useState<BrasiliaClock>(() => getBrasiliaClock());

  // Update Brasilia clock live every second (re-renders only when minute/date changes)
  useEffect(() => {
    const id = window.setInterval(() => {
      const next = getBrasiliaClock();
      setClock((prev) =>
        prev.time === next.time && prev.shortDate === next.shortDate ? prev : next,
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Auto-play on viewport intersection
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(vid);
    return () => io.disconnect();
  }, []);

  // Sub-pixel 3D perspective sync locked to the exact presented video frame
  useEffect(() => {
    const wrap = wrapRef.current;
    const vid = videoRef.current as VideoWithVFC | null;
    const overlay = overlayRef.current;
    if (!wrap || !vid || !overlay) return;

    const { fps, screenW, screenH, tracks } = VIDEO_CLOCK_TRACKS;
    const frames = tracks[trackId];

    let cw = wrap.clientWidth;
    let ch = wrap.clientHeight;
    let rafId = 0;
    let vfcId = 0;
    let disposed = false;

    const applyAtTime = (mediaTime: number) => {
      if (cw <= 0 || ch <= 0) return;
      const f = sampleTrack(frames, mediaTime, fps);
      // For NFC Tap, fade out the large lockscreen clock snappily BEFORE the Hub opens (3.05s -> 3.22s)
      // so it never overlaps the BRAVA BURGER Hub content during the Blender AgX crossfade.
      let lockAlpha = f[8];
      if (trackId === 'nfc-tap') {
        if (mediaTime >= 3.22) {
          lockAlpha = 0;
        } else if (mediaTime > 3.05) {
          const u = (mediaTime - 3.05) / 0.17;
          lockAlpha = 1 - u * u * (3 - 2 * u);
        }
      }
      const statusAlpha = f[9];

      // Hide completely when off-screen or screen is dark
      const minX = Math.min(f[0], f[2], f[4], f[6]);
      const maxX = Math.max(f[0], f[2], f[4], f[6]);
      if ((lockAlpha <= 0.004 && statusAlpha <= 0.004) || minX > 1.04 || maxX < -0.04) {
        overlay.style.opacity = '0';
        return;
      }

      const mat = quadToMatrix3d(
        screenW,
        screenH,
        f[0] * cw,
        f[1] * ch,
        f[2] * cw,
        f[3] * ch,
        f[4] * cw,
        f[5] * ch,
        f[6] * cw,
        f[7] * ch,
      );
      if (!mat) {
        overlay.style.opacity = '0';
        return;
      }

      overlay.style.opacity = '1';
      overlay.style.transform = mat;
      if (lockGroupRef.current) {
        lockGroupRef.current.style.opacity = String(lockAlpha);
      }
      if (statusGroupRef.current) {
        statusGroupRef.current.style.opacity = String(statusAlpha);
      }
    };

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) {
        cw = rect.width;
        ch = rect.height;
        applyAtTime(vid.currentTime || 0);
      }
    });
    ro.observe(wrap);

    const onSeekOrLoad = () => applyAtTime(vid.currentTime || 0);
    vid.addEventListener('loadedmetadata', onSeekOrLoad);
    vid.addEventListener('seeked', onSeekOrLoad);

    if (typeof vid.requestVideoFrameCallback === 'function') {
      const onVideoFrame = (_now: DOMHighResTimeStamp, meta: { mediaTime: number }) => {
        if (disposed) return;
        applyAtTime(meta.mediaTime);
        vfcId = vid.requestVideoFrameCallback!(onVideoFrame);
      };
      vfcId = vid.requestVideoFrameCallback(onVideoFrame);
    } else {
      const tick = () => {
        if (disposed) return;
        applyAtTime(vid.currentTime || 0);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    applyAtTime(vid.currentTime || 0);

    return () => {
      disposed = true;
      ro.disconnect();
      vid.removeEventListener('loadedmetadata', onSeekOrLoad);
      vid.removeEventListener('seeked', onSeekOrLoad);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (vfcId && typeof vid.cancelVideoFrameCallback === 'function') {
        vid.cancelVideoFrameCallback(vfcId);
      }
    };
  }, [trackId]);

  const { screenW, screenH } = VIDEO_CLOCK_TRACKS;

  return (
    <div ref={wrapRef} className="relative w-full h-full overflow-hidden select-none">
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        aria-label={title}
        muted
        loop
        playsInline
        preload="metadata"
        className="w-full h-full object-fill block"
      />

      {/* Exact 900x1950 virtual phone screen mapped via 3D perspective homography */}
      <div
        ref={overlayRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: `${screenW}px`,
          height: `${screenH}px`,
          transformOrigin: '0 0',
          pointerEvents: 'none',
          willChange: 'transform, opacity',
          fontFamily: "'Segoe UI', 'Inter', system-ui, -apple-system, sans-serif",
          WebkitFontSmoothing: 'antialiased',
        }}
      >
        {trackId === 'magsafe-charge' ? (
          <div ref={lockGroupRef} style={{ position: 'absolute', inset: 0 }}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: '246px',
                textAlign: 'center',
                fontSize: '44px',
                fontWeight: 600,
                letterSpacing: '0.03em',
                color: '#94a3b8',
                lineHeight: 1.15,
              }}
            >
              {clock.shortDate}
            </div>
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: '306px',
                textAlign: 'center',
                fontSize: '226px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                color: '#f5f2e8',
                fontVariantNumeric: 'tabular-nums',
                lineHeight: 1.04,
                textShadow: '0 0 28px rgba(245, 242, 232, 0.14)',
              }}
            >
              {clock.time}
            </div>
          </div>
        ) : (
          <>
            {/* Top-left iOS status bar time (visible on Lockscreen, Banner & Hub) */}
            <div ref={statusGroupRef} style={{ position: 'absolute', inset: 0 }}>
              <div
                style={{
                  position: 'absolute',
                  left: '65px',
                  top: '41px',
                  fontSize: '31px',
                  fontWeight: 600,
                  color: '#ffffff',
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1.1,
                }}
              >
                {clock.time}
              </div>
            </div>

            {/* Lockscreen date + big clock (fades out cleanly before Hub opens) */}
            <div ref={lockGroupRef} style={{ position: 'absolute', inset: 0 }}>
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: '318px',
                  textAlign: 'center',
                  fontSize: '38px',
                  fontWeight: 600,
                  color: 'rgba(226, 232, 240, 0.88)',
                  lineHeight: 1.2,
                }}
              >
                {clock.longDate}
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: '372px',
                  textAlign: 'center',
                  fontSize: '176px',
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  color: '#ffffff',
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1.05,
                  textShadow: '0 4px 24px rgba(0, 0, 0, 0.28)',
                }}
              >
                {clock.time}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
