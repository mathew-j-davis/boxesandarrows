const zlib = require('zlib');

// Match ticket example structure - no fillstroke in background
const shapeXml = `<shape name="simple_cross" w="100" h="100" aspect="variable" strokewidth="inherit">
  <connections>
    <constraint x="0.5" y="0" perimeter="0"/>
    <constraint x="1" y="0.5" perimeter="0"/>
    <constraint x="0.5" y="1" perimeter="0"/>
    <constraint x="0" y="0.5" perimeter="0"/>
  </connections>
  <background>
    <path>
      <move x="40" y="0"/>
      <line x="60" y="0"/>
      <line x="60" y="40"/>
      <line x="100" y="40"/>
      <line x="100" y="60"/>
      <line x="60" y="60"/>
      <line x="60" y="100"/>
      <line x="40" y="100"/>
      <line x="40" y="60"/>
      <line x="0" y="60"/>
      <line x="0" y="40"/>
      <line x="40" y="40"/>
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
