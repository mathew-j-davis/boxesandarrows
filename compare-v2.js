const fs = require('fs');

// Read all three
const original = fs.readFileSync('test-output/sample-stencils-libd.xml', 'utf-8');
const v1 = fs.readFileSync('test-output/debug-01-exact-diamond-library.xml', 'utf-8');
const v2 = fs.readFileSync('test-output/debug-02-minimal-encoding.xml', 'utf-8');

// Extract entries
const originalMatch = original.match(/<mxlibrary>\[([\s\S]+)\]<\/mxlibrary>/);
const originalEntries = JSON.parse('[' + originalMatch[1] + ']');
const originalDiamond = originalEntries[1];

const v1Match = v1.match(/<mxlibrary>\[([\s\S]+)\]<\/mxlibrary>/);
const v1Entries = JSON.parse('[' + v1Match[1] + ']');
const v1Diamond = v1Entries[0];

const v2Match = v2.match(/<mxlibrary>\[([\s\S]+)\]<\/mxlibrary>/);
const v2Entries = JSON.parse('[' + v2Match[1] + ']');
const v2Diamond = v2Entries[0];

console.log('Original length:', originalDiamond.xml.length);
console.log('V1 (full encoding) length:', v1Diamond.xml.length);
console.log('V2 (minimal encoding) length:', v2Diamond.xml.length);

console.log('\nOriginal == V1:', originalDiamond.xml === v1Diamond.xml ? 'YES ✓' : 'NO ✗');
console.log('Original == V2:', originalDiamond.xml === v2Diamond.xml ? 'YES ✓' : 'NO ✗');

console.log('\nFirst 150 chars:');
console.log('Original:', originalDiamond.xml.substring(0, 150));
console.log('V2:      ', v2Diamond.xml.substring(0, 150));
