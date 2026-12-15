const { parseSpacing } = require('./src/geometry/spacing-notation');

console.log('Testing spacing notation parser:\n');

const tests = [
    // Grid units
    { input: '1', expectedValue: 1.0, expectedUnit: 'grid', scale: 10, expectedChars: 10 },
    { input: '0 2:5', expectedValue: 0.4, expectedUnit: 'grid', scale: 10, expectedChars: 4 },
    { input: '1 2:4', expectedValue: 1.5, expectedUnit: 'grid', scale: 10, expectedChars: 15 },
    { input: '0 3:10', expectedValue: 0.3, expectedUnit: 'grid', scale: 10, expectedChars: 3 },
    { input: '1 1:2', expectedValue: 1.5, expectedUnit: 'grid', scale: 5, expectedChars: 7.5 },
    { input: 0.5, expectedValue: 0.5, expectedUnit: 'grid', scale: 10, expectedChars: 5 },

    // Explicit characters
    { input: '2c', expectedValue: 2, expectedUnit: 'char', scale: 10, expectedChars: 2 },
    { input: '4c', expectedValue: 4, expectedUnit: 'char', scale: 10, expectedChars: 4 },
    { input: '10c', expectedValue: 10, expectedUnit: 'char', scale: 100, expectedChars: 10 },
];

tests.forEach(test => {
    try {
        const result = parseSpacing(test.input);
        const chars = result.toCharacters(test.scale);

        const passValue = Math.abs(result.value - test.expectedValue) < 0.0001;
        const passUnit = result.unit === test.expectedUnit;
        const passChars = Math.abs(chars - test.expectedChars) < 0.0001;
        const pass = passValue && passUnit && passChars;

        console.log(`${pass ? '✓' : '✗'} Input: "${test.input}"`);
        console.log(`  Value: ${result.value} (expected ${test.expectedValue})`);
        console.log(`  Unit: ${result.unit} (expected ${test.expectedUnit})`);
        console.log(`  Characters (scale=${test.scale}): ${chars} (expected ${test.expectedChars})`);
        console.log(`  IsExplicit: ${result.isExplicit()}`);
        console.log(`  ToString: ${result.toString()}`);
        console.log();
    } catch (error) {
        console.log(`✗ Input: "${test.input}"`);
        console.log(`  ERROR: ${error.message}`);
        console.log();
    }
});

console.log('\nTesting invalid inputs:\n');

const invalidTests = [
    '2x',      // Invalid suffix
    '1 2',     // Missing colon in fraction
    'abc',     // Not a number
    '1 2:0',   // Zero denominator
];

invalidTests.forEach(input => {
    try {
        parseSpacing(input);
        console.log(`✗ "${input}" - Should have thrown error but didn't`);
    } catch (error) {
        console.log(`✓ "${input}" - Correctly rejected: ${error.message}`);
    }
});
