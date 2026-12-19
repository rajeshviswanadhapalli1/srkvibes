import React from 'react';
import { Link } from 'react-router-dom';

export default function Logo({ to = '/', light = false, compact = false, name = 'SRK Vibes', image = '' }) {
  return (
    <Link to={to} className={`flex items-center gap-2.5 ${light ? 'text-white' : 'text-maroon'}`}>
      <span className="grid h-10 w-10 place-items-center overflow-hidden rounded-2xl bg-current/10">
        {image ? <img className="h-10 w-10 object-cover" src={image} alt="" /> : (
          <svg viewBox="0 0 48 48" width="28" height="28" aria-hidden="true">
            <rect x="8" y="20" width="32" height="22" rx="3" fill="currentColor" />
            <rect x="6" y="16" width="36" height="8" rx="2" fill="currentColor" opacity="0.85" />
            <rect x="22" y="16" width="4" height="26" fill="#F8E4B8" />
            <path d="M24 16c-4-8-12-8-12-2 0 4 6 5 12 2 6 3 12 2 12-2 0-6-8-6-12 2z" fill="#C9A04A" />
          </svg>
        )}
      </span>
      <span className="flex flex-col leading-none">
        <strong className={`${compact ? 'text-lg' : 'whitespace-nowrap text-base sm:text-2xl'} font-display font-semibold`}>{name}</strong>
        {!compact && <em className={`mt-1 hidden text-[10px] font-sans not-italic tracking-wide sm:block ${light ? 'text-rose-100' : 'text-maroon-soft'}`}>Gift • Create • Cherish</em>}
      </span>
    </Link>
  );
}
