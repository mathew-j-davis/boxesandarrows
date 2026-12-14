/**
 * Test ShapeExecutor with stacked-boxes shape
 */

const ShapeExecutor = require('./src/renderers/shape-executor');

console.log('='.repeat(80));
console.log('Testing ShapeExecutor with stacked-boxes.js');
console.log('='.repeat(80));

// Test 1: 3 boxes
console.log('\n--- Test 1: 3 boxes ---\n');
ShapeExecutor.test('custom-shapes-js/stacked-boxes.js', { count: 3, spacing: 0.1 });

// Test 2: 5 boxes
console.log('\n--- Test 2: 5 boxes ---\n');
ShapeExecutor.test('custom-shapes-js/stacked-boxes.js', { count: 5, spacing: 0.05 });

// Test 3: 2 boxes
console.log('\n--- Test 3: 2 boxes ---\n');
ShapeExecutor.test('custom-shapes-js/stacked-boxes.js', { count: 2, spacing: 0.2 });

console.log('\n' + '='.repeat(80));
console.log('Done!');
console.log('='.repeat(80));
