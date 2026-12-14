const fs = require('fs');

const original = fs.readFileSync('test-output/sample-stencils-libd.xml', 'utf-8');
const v2 = fs.readFileSync('test-output/debug-02-minimal-encoding.xml', 'utf-8');

const originalMatch = original.match(/<mxlibrary>\[([\s\S]+)\]<\/mxlibrary>/);
const originalEntries = JSON.parse('[' + originalMatch[1] + ']');
const originalDiamond = originalEntries[1];

const v2Match = v2.match(/<mxlibrary>\[([\s\S]+)\]<\/mxlibrary>/);
const v2Entries = JSON.parse('[' + v2Match[1] + ']');
const v2Diamond = v2Entries[0];

if (originalDiamond.xml === v2Diamond.xml) {
    console.log('✓✓✓ EXACT MATCH! ✓✓✓');
    console.log('\nThe encoded xml fields are byte-for-byte identical.');
} else {
    console.log('✗ Not an exact match');
    console.log('\nFinding differences...');
    for (let i = 0; i < Math.max(originalDiamond.xml.length, v2Diamond.xml.length); i++) {
        if (originalDiamond.xml[i] !== v2Diamond.xml[i]) {
            console.log(`Difference at position ${i}:`);
            console.log(`Original: "${originalDiamond.xml.substring(i, i + 50)}"`);
            console.log(`V2:       "${v2Diamond.xml.substring(i, i + 50)}"`);
            break;
        }
    }
}
