'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import s from './christmas.module.css';

// ─────────────────────────────────────────────────────────────────────────────
// Christmas 2026 — "stitched" decorations.
//
// Everything is drawn as embroidery: the garland wire is a running stitch, the
// bulbs and the Santa hat have stitched outlines. Christmas colours are allowed
// in these decorations ONLY (user decision 2026-12-16); buttons and text keep
// the site's black and white.
//
// Rules every part keeps:
//   - nothing covers a product image (the design image IS the product);
//   - "reduce motion" visitors get still versions;
//   - pointer-events none on anything decorative, so it never blocks a click.
// ─────────────────────────────────────────────────────────────────────────────

const RED = '#C62E3A';
const GREEN = '#1F6B4F';
const GOLD = '#E5B54B';
const BULBS = [RED, GOLD, GREEN, GOLD];
const TZ = 'America/New_York';

// ── Garland: a running-stitch wire with twinkling bulbs, under the header ──
const TILE = 80;
const TILES = 40; // 3,200px: wider than any screen; the rest is clipped.

export function Garland() {
  return (
    <div className={s.garland} aria-hidden='true'>
      <div className={s.garlandRow}>
        {Array.from({ length: TILES }, (_, i) => (
          <svg key={i} width={TILE} height='24' viewBox={`0 0 ${TILE} 24`} className={s.tile}>
            <path
              d={`M0 2 Q${TILE / 2} 16 ${TILE} 2`}
              fill='none'
              stroke='#8a8178'
              strokeWidth='1.4'
              strokeDasharray='4 3'
              strokeLinecap='round'
            />
            <g className={s.bulb} style={{ animationDelay: `${(i * 0.37) % 3}s` }}>
              <rect x={TILE / 2 - 2} y='8' width='4' height='3' rx='0.8' fill='#9a9187' />
              <ellipse cx={TILE / 2} cy='16' rx='4.4' ry='5.6' fill={BULBS[i % BULBS.length]} />
              <ellipse
                cx={TILE / 2}
                cy='16'
                rx='3'
                ry='4'
                fill='none'
                stroke='#fff'
                strokeOpacity='0.7'
                strokeWidth='0.7'
                strokeDasharray='1.2 1.2'
              />
            </g>
          </svg>
        ))}
      </div>
    </div>
  );
}

// ── Countdown badge in the header ──
const etDay = (d) => {
  const [y, m, day] = d.toLocaleDateString('en-CA', { timeZone: TZ }).split('-').map(Number);
  return Date.UTC(y, m - 1, day);
};

function badgeText(now) {
  const parts = now.toLocaleDateString('en-CA', { timeZone: TZ }).split('-').map(Number);
  const [year, month, day] = parts;
  if (month === 12 && day < 25) {
    const days = Math.round((Date.UTC(year, 11, 25) - etDay(now)) / 86400000);
    return day === 24 ? 'Christmas Eve' : `${days} days to Christmas`;
  }
  if (month === 12 && day === 25) return 'Merry Christmas!';
  if (month === 12) return 'Happy holidays';
  return 'Happy New Year';
}

export function Badge() {
  // Client-only text: the server's day and the visitor's can differ.
  const [text, setText] = useState(null);
  useEffect(() => {
    const tick = () => setText(badgeText(new Date()));
    tick();
    const t = setInterval(tick, 60 * 1000);
    return () => clearInterval(t);
  }, []);
  if (!text) return null;
  return (
    <Link href='/christmas' prefetch={false} className={s.badge}>
      <svg width='14' height='16' viewBox='0 0 14 16' aria-hidden='true'>
        <path d='M7 1 L12 9 H9.5 L13 14 H1 L4.5 9 H2 Z' fill={GREEN} stroke='#fff' strokeWidth='0.8' strokeDasharray='1.5 1' />
        <rect x='6' y='14' width='2' height='2' fill='#8a6a4a' />
        <circle cx='7' cy='1.5' r='1.3' fill={GOLD} />
      </svg>
      <span>{text}</span>
    </Link>
  );
}

// ── Santa hat on the logo (desktop wordmark and phone round logo) ──
function Hat({ className }) {
  return (
    <svg viewBox='0 0 40 34' className={className} aria-hidden='true'>
      <path d='M5 26 C8 14 16 5 27 4 C31 4 34 8 33 13 C31 10 28 10 27 12 C29 17 30 21 31 26 Z' fill={RED} />
      <path
        d='M9 23 C12 14 18 8 26 7'
        fill='none'
        stroke='#fff'
        strokeOpacity='0.55'
        strokeWidth='1'
        strokeDasharray='2 1.6'
        strokeLinecap='round'
      />
      <rect x='3' y='24' width='30' height='7' rx='3.5' fill='#fff' stroke='#d9d4cc' strokeWidth='0.8' />
      <path d='M5 27.5 H31' stroke='#cfc8bd' strokeWidth='0.8' strokeDasharray='1.6 1.4' />
      <circle cx='33.5' cy='14' r='4' fill='#fff' stroke='#d9d4cc' strokeWidth='0.8' />
    </svg>
  );
}

export function LogoHat() {
  return (
    <>
      <Hat className={`${s.hat} ${s.hatPhone}`} />
      <Hat className={`${s.hat} ${s.hatDesk}`} />
    </>
  );
}

// ── Snow: a short, light flurry over the homepage hero only ──
const SNOW_MS = 10000;
const STORE = 'emb-snow-off';

export function Snow() {
  const canvasRef = useRef(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    let off = false;
    try {
      off = localStorage.getItem(STORE) === '1';
    } catch {}
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!off && !still) setRunning(true);
  }, []);

  useEffect(() => {
    if (!running) return undefined;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return undefined;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    const size = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const count = w < 640 ? 28 : 55;
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * -h,
      r: 1.2 + Math.random() * 2.6,
      vy: 0.35 + Math.random() * 0.7,
      sway: Math.random() * Math.PI * 2,
    }));
    const start = performance.now();
    let raf = 0;
    const frame = (t) => {
      const age = t - start;
      // Fade out over the last 2 seconds instead of stopping mid-air.
      const alpha = age > SNOW_MS - 2000 ? Math.max(0, (SNOW_MS - age) / 2000) : 1;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy;
        f.sway += 0.012;
        f.x += Math.sin(f.sway) * 0.35;
        if (f.y > h + 4) {
          f.y = -4;
          f.x = Math.random() * w;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200,210,222,${0.85 * alpha})`;
        ctx.fill();
      }
      if (age < SNOW_MS) raf = requestAnimationFrame(frame);
      else setRunning(false);
    };
    raf = requestAnimationFrame(frame);
    window.addEventListener('resize', size);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', size);
      ctx.clearRect(0, 0, w, h);
    };
  }, [running]);

  const toggle = () => {
    const next = !running;
    setRunning(next);
    try {
      if (next) localStorage.removeItem(STORE);
      else localStorage.setItem(STORE, '1');
    } catch {}
  };

  return (
    <>
      <canvas ref={canvasRef} className={s.snow} aria-hidden='true' />
      <button type='button' onClick={toggle} className={s.snowBtn}>
        {running ? '❄ Snow off' : '❄ Let it snow'}
      </button>
    </>
  );
}
