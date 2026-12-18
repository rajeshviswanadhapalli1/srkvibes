import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

export default function BarcodeSvg({ value, height = 46, width = 1.6, fontSize = 12, displayValue = true }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current || !value) return;
    try {
      JsBarcode(ref.current, String(value), {
        format: 'CODE128',
        displayValue,
        font: 'Poppins, sans-serif',
        fontSize,
        textMargin: 4,
        height,
        width,
        margin: 0,
        background: 'transparent',
        lineColor: '#3a2433',
      });
    } catch {
      ref.current.innerHTML = '';
    }
  }, [value, height, width, fontSize, displayValue]);

  return <svg ref={ref} className="barcode-svg" role="img" aria-label={`Barcode ${value}`} />;
}
