export const COLOR_LIBRARY = [
  { color: 'Red', hex: '#E10600' },
  { color: 'Crimson', hex: '#DC143C' },
  { color: 'Maroon', hex: '#7B1848' },
  { color: 'Ruby', hex: '#9B111E' },
  { color: 'Pink', hex: '#E48BB6' },
  { color: 'Rose', hex: '#E8A0BF' },
  { color: 'Blush', hex: '#F4C2C2' },
  { color: 'Coral', hex: '#FF6F61' },
  { color: 'Orange', hex: '#F15A24' },
  { color: 'Peach', hex: '#FFCBA4' },
  { color: 'Amber', hex: '#FFBF00' },
  { color: 'Yellow', hex: '#F5C518' },
  { color: 'Gold', hex: '#C9A04A' },
  { color: 'Mustard', hex: '#D4A017' },
  { color: 'Lime', hex: '#A4C639' },
  { color: 'Green', hex: '#2E7D32' },
  { color: 'Olive', hex: '#708238' },
  { color: 'Mint', hex: '#98D8C8' },
  { color: 'Teal', hex: '#008080' },
  { color: 'Turquoise', hex: '#40E0D0' },
  { color: 'Sky Blue', hex: '#87CEEB' },
  { color: 'Blue', hex: '#1E5AA8' },
  { color: 'Navy', hex: '#1B2A4A' },
  { color: 'Indigo', hex: '#3F51B5' },
  { color: 'Purple', hex: '#6A1B9A' },
  { color: 'Lavender', hex: '#C4A4D6' },
  { color: 'Violet', hex: '#7F00FF' },
  { color: 'Brown', hex: '#8B5E3C' },
  { color: 'Walnut', hex: '#5C4033' },
  { color: 'Beige', hex: '#E8D5C4' },
  { color: 'Cream', hex: '#F6E7D4' },
  { color: 'Ivory', hex: '#FFFFF0' },
  { color: 'White', hex: '#FFFFFF' },
  { color: 'Silver', hex: '#C0C0C0' },
  { color: 'Grey', hex: '#808080' },
  { color: 'Black', hex: '#1A1A1A' },
];

export function mergeSwatches(...groups) {
  const map = new Map();
  groups.flat().forEach((swatch) => {
    const name = String(swatch?.color || '').trim();
    if (!name || map.has(name.toLowerCase())) return;
    map.set(name.toLowerCase(), { color: name, hex: swatch.hex || '#7B1848' });
  });
  return [...map.values()];
}
