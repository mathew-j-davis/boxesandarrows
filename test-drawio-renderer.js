#!/usr/bin/env node
/**
 * Test script for Draw.io Renderer
 *
 * Creates a simple test diagram with various shapes and colors
 * to verify the drawio renderer works correctly.
 */

const fs = require('fs');
const path = require('path');

// Create test data files
const testDir = 'output/drawio-test';
if (!fs.existsSync(testDir)) {
    fs.mkdirSync(testDir, { recursive: true });
}

// Create nodes.csv with various shapes and colors
const nodesCSV = `name,label,x,y,w,h,shape,fill_color
api,API Gateway,2,2,20,10,rectangle,#dae8fc
lambda,Lambda,30,2,20,10,rectangle,#fff2cc
db,Database,2,20,20,15,cylinder,#f8cecc
cache,Cache,30,20,15,15,ellipse,#e1d5e7
queue,Queue,50,10,15,10,parallelogram,#d5e8d4
decision,Decision?,15,35,15,10,diamond,#ffe6cc`;

const nodesPath = path.join(testDir, 'nodes.csv');
fs.writeFileSync(nodesPath, nodesCSV);

// Create edges.csv
const edgesCSV = `from,to,label
api,lambda,invoke
lambda,db,read
lambda,cache,check
queue,lambda,trigger
lambda,queue,publish
db,decision,`;

const edgesPath = path.join(testDir, 'edges.csv');
fs.writeFileSync(edgesPath, edgesCSV);

console.log('📝 Created test files:');
console.log(`   ${nodesPath}`);
console.log(`   ${edgesPath}`);
console.log('');
console.log('🚀 Running draw.io renderer...');
console.log('');

// Run the renderer
const { execSync } = require('child_process');

try {
    const output = execSync(
        `node src/index.js -n ${nodesPath} -e ${edgesPath} -o ${testDir}/diagram -r drawio --verbose`,
        { encoding: 'utf8', cwd: __dirname }
    );

    console.log(output);

    // Check the file
    const drawioPath = path.join(testDir, 'diagram.drawio');
    if (fs.existsSync(drawioPath)) {
        const stats = fs.statSync(drawioPath);
        console.log('');
        console.log('✅ Success!');
        console.log(`   File created: ${drawioPath}`);
        console.log(`   Size: ${stats.size} bytes`);
        console.log('');
        console.log('📂 To test:');
        console.log('   1. Download draw.io desktop: https://github.com/jgraph/drawio-desktop/releases');
        console.log(`   2. Open: ${drawioPath}`);
        console.log('   3. Verify:');
        console.log('      • Nodes positioned correctly');
        console.log('      • Shapes match (rectangle, cylinder, ellipse, diamond, parallelogram)');
        console.log('      • Colors match specification');
        console.log('      • Edges connect correctly');
        console.log('      • Labels display correctly');
        console.log('');
        console.log('🎨 Test shapes and colors:');
        console.log('   • API Gateway: blue rectangle (#dae8fc)');
        console.log('   • Lambda: yellow rectangle (#fff2cc)');
        console.log('   • Database: pink cylinder (#f8cecc)');
        console.log('   • Cache: purple ellipse (#e1d5e7)');
        console.log('   • Queue: green parallelogram (#d5e8d4)');
        console.log('   • Decision: orange diamond (#ffe6cc)');
    } else {
        console.error('❌ File not created');
        process.exit(1);
    }
} catch (error) {
    console.error('❌ Error running renderer:');
    console.error(error.message);
    if (error.stdout) {
        console.log('\nStdout:', error.stdout.toString());
    }
    if (error.stderr) {
        console.error('\nStderr:', error.stderr.toString());
    }
    process.exit(1);
}
