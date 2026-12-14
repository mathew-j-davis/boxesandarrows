const zlib = require('zlib');

// Simple triangle shape
const shapeXml = `<shape name="Triangle" w="100" h="100" aspect="variable" strokewidth="inherit">
  <connections>
    <constraint x="0.5" y="0" perimeter="0" name="N"/>
    <constraint x="0" y="1" perimeter="0" name="SW"/>
    <constraint x="1" y="1" perimeter="0" name="SE"/>
  </connections>
  <background>
    <path>
      <move x="50" y="0"/>
      <line x="100" y="100"/>
      <line x="0" y="100"/>
      <close/>
    </path>
  </background>
  <foreground>
    <fillstroke/>
  </foreground>
</shape>`;

const deflated = zlib.deflateRawSync(Buffer.from(shapeXml, 'utf8'));
const base64 = deflated.toString('base64');
const encoded = encodeURIComponent(base64);

console.log(encoded);
