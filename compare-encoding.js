const fs = require('fs');

// Read both libraries
const original = fs.readFileSync('test-output/sample-stencils-libd.xml', 'utf-8');
const ours = fs.readFileSync('test-output/debug-01-exact-diamond-library.xml', 'utf-8');

// Extract the diamond entry from original (second entry)
const originalMatch = original.match(/<mxlibrary>\[([\s\S]+)\]<\/mxlibrary>/);
const originalEntries = JSON.parse('[' + originalMatch[1] + ']');
const originalDiamond = originalEntries[1];

// Extract our entry
const oursMatch = ours.match(/<mxlibrary>\[([\s\S]+)\]<\/mxlibrary>/);
const oursEntries = JSON.parse('[' + oursMatch[1] + ']');
const oursDiamond = oursEntries[0];

console.log('=== COMPARISON ===\n');
console.log('Original diamond xml length:', originalDiamond.xml.length);
console.log('Our diamond xml length:', oursDiamond.xml.length);
console.log('\nOriginal xml (first 100 chars):', originalDiamond.xml.substring(0, 100));
console.log('Our xml (first 100 chars):', oursDiamond.xml.substring(0, 100));
console.log('\nOriginal xml (last 100 chars):', originalDiamond.xml.substring(originalDiamond.xml.length - 100));
console.log('Our xml (last 100 chars):', oursDiamond.xml.substring(oursDiamond.xml.length - 100));
console.log('\nMatch:', originalDiamond.xml === oursDiamond.xml ? 'YES ✓' : 'NO ✗');

if (originalDiamond.xml !== oursDiamond.xml) {
    console.log('\n=== DIFFERENCE ANALYSIS ===');
    
    // Find first difference
    for (let i = 0; i < Math.min(originalDiamond.xml.length, oursDiamond.xml.length); i++) {
        if (originalDiamond.xml[i] !== oursDiamond.xml[i]) {
            console.log(`First difference at position ${i}:`);
            console.log(`Original: "${originalDiamond.xml.substring(i, i + 50)}"`);
            console.log(`Ours: "${oursDiamond.xml.substring(i, i + 50)}"`);
            break;
        }
    }
}

console.log('\n=== OTHER FIELDS ===');
console.log('w:', originalDiamond.w, 'vs', oursDiamond.w, originalDiamond.w === oursDiamond.w ? '✓' : '✗');
console.log('h:', originalDiamond.h, 'vs', oursDiamond.h, originalDiamond.h === oursDiamond.h ? '✓' : '✗');
console.log('aspect:', originalDiamond.aspect, 'vs', oursDiamond.aspect, originalDiamond.aspect === oursDiamond.aspect ? '✓' : '✗');
console.log('title:', originalDiamond.title, 'vs', oursDiamond.title, originalDiamond.title === oursDiamond.title ? '✓' : '✗');
