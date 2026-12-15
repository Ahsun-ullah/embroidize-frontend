// "Stitched" line icons for the calendar tiles and quick-gift fallbacks:
// dashed strokes, like a running stitch. Decorative only.

const PATHS = {
  tree: (
    <>
      <path d='M12 3 6.5 10H9l-4 6h14l-4-6h2.5z' />
      <path d='M10.5 16v4h3v-4' />
    </>
  ),
  ornament: (
    <>
      <circle cx='12' cy='14' r='6.5' />
      <path d='M10 5.5h4v2h-4zM5.5 14h13' />
    </>
  ),
  stocking: <path d='M9 3h6v9l2.8 2.8a2.9 2.9 0 0 1-2 5H11a4.5 4.5 0 0 1-4.5-4.5c0-1.4.6-2.6 1.6-3.5L9 11zM9 6.5h6' />,
  snowflake: <path d='M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5' />,
  gift: (
    <>
      <path d='M4 8h16v4H4zM5.5 12h13v8h-13zM12 8v12' />
      <path d='M12 8c-1.5-3-5-3.5-5-1.2C7 8 9 8 12 8c3 0 5 0 5-1.2C17 4.5 13.5 5 12 8' />
    </>
  ),
  bell: (
    <>
      <path d='M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5z' />
      <path d='M10.5 19.5a1.6 1.6 0 0 0 3 0M12 4V3' />
    </>
  ),
  cane: <path d='M14.5 21V8a3.5 3.5 0 0 0-7 0' />,
  mitten: <path d='M8 21v-3l-1.2-6.5A4.5 4.5 0 0 1 15.6 10l.4 2.5 2-1.8a1.6 1.6 0 0 1 2.2 2.3L16 18v3z' />,
  wreath: (
    <>
      <circle cx='12' cy='11' r='7' />
      <circle cx='12' cy='11' r='4' />
      <path d='M10 18l-1.5 3M14 18l1.5 3' />
    </>
  ),
  star: <path d='m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z' />,
  heart: <path d='M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z' />,
};

const COLORS = { green: '#2f7a5a', red: '#c8303c', blue: '#4a7fb0', gold: '#c99a35' };

// Calendar order (day 1, day 2 …), as in the approved preview.
export const CALENDAR_ICONS = [
  ['tree', 'green'],
  ['ornament', 'red'],
  ['stocking', 'red'],
  ['snowflake', 'blue'],
  ['gift', 'green'],
  ['bell', 'gold'],
  ['cane', 'red'],
  ['mitten', 'blue'],
  ['wreath', 'green'],
  ['star', 'gold'],
  ['heart', 'red'],
];

export function StitchIcon({ name, color = 'green' }) {
  return (
    <svg
      viewBox='0 0 24 24'
      fill='none'
      stroke={COLORS[color] || color}
      strokeWidth='1.6'
      strokeDasharray='2 1.3'
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden
    >
      {PATHS[name] || PATHS.star}
    </svg>
  );
}

export function Tick() {
  return (
    <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.4' strokeLinecap='round' strokeLinejoin='round' aria-hidden>
      <path d='m5 12.5 4.5 4.5L19 7.5' />
    </svg>
  );
}
