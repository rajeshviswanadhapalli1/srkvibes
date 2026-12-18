import React from 'react';

export default function ZoomImage({ src, alt = '', className = '', imgClassName = '' }) {
  return (
    <div className={`zoom-frame group ${className}`}>
      {src ? <img src={src} alt={alt} className={`zoom-img ${imgClassName}`} /> : <div className={`grid h-full w-full place-items-center bg-rose-50 text-xs text-rose-900/40 ${imgClassName}`}>No image yet</div>}
    </div>
  );
}
