/**
 * Comprehensive Spacing Tests
 *
 * Demonstrates:
 * - Node padding (internal spacing + nesting)
 * - Grid padding (spacing between grid positions)
 * - Multiple layers of nesting
 * - Edges connecting padded nodes
 * - Connection point adjustments
 */

const fs = require('fs');
const path = require('path');
const { TextCanvas } = require('../../src/renderers/text-canvas');
const NodeRenderer = require('../../src/renderers/text-node-renderer');
const EdgeRenderer = require('../../src/renderers/text-edge-renderer');

describe('Comprehensive Spacing Demonstrations', () => {
    const OUTPUT_FILE = path.join(__dirname, '../../test-output/SPACING-DEMO.txt');

    it('should demonstrate all spacing features', () => {
        const sections = [];

        // Header
        sections.push('╔══════════════════════════════════════════════════════════════╗');
        sections.push('║  SPACING SYSTEM DEMONSTRATION                                ║');
        sections.push('║  Node Padding + Grid Padding + Nesting + Edges              ║');
        sections.push('╚══════════════════════════════════════════════════════════════╝');
        sections.push('');

        // Test 1: Three-Layer Nesting (Matryoshka)
        sections.push('═'.repeat(64));
        sections.push('TEST 1: Three-Layer Nesting (Same Position, Different Padding)');
        sections.push('═'.repeat(64));
        {
            const canvas = new TextCanvas();
            const renderer = new NodeRenderer(canvas);

            // System boundary (outermost)
            renderer.renderNode({
                row: 5,
                col: 10,
                width: 20,
                height: 8,
                padding: 3,
                shape: 'rectangle',
                boxStyle: 'heavy',
                hasFill: false,
                label: 'System'
            });

            // API Layer (middle)
            renderer.renderNode({
                row: 5,
                col: 10,
                width: 20,
                height: 8,
                padding: 1.5,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: false,
                label: 'API Layer'
            });

            // Service (innermost)
            renderer.renderNode({
                row: 5,
                col: 10,
                width: 20,
                height: 8,
                padding: 0,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: true,
                label: 'UserService'
            });

            sections.push(canvas.render());
            sections.push('');
            sections.push('All three nodes at row=5, col=10, width=20, height=8');
            sections.push('Nesting created by padding: 3, 1.5, 0');
        }
        sections.push('');

        // Test 2: Multiple Nested Systems with Grid Padding
        sections.push('═'.repeat(64));
        sections.push('TEST 2: Multiple Nested Systems with Grid Padding');
        sections.push('═'.repeat(64));
        {
            const canvas = new TextCanvas();
            const nodeRenderer = new NodeRenderer(canvas);

            // Use grid padding for spacing between systems
            const edgeRenderer = new EdgeRenderer(canvas, {
                unitWidth: 8,
                unitHeight: 4,
                grid: {
                    padding: {
                        horizontal: 3,
                        vertical: 2
                    }
                }
            });

            // Backend System (left)
            nodeRenderer.renderNode({
                row: 2, col: 5,
                width: 15, height: 10,
                padding: 2,
                shape: 'rectangle',
                boxStyle: 'heavy',
                hasFill: false,
                label: 'Backend'
            });

            nodeRenderer.renderNode({
                row: 2, col: 5,
                width: 15, height: 10,
                padding: 0,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: true,
                label: 'API'
            });

            // Database System (middle)
            nodeRenderer.renderNode({
                row: 2, col: 28,
                width: 12, height: 10,
                padding: 1,
                shape: 'rectangle',
                boxStyle: 'heavy',
                hasFill: false,
                label: 'DB Cluster'
            });

            nodeRenderer.renderNode({
                row: 2, col: 28,
                width: 12, height: 10,
                padding: 0,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: true,
                label: 'Primary'
            });

            // Cache System (right)
            nodeRenderer.renderNode({
                row: 2, col: 48,
                width: 10, height: 10,
                padding: 1,
                shape: 'rectangle',
                boxStyle: 'heavy',
                hasFill: false,
                label: 'Cache'
            });

            nodeRenderer.renderNode({
                row: 2, col: 48,
                width: 10, height: 10,
                padding: 0,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: true,
                label: 'Redis'
            });

            // Edges connecting systems (at their padded borders)
            edgeRenderer.renderSimpleEdge([[7, 19], [7, 27]], 'solid', 'light');  // Backend → DB
            edgeRenderer.renderSimpleEdge([[7, 41], [7, 47]], 'dashed', 'light'); // DB → Cache

            sections.push(canvas.render());
            sections.push('');
            sections.push('Grid padding: horizontal=3, vertical=2');
            sections.push('Each system has 2 layers: outer (padding=1-2) + inner (padding=0)');
            sections.push('Edges connect to padded borders');
        }
        sections.push('');

        // Test 3: Deep Nesting (4 layers)
        sections.push('═'.repeat(64));
        sections.push('TEST 3: Four-Layer Deep Nesting');
        sections.push('═'.repeat(64));
        {
            const canvas = new TextCanvas();
            const renderer = new NodeRenderer(canvas);

            // Level 1: Infrastructure (outermost)
            renderer.renderNode({
                row: 5, col: 10,
                width: 30, height: 12,
                padding: 4,
                shape: 'rectangle',
                boxStyle: 'heavy',
                hasFill: false,
                label: 'Infrastructure'
            });

            // Level 2: Platform
            renderer.renderNode({
                row: 5, col: 10,
                width: 30, height: 12,
                padding: 3,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: false,
                label: 'Platform'
            });

            // Level 3: Application
            renderer.renderNode({
                row: 5, col: 10,
                width: 30, height: 12,
                padding: 1.5,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: false,
                label: 'Application'
            });

            // Level 4: Service (innermost)
            renderer.renderNode({
                row: 5, col: 10,
                width: 30, height: 12,
                padding: 0,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: true,
                label: 'OrderService'
            });

            sections.push(canvas.render());
            sections.push('');
            sections.push('Four layers at same position (5, 10)');
            sections.push('Padding: 4 → 3 → 1.5 → 0 creates nested appearance');
        }
        sections.push('');

        // Test 4: Microservices Architecture (10+ nodes)
        sections.push('═'.repeat(64));
        sections.push('TEST 4: Microservices Architecture (10+ Nodes)');
        sections.push('═'.repeat(64));
        {
            const canvas = new TextCanvas();
            const nodeRenderer = new NodeRenderer(canvas);
            const edgeRenderer = new EdgeRenderer(canvas, {
                unitWidth: 8,
                unitHeight: 4,
                grid: {
                    padding: {
                        horizontal: 2,
                        vertical: 1
                    }
                }
            });

            // Frontend System
            nodeRenderer.renderNode({
                row: 2, col: 5,
                width: 12, height: 6,
                padding: 1.5,
                shape: 'rectangle',
                boxStyle: 'heavy',
                hasFill: false,
                label_above: 'Frontend',
                label_above_align: 'center'
            });

            nodeRenderer.renderNode({
                row: 2, col: 5,
                width: 12, height: 6,
                padding: 0,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: true,
                label: 'Web App'
            });

            // API Gateway
            nodeRenderer.renderNode({
                row: 2, col: 22,
                width: 10, height: 6,
                padding: 0.5,
                shape: 'rectangle',
                boxStyle: 'heavy',
                hasFill: true,
                label: 'Gateway'
            });

            // Backend Services (3 services in a group)
            nodeRenderer.renderNode({
                row: 10, col: 5,
                width: 32, height: 12,
                padding: 2,
                shape: 'rectangle',
                boxStyle: 'heavy',
                hasFill: false,
                label_above: 'Backend Services',
                label_above_align: 'center'
            });

            // User Service
            nodeRenderer.renderNode({
                row: 12, col: 7,
                width: 8, height: 6,
                padding: 1,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: false
            });
            nodeRenderer.renderNode({
                row: 12, col: 7,
                width: 8, height: 6,
                padding: 0,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: true,
                label: 'User'
            });

            // Order Service
            nodeRenderer.renderNode({
                row: 12, col: 18,
                width: 8, height: 6,
                padding: 1,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: false
            });
            nodeRenderer.renderNode({
                row: 12, col: 18,
                width: 8, height: 6,
                padding: 0,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: true,
                label: 'Order'
            });

            // Payment Service
            nodeRenderer.renderNode({
                row: 12, col: 29,
                width: 8, height: 6,
                padding: 1,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: false
            });
            nodeRenderer.renderNode({
                row: 12, col: 29,
                width: 8, height: 6,
                padding: 0,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: true,
                label: 'Payment'
            });

            // Data Layer
            nodeRenderer.renderNode({
                row: 24, col: 10,
                width: 10, height: 6,
                padding: 1,
                shape: 'rectangle',
                boxStyle: 'heavy',
                hasFill: false,
                label_above: 'Database',
                label_above_align: 'center'
            });
            nodeRenderer.renderNode({
                row: 24, col: 10,
                width: 10, height: 6,
                padding: 0,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: true,
                label: 'Postgres'
            });

            // Cache
            nodeRenderer.renderNode({
                row: 24, col: 25,
                width: 10, height: 6,
                padding: 1,
                shape: 'rectangle',
                boxStyle: 'heavy',
                hasFill: false,
                label_above: 'Cache',
                label_above_align: 'center'
            });
            nodeRenderer.renderNode({
                row: 24, col: 25,
                width: 10, height: 6,
                padding: 0,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: true,
                label: 'Redis'
            });

            // Edges (connecting padded nodes)
            edgeRenderer.renderSimpleEdge([[5, 17], [5, 21]], 'solid', 'light');   // Frontend → Gateway
            edgeRenderer.renderSimpleEdge([[8, 27], [15, 27], [15, 15]], 'solid', 'light');  // Gateway → Order
            edgeRenderer.renderSimpleEdge([[18, 11], [27, 11], [27, 15]], 'solid', 'light'); // User → DB
            edgeRenderer.renderSimpleEdge([[18, 22], [27, 22], [27, 20]], 'solid', 'light'); // Order → DB
            edgeRenderer.renderSimpleEdge([[18, 33], [27, 33], [27, 30]], 'dashed', 'light'); // Payment → Cache

            sections.push(canvas.render());
            sections.push('');
            sections.push('10+ nodes with 2-3 layers of nesting each');
            sections.push('Grid padding creates space between systems');
            sections.push('Edges connect to outer (padded) borders');
        }
        sections.push('');

        // Footer
        sections.push('═'.repeat(64));
        sections.push('SPACING FEATURES DEMONSTRATED');
        sections.push('═'.repeat(64));
        sections.push('');
        sections.push('1. Node Padding:');
        sections.push('   - padding=0: Base size');
        sections.push('   - padding>0: Expands symmetrically around center');
        sections.push('   - Multiple nodes at same position with different padding = nesting');
        sections.push('');
        sections.push('2. Grid Padding:');
        sections.push('   - config.grid.padding.horizontal: Space between columns');
        sections.push('   - config.grid.padding.vertical: Space between rows');
        sections.push('   - Creates regular spacing between grid positions');
        sections.push('');
        sections.push('3. Connection Points:');
        sections.push('   - Edges connect to outer (padded) border');
        sections.push('   - Automatically adjust for node padding');
        sections.push('');
        sections.push('4. Labels:');
        sections.push('   - label_above/below: Outside padded border');
        sections.push('   - label (inside): Centered in content area');
        sections.push('');

        // Write to file
        const output = sections.join('\n');
        fs.writeFileSync(OUTPUT_FILE, output, 'utf8');

        console.log(`\n✅ Spacing demonstration saved to: ${OUTPUT_FILE}\n`);

        // Test passes if file was written
        expect(fs.existsSync(OUTPUT_FILE)).toBe(true);
        expect(output.length).toBeGreaterThan(100);
    });
});
