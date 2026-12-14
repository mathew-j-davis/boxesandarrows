const zlib = require('zlib');

const shapeXml = `<shape name="simple_cross" w="100" h="100" aspect="variable" strokewidth="inherit">
  <connections>
    <constraint x="0.5" y="0" perimeter="0" name="N"/>
    <constraint x="1" y="0.5" perimeter="0" name="E"/>
    <constraint x="0.5" y="1" perimeter="0" name="S"/>
    <constraint x="0" y="0.5" perimeter="0" name="W"/>
  </connections>
  <foreground>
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
    <fillstroke/>
  </foreground>
</shape>`;

// Deflate without header (raw deflate)
const deflated = zlib.deflateRawSync(Buffer.from(shapeXml, 'utf8'));
// Base64 encode
const base64 = deflated.toString('base64');
// URI encode
const encoded = encodeURIComponent(base64);

console.log('Encoded stencil:');
console.log(encoded);
console.log('\nFull style attribute:');
console.log(`shape=stencil(${encoded});fillColor=#dae8fc;strokeColor=#6c8ebf;`);
