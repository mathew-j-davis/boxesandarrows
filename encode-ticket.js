const zlib = require('zlib');

// Exact ticket shape from wiki
const shapeXml = `<shape name="Ticket" w="100" h="50" aspect="variable" strokewidth="inherit">
  <connections>
    <constraint x="0" y="0.5" perimeter="0" name="W"/>
    <constraint x="1" y="0.5" perimeter="0" name="E"/>
  </connections>
  <background>
    <path>
      <move x="0" y="0"/>
      <line x="100" y="0"/>
      <line x="100" y="18"/>
      <arc rx="7" ry="7" x-axis-rotation="0" large-arc-flag="0" sweep-flag="0" x="100" y="32"/>
      <line x="100" y="50"/>
      <line x="0" y="50"/>
      <line x="0" y="32"/>
      <arc rx="7" ry="7" x-axis-rotation="0" large-arc-flag="0" sweep-flag="0" x="0" y="18"/>
      <close/>
    </path>
  </background>
  <foreground>
    <fillstroke/>
    <dashed dashed="1"/>
    <path>
      <move x="25" y="0"/>
      <line x="25" y="50"/>
    </path>
    <stroke/>
  </foreground>
</shape>`;

const deflated = zlib.deflateRawSync(Buffer.from(shapeXml, 'utf8'));
const base64 = deflated.toString('base64');
const encoded = encodeURIComponent(base64);

console.log(encoded);
