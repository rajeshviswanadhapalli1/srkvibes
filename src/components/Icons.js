import React from 'react';

const paths = {
  search: 'M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm10 2-5.2-5.2',
  heart: 'M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z',
  cart: 'M6 6h15l-1.5 9h-12z M6 6 5 3H2 M9 20a1 1 0 1 0 0.01 0 M18 20a1 1 0 1 0 0.01 0',
  user: 'M12 12a4 4 0 1 0-0.01-8 4 4 0 0 0 .01 8z M4 20c1.5-3 4-4.5 8-4.5S18.5 17 20 20',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z M10 19a2 2 0 0 0 4 0',
  box: 'M3 8l9-5 9 5-9 5z M3 8v8l9 5 9-5V8 M12 13v8',
  bag: 'M6 8h12l-1 12H7z M9 8V7a3 3 0 0 1 6 0v1',
  users: 'M8 12a3 3 0 1 0-0.01-6A3 3 0 0 0 8 12z M16 11a2.5 2.5 0 1 0-0.01-5A2.5 2.5 0 0 0 16 11z M3 19c.8-2.4 2.6-3.5 5-3.5s4.2 1.1 5 3.5 M13 15.6c1.2-.4 2.4-.5 3.5-.2 1.6.4 2.7 1.5 3.5 3.6',
  rupee: 'M7 5h10 M7 9h10 M7 5c4 0 6 1.2 6 4s-2 4-6 4l8 6',
  plus: 'M12 5v14 M5 12h14',
  edit: 'M4 20h4l11-11-4-4L4 16z M13 7l4 4',
  trash: 'M5 7h14 M9 7V5h6v2 M8 7l1 13h6l1-13',
  eye: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  menu: 'M4 7h16 M4 12h16 M4 17h16',
  close: 'M6 6l12 12 M18 6 6 18',
  check: 'M5 12l5 5 9-10',
  star: 'M12 3l2.4 5.4 5.8.6-4.4 3.8 1.3 5.7L12 15.8 6.9 18.5l1.3-5.7L3.8 9l5.8-.6z',
  share: 'M15 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M6 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M15 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M8.2 12.2l5.2 3 M13.4 8.6l-5.1 2.6',
  whatsapp: 'M12 21a9 9 0 1 1 7.5-4l1.5 4-4.2-1.2A9 9 0 0 1 12 21z M9 10c.3 2 2.2 3.8 4.2 4.2',
  home: 'M4 11l8-7 8 7v9H4z M10 20v-6h4v6',
  grid: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  truck: 'M3 7h11v9H3z M14 10h4l3 3v3h-7z M7 18a1.5 1.5 0 1 0 .01 0 M17 18a1.5 1.5 0 1 0 .01 0',
  tag: 'M3 12l9-9h6v6l-9 9z M16 8h.01',
  image: 'M4 6h16v12H4z M8 14l2.5-3 2 2.2L16 9l4 5 M8 10h.01',
  chart: 'M4 19V5 M4 19h16 M8 15v4 M12 10v9 M16 12v7',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M12 3v2 M12 19v2 M3 12h2 M19 12h2 M5.6 5.6l1.5 1.5 M16.9 16.9l1.5 1.5 M18.4 5.6l-1.5 1.5 M7.1 16.9l-1.5 1.5',
  logout: 'M10 7V5h10v14H10v-2 M4 12h10 M11 9l3 3-3 3',
  barcode: 'M4 5v14 M7 5v14 M10 5v14 M12 5v14 M15 5v14 M18 5v14 M20 5v14',
  receipt: 'M7 3h10v18l-2-1.5L13 21l-2-1.5L9 21l-2-1.5L5 21V3h2z M9 8h6 M9 12h6',
  scan: 'M5 8V5h3 M16 5h3v3 M19 16v3h-3 M8 19H5v-3 M4 12h16',
  wallet: 'M4 8h16v11H4z M4 8l2-3h12l2 3 M16 13h4',
  lock: 'M8 10V8a4 4 0 0 1 8 0v2 M6 10h12v10H6z',
  phone: 'M7 3h4l1 4-2 1a12 12 0 0 0 6 6l1-2 4 1v4a2 2 0 0 1-2 2A16 16 0 0 1 5 7a2 2 0 0 1 2-2z',
  mail: 'M3 6h18v12H3z M3 7l9 7 9-7',
  pin: 'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
};

export default function Icon({ name, size = 18 }) {
  const d = paths[name] || paths.box;
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
