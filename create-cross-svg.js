// Create SVG for cross shape
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">
  <path d="M 40 0 L 60 0 L 60 40 L 100 40 L 100 60 L 60 60 L 60 100 L 40 100 L 40 60 L 0 60 L 0 40 L 40 40 Z" fill="#dae8fc" stroke="#6c8ebf" stroke-width="2"/>
</svg>`;

const base64 = Buffer.from(svg).toString('base64');
const dataUri = `data:image/svg+xml;base64,${base64}`;

console.log(dataUri);
