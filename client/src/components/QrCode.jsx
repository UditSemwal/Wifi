import { encode } from 'uqr';

// Draws a QR code as one SVG path. Always dark on white so every app can scan it.
export function QrCode({ text, label }) {
  const { data, size } = encode(text, { border: 3 });
  let path = '';
  data.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) path += `M${x} ${y}h1v1h-1z`;
    }),
  );
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className="w-full bg-white">
      <path d={path} fill="#000" />
    </svg>
  );
}
