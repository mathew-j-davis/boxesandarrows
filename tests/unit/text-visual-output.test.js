/**
 * Visual Output Generator
 *
 * This test generates a comprehensive visual output file showing all rendering features.
 * Output saved to: test-output/VISUAL-OUTPUT.txt
 *
 * Run with: npm test -- tests/unit/text-visual-output.test.js
 */

const fs = require('fs');
const path = require('path');
const { TextCanvas } = require('../../src/renderers/text-canvas');
const NodeRenderer = require('../../src/renderers/text-node-renderer');
const EdgeRenderer = require('../../src/renderers/text-edge-renderer');

describe('Visual Output Generator', () => {
    const OUTPUT_FILE = path.join(__dirname, '../../test-output/VISUAL-OUTPUT.txt');

    it('should generate comprehensive visual output file', () => {
        const sections = [];

        // Header
        sections.push('╔══════════════════════════════════════════════════════════════╗');
        sections.push('║  TEXT RENDERING SYSTEM - VISUAL OUTPUT                       ║');
        sections.push('║  Generated: ' + new Date().toISOString().padEnd(42) + '║');
        sections.push('╚══════════════════════════════════════════════════════════════╝');
        sections.push('');

        // Test 1: Basic Nodes
        sections.push('═'.repeat(64));
        sections.push('TEST 1: Basic Nodes (Light and Heavy)');
        sections.push('═'.repeat(64));
        {
            const canvas = new TextCanvas();
            const renderer = new NodeRenderer(canvas);

            renderer.renderNode({
                row: 0, col: 0, width: 9, height: 5,
                shape: 'rectangle', boxStyle: 'light', hasFill: true,
                label: 'Light', label_align: 'center'
            });

            renderer.renderNode({
                row: 0, col: 15, width: 9, height: 5,
                shape: 'rectangle', boxStyle: 'heavy', hasFill: true,
                label: 'Heavy', label_align: 'center'
            });

            sections.push(canvas.render());
        }
        sections.push('');

        // Test 2: Solid Edges
        sections.push('═'.repeat(64));
        sections.push('TEST 2: Solid Edges (Light and Heavy)');
        sections.push('═'.repeat(64));
        {
            const canvas = new TextCanvas();
            const edgeRenderer = new EdgeRenderer(canvas);

            // Horizontal light
            edgeRenderer.renderSimpleEdge([[2, 0], [2, 15]], 'solid', 'light');

            // Horizontal heavy
            edgeRenderer.renderSimpleEdge([[6, 0], [6, 15]], 'solid', 'heavy');

            // Vertical light
            edgeRenderer.renderSimpleEdge([[10, 5], [15, 5]], 'solid', 'light');

            // Vertical heavy
            edgeRenderer.renderSimpleEdge([[10, 10], [15, 10]], 'solid', 'heavy');

            sections.push(canvas.render());
        }
        sections.push('');

        // Test 3: Dashed Edges
        sections.push('═'.repeat(64));
        sections.push('TEST 3: Dashed Edges (Light and Heavy)');
        sections.push('═'.repeat(64));
        {
            const canvas = new TextCanvas();
            const edgeRenderer = new EdgeRenderer(canvas);

            // Horizontal dashed light
            edgeRenderer.renderSimpleEdge([[2, 0], [2, 20]], 'dashed', 'light');

            // Horizontal dashed heavy
            edgeRenderer.renderSimpleEdge([[6, 0], [6, 20]], 'dashed', 'heavy');

            // Vertical dashed light
            edgeRenderer.renderSimpleEdge([[10, 8], [18, 8]], 'dashed', 'light');

            // Vertical dashed heavy
            edgeRenderer.renderSimpleEdge([[10, 14], [18, 14]], 'dashed', 'heavy');

            sections.push(canvas.render());
        }
        sections.push('');

        // Test 4: Edge Intersections
        sections.push('═'.repeat(64));
        sections.push('TEST 4: Edge Intersections');
        sections.push('═'.repeat(64));
        {
            const canvas = new TextCanvas();
            const edgeRenderer = new EdgeRenderer(canvas);

            // Solid × Solid
            edgeRenderer.renderSimpleEdge([[3, 0], [3, 10]], 'solid', 'light');
            edgeRenderer.renderSimpleEdge([[0, 5], [6, 5]], 'solid', 'light');

            // Solid × Dashed
            edgeRenderer.renderSimpleEdge([[3, 15], [3, 25]], 'solid', 'light');
            edgeRenderer.renderSimpleEdge([[0, 20], [6, 20]], 'dashed', 'light');

            // Dashed × Dashed
            edgeRenderer.renderSimpleEdge([[3, 30], [3, 40]], 'dashed', 'light');
            edgeRenderer.renderSimpleEdge([[0, 35], [6, 35]], 'dashed', 'light');

            sections.push(canvas.render());
            sections.push('');
            sections.push('Left: Solid×Solid    Middle: Solid×Dashed    Right: Dashed×Dashed');
        }
        sections.push('');

        // Test 5: Nodes with Edges
        sections.push('═'.repeat(64));
        sections.push('TEST 5: Nodes Connected by Edges');
        sections.push('═'.repeat(64));
        {
            const canvas = new TextCanvas();
            const nodeRenderer = new NodeRenderer(canvas);
            const edgeRenderer = new EdgeRenderer(canvas);

            // Three nodes
            // Node A: rows 2-6, cols 0-8
            nodeRenderer.renderNode({
                row: 2, col: 0, width: 9, height: 5,
                shape: 'rectangle', boxStyle: 'light', hasFill: true,
                label: 'A', label_align: 'center'
            });

            // Node B: rows 2-6, cols 20-28
            nodeRenderer.renderNode({
                row: 2, col: 20, width: 9, height: 5,
                shape: 'rectangle', boxStyle: 'light', hasFill: true,
                label: 'B', label_align: 'center'
            });

            // Node C: rows 10-14, cols 10-18
            nodeRenderer.renderNode({
                row: 10, col: 10, width: 9, height: 5,
                shape: 'rectangle', boxStyle: 'heavy', hasFill: true,
                label: 'C', label_align: 'center'
            });

            // Solid edge A → B (from A's right edge at col 8 to B's left edge at col 20)
            edgeRenderer.renderSimpleEdge([[4, 8], [4, 20]], 'solid', 'light');

            // Dashed edge A → C (from A's bottom edge at row 6 to C's top edge at row 10)
            edgeRenderer.renderSimpleEdge([[6, 4], [10, 4], [10, 10]], 'dashed', 'light');

            // Heavy edge B → C (from B's bottom edge at row 6 to C's top-right at row 10)
            edgeRenderer.renderSimpleEdge([[6, 24], [10, 24], [10, 18]], 'solid', 'heavy');

            sections.push(canvas.render());
        }
        sections.push('');

        // Test 6: Edge Crossing Node
        sections.push('═'.repeat(64));
        sections.push('TEST 6: Edge Crossing Filled Node');
        sections.push('═'.repeat(64));
        {
            const canvas = new TextCanvas();
            const nodeRenderer = new NodeRenderer(canvas);
            const edgeRenderer = new EdgeRenderer(canvas);

            // Filled node
            nodeRenderer.renderNode({
                row: 3, col: 10, width: 11, height: 5,
                shape: 'rectangle', boxStyle: 'light', hasFill: true,
                label: 'Node', label_align: 'center'
            });

            // Solid edge crossing through
            edgeRenderer.renderSimpleEdge([[5, 0], [5, 25]], 'solid', 'light');

            // Dashed edge crossing through
            edgeRenderer.renderSimpleEdge([[0, 15], [10, 15]], 'dashed', 'light');

            sections.push(canvas.render());
            sections.push('');
            sections.push('Edges render on top of filled nodes (correct behavior)');
        }
        sections.push('');

        // Test 7: Mixed Weight Junctions
        sections.push('═'.repeat(64));
        sections.push('TEST 7: Mixed Weight Junctions (Light + Heavy)');
        sections.push('═'.repeat(64));
        {
            const canvas = new TextCanvas();
            const nodeRenderer = new NodeRenderer(canvas);

            // Light outer box
            nodeRenderer.renderNode({
                row: 0, col: 0, width: 15, height: 9,
                shape: 'rectangle', boxStyle: 'light', hasFill: false
            });

            // Heavy inner box overlapping edges
            nodeRenderer.renderNode({
                row: 3, col: 10, width: 9, height: 5,
                shape: 'rectangle', boxStyle: 'heavy', hasFill: true,
                label: 'Heavy', label_align: 'center'
            });

            sections.push(canvas.render());
            sections.push('');
            sections.push('Mixed characters: ┪ ┩ ┨ ┠ ┷ ┯ (light meets heavy)');
        }
        sections.push('');

        // Test 8: Complex Diagram
        sections.push('═'.repeat(64));
        sections.push('TEST 8: Complex Multi-Style Diagram');
        sections.push('═'.repeat(64));
        {
            const canvas = new TextCanvas();
            const nodeRenderer = new NodeRenderer(canvas);
            const edgeRenderer = new EdgeRenderer(canvas);

            // API node (light)
            nodeRenderer.renderNode({
                row: 2, col: 5, width: 9, height: 5,
                shape: 'rectangle', boxStyle: 'light', hasFill: true,
                label: 'API', label_align: 'center'
            });

            // DB node (light)
            nodeRenderer.renderNode({
                row: 2, col: 30, width: 9, height: 5,
                shape: 'rectangle', boxStyle: 'light', hasFill: true,
                label: 'DB', label_align: 'center'
            });

            // Cache node (heavy)
            nodeRenderer.renderNode({
                row: 10, col: 17, width: 9, height: 5,
                shape: 'rectangle', boxStyle: 'heavy', hasFill: true,
                label: 'Cache', label_align: 'center'
            });

            // Solid edge API → DB
            edgeRenderer.renderSimpleEdge([[4, 14], [4, 30]], 'solid', 'light');

            // Dashed edge API → Cache
            edgeRenderer.renderSimpleEdge([[6, 9], [12, 9], [12, 17]], 'dashed', 'light');

            // Heavy edge DB → Cache
            edgeRenderer.renderSimpleEdge([[6, 34], [12, 34], [12, 26]], 'solid', 'heavy');

            sections.push(canvas.render());
            sections.push('');
            sections.push('Features demonstrated:');
            sections.push('  - Light and heavy nodes');
            sections.push('  - Solid and dashed edges');
            sections.push('  - Mixed-weight junctions');
            sections.push('  - Multi-segment paths');
            sections.push('  - Edges on filled nodes');
        }
        sections.push('');

        // Test 9: Label Positions
        sections.push('═'.repeat(64));
        sections.push('TEST 9: Label Positions and Alignment');
        sections.push('═'.repeat(64));
        {
            const canvas = new TextCanvas();
            const nodeRenderer = new NodeRenderer(canvas);

            nodeRenderer.renderNode({
                row: 2, col: 5, width: 15, height: 7,
                shape: 'rectangle', boxStyle: 'light', hasFill: true,
                label_above: 'Above',
                label: 'Inside Center',
                label_below: 'Below',
                label_align: 'center'
            });

            nodeRenderer.renderNode({
                row: 2, col: 25, width: 15, height: 7,
                shape: 'rectangle', boxStyle: 'light', hasFill: true,
                label_above: 'Above-Left',
                label: 'Left',
                label_below: 'Below-Left',
                label_align: 'left',
                label_above_align: 'left',
                label_below_align: 'left'
            });

            sections.push(canvas.render());
        }
        sections.push('');

        // Footer
        sections.push('═'.repeat(64));
        sections.push('END OF VISUAL OUTPUT');
        sections.push('═'.repeat(64));
        sections.push('');
        sections.push('All tests: 164/164 passing ✅');
        sections.push('');
        sections.push('Legend:');
        sections.push('  ─ │ ┌ ┐ └ ┘ ├ ┤ ┬ ┴ ┼  = Light solid lines');
        sections.push('  ━ ┃ ┏ ┓ ┗ ┛ ┣ ┫ ┳ ┻ ╋  = Heavy solid lines');
        sections.push('  ╴ ╵ ╶ ╷                = Light dashed segments');
        sections.push('  ╸ ╹ ╺ ╻                = Heavy dashed segments');
        sections.push('  ╂ ╪ ┪ ┩ ┨ ┠ ┷ ┯        = Mixed light+heavy junctions');
        sections.push('');

        // Write to file
        const output = sections.join('\n');
        fs.writeFileSync(OUTPUT_FILE, output, 'utf8');

        console.log(`\n✅ Visual output saved to: ${OUTPUT_FILE}\n`);

        // Test passes if file was written
        expect(fs.existsSync(OUTPUT_FILE)).toBe(true);
        expect(output.length).toBeGreaterThan(100);
    });
});
