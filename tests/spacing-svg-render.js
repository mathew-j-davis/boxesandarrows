/**
 * Render spacing demonstration YAML files to SVG using the CLI
 */

const { execSync } = require('child_process');
const path = require('path');

function renderDiagram(nodeFile, styleFile, outputName) {
    console.log(`\nRendering ${path.basename(nodeFile)}...`);

    try {
        const command = `node src/index.js -n ${nodeFile} -s ${styleFile} -r svg -o ${outputName}`;
        execSync(command, {
            cwd: path.join(__dirname, '..'),
            stdio: 'inherit'
        });
        console.log(`✅ Rendered successfully`);
        return true;
    } catch (error) {
        console.error(`❌ Error rendering ${nodeFile}`);
        return false;
    }
}

async function main() {
    console.log('═══════════════════════════════════════════');
    console.log('  SVG Spacing Demonstrations');
    console.log('═══════════════════════════════════════════\n');

    const examples = [
        {
            nodes: 'examples/spacing-nesting-svg.yaml',
            style: 'examples/spacing-nesting-style.json',
            output: 'test-output/spacing-nesting-svg'
        },
        {
            nodes: 'examples/spacing-microservices-svg.yaml',
            style: 'examples/spacing-microservices-style.json',
            output: 'test-output/spacing-microservices-svg'
        }
    ];

    let successCount = 0;
    for (const example of examples) {
        const success = renderDiagram(example.nodes, example.style, example.output);
        if (success) successCount++;
    }

    console.log('\n═══════════════════════════════════════════');
    console.log(`  Rendered ${successCount}/${examples.length} diagrams`);
    console.log('═══════════════════════════════════════════\n');

    console.log('Output files:');
    console.log(`  - test-output/spacing-nesting-svg.svg`);
    console.log(`  - test-output/spacing-microservices-svg.svg`);
    console.log('');
}

// Run if executed directly
if (require.main === module) {
    main().catch(console.error);
}

module.exports = { renderDiagram };
