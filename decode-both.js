const fs = require('fs');
const zlib = require('zlib');

function decodeMxGraphModel(encodedXml) {
    const buffer = Buffer.from(encodedXml, 'base64');
    const inflated = zlib.inflateRawSync(buffer);
    return decodeURIComponent(inflated.toString('utf-8'));
}

function decodeStencil(stencilEncoded) {
    const urlDecoded = decodeURIComponent(stencilEncoded);
    const buffer = Buffer.from(urlDecoded, 'base64');
    const inflated = zlib.inflateRawSync(buffer);
    return inflated.toString('utf-8');
}

// Read both libraries
const original = fs.readFileSync('test-output/sample-stencils-libd.xml', 'utf-8');
const ours = fs.readFileSync('test-output/debug-01-exact-diamond-library.xml', 'utf-8');

// Extract entries
const originalMatch = original.match(/<mxlibrary>\[([\s\S]+)\]<\/mxlibrary>/);
const originalEntries = JSON.parse('[' + originalMatch[1] + ']');
const originalDiamond = originalEntries[1];

const oursMatch = ours.match(/<mxlibrary>\[([\s\S]+)\]<\/mxlibrary>/);
const oursEntries = JSON.parse('[' + oursMatch[1] + ']');
const oursDiamond = oursEntries[0];

// Decode mxGraphModels
console.log('=== DECODED mxGraphModel ===\n');
const originalModel = decodeMxGraphModel(originalDiamond.xml);
const oursModel = decodeMxGraphModel(oursDiamond.xml);

console.log('Original:\n', originalModel);
console.log('\n\nOurs:\n', oursModel);
console.log('\n\nMatch:', originalModel === oursModel ? 'YES ✓' : 'NO ✗');

// Extract and decode stencils
const originalStencilMatch = originalModel.match(/shape=stencil\(([^)]+)\)/);
const oursStencilMatch = oursModel.match(/shape=stencil\(([^)]+)\)/);

if (originalStencilMatch && oursStencilMatch) {
    console.log('\n=== DECODED STENCIL XML ===\n');
    const originalStencil = decodeStencil(originalStencilMatch[1]);
    const oursStencil = decodeStencil(oursStencilMatch[1]);
    
    console.log('Original:\n', originalStencil);
    console.log('\n\nOurs:\n', oursStencil);
    console.log('\n\nMatch:', originalStencil === oursStencil ? 'YES ✓' : 'NO ✗');
}
