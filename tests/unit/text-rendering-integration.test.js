/**
 * Integration tests for text rendering
 * Tests complete diagrams with multiple nodes, edges, and layering
 */

const { TextCanvas } = require('../../src/renderers/text-canvas');
const NodeRenderer = require('../../src/renderers/text-node-renderer');
const { BoxFlags } = require('../../src/renderers/text-box-drawing');

describe('Text Rendering Integration', () => {
    let canvas;
    let renderer;

    beforeEach(() => {
        canvas = new TextCanvas();
        renderer = new NodeRenderer(canvas);
    });

    describe('Complete Layering: Boundary → Fill → Edge → Label', () => {
        it('should render edge through unfilled node interior', () => {
            // Real node with actual interior
            const node = {
                row: 0,
                col: 0,
                width: 11,
                height: 5,
                shape: 'rectangle',
                hasFill: false,
                label: 'Service',
                label_align: 'center'
            };

            // Render node boundary first
            renderer.renderNodeBoundary(node);

            // Add horizontal edge through middle
            for (let c = 0; c < 15; c++) {
                canvas.addFlags(2, c, BoxFlags.HORIZONTAL);
            }

            // Add node interior fill (should not clear because hasFill=false)
            renderer.clearNodeInterior(node);

            // Add label last
            renderer.renderLabels(node);

            const output = canvas.render();

            // Edge should show through, label should overlay part of edge
            expect(output).toContain('│');  // Vertical edges
            expect(output).toContain('─');  // Horizontal edge showing through
            expect(output).toContain('Service');  // Label
        });

        it('should block edge from showing through filled node interior', () => {
            // Real node with actual interior
            const node = {
                row: 0,
                col: 5,
                width: 11,
                height: 5,
                shape: 'rectangle',
                hasFill: true,
                label: 'DB',
                label_align: 'center'
            };

            // Add horizontal edge FIRST (before node)
            for (let c = 0; c < 20; c++) {
                canvas.addFlags(2, c, BoxFlags.HORIZONTAL);
            }

            // Render node (will clear interior)
            renderer.renderNode(node);

            const output = canvas.render();
            const lines = output.split('\n');

            // Line 2 (middle) should have edge before node, T-junction at boundaries, cleared inside, label
            expect(lines[2]).toMatch(/^─+├.+┤─+$/);  // Edge-T-junction-content-T-junction-edge pattern
            expect(lines[2]).toContain('DB');  // Label visible
        });

        it('should layer complete diagram: 3 nodes + 2 edges + labels', () => {
            const node1 = {
                row: 0,
                col: 0,
                width: 7,
                height: 5,
                shape: 'rectangle',
                hasFill: true,
                label: 'Web',
                label_align: 'center'
            };

            const node2 = {
                row: 0,
                col: 10,
                width: 7,
                height: 5,
                shape: 'rectangle',
                hasFill: true,
                label: 'API',
                label_align: 'center'
            };

            const node3 = {
                row: 0,
                col: 20,
                width: 7,
                height: 5,
                shape: 'rectangle',
                hasFill: true,
                label: 'DB',
                label_align: 'center'
            };

            // Layer 1: Boundaries
            renderer.renderNodeBoundary(node1);
            renderer.renderNodeBoundary(node2);
            renderer.renderNodeBoundary(node3);

            // Layer 2: Edges connecting nodes (BEFORE fill!)
            // Edge from node1 to node2 (cols 6-10)
            for (let c = 6; c <= 10; c++) {
                canvas.addFlags(2, c, BoxFlags.HORIZONTAL);
            }
            // Edge from node2 to node3 (cols 16-20)
            for (let c = 16; c <= 20; c++) {
                canvas.addFlags(2, c, BoxFlags.HORIZONTAL);
            }

            // Layer 3: Fill (removes interior + inward-pointing boundary flags)
            renderer.clearNodeInterior(node1);
            renderer.clearNodeInterior(node2);
            renderer.clearNodeInterior(node3);

            // Layer 4: Labels
            renderer.renderLabels(node1);
            renderer.renderLabels(node2);
            renderer.renderLabels(node3);

            const output = canvas.render();
            const lines = output.split('\n');

            // Should have 5 lines (height of boxes)
            expect(lines.length).toBe(5);

            // Line 0: Top edges of all boxes
            expect(lines[0]).toMatch(/^┌─+┐\s+┌─+┐\s+┌─+┐$/);

            // Line 2: Middle with edges connecting boxes
            expect(lines[2]).toContain('Web');
            expect(lines[2]).toContain('API');
            expect(lines[2]).toContain('DB');
            expect(lines[2]).toMatch(/├─+┤/);  // T-junctions where edges meet nodes (├ exits, ┤ enters)

            // Line 4: Bottom edges
            expect(lines[4]).toMatch(/^└─+┘\s+└─+┘\s+└─+┘$/);
        });
    });

    describe('Overlapping Nodes', () => {
        it('should handle partially overlapping nodes', () => {
            const backNode = {
                row: 0,
                col: 0,
                width: 10,
                height: 7,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: true,
                label: 'Back',
                label_align: 'center'
            };

            const frontNode = {
                row: 2,
                col: 5,
                width: 10,
                height: 7,
                shape: 'rectangle',
                boxStyle: 'heavy',
                hasFill: true,
                label: 'Front',
                label_align: 'center'
            };

            // Render back node first
            renderer.renderNode(backNode);

            // Render front node (overwrites back where they overlap)
            const frontRenderer = new NodeRenderer(canvas);
            frontNode.boxStyle = 'heavy';
            frontRenderer.renderNode(frontNode);

            const output = canvas.render();
            const lines = output.split('\n');

            // Back node should be visible in rows 0-1
            expect(lines[0]).toMatch(/^┌─+┐/);
            expect(lines[1]).toMatch(/^│/);

            // Overlap area (rows 2-6): front node (heavy) should dominate
            expect(lines[2]).toMatch(/┃/);  // Heavy vertical line from front
            expect(lines[3]).toContain('Front');  // Front label visible

            // Front node continues below back (rows 7-8)
            expect(lines[8]).toMatch(/┗━+┛/);  // Heavy bottom of front node
        });

        it('should merge edges where nodes meet', () => {
            const leftNode = {
                row: 0,
                col: 0,
                width: 7,
                height: 5,
                shape: 'rectangle',
                hasFill: true
            };

            const rightNode = {
                row: 0,
                col: 6,  // Overlaps by 1 column
                width: 7,
                height: 5,
                shape: 'rectangle',
                hasFill: true
            };

            renderer.renderNode(leftNode);
            renderer.renderNode(rightNode);

            const output = canvas.render();
            const lines = output.split('\n');

            // At overlap column (6), edges should merge
            // Left node has RIGHT edge, right node has LEFT edge
            // Should create T-junction or cross characters
            const line2 = lines[2];
            expect(line2[6]).toMatch(/[┤├┼]/);  // T-junction or cross
        });
    });

    describe('Edge Routing Through and Around Nodes', () => {
        it('should route edge through unfilled node', () => {
            const node = {
                row: 2,
                col: 5,
                width: 11,
                height: 5,
                shape: 'rectangle',
                hasFill: false
            };

            // Add long horizontal edge
            for (let c = 0; c < 20; c++) {
                canvas.addFlags(4, c, BoxFlags.HORIZONTAL);
            }

            // Add node (doesn't clear interior)
            renderer.renderNode(node);

            const output = canvas.render();
            const lines = output.split('\n');

            // Edge should pass through node at row 4
            const edgeLine = lines[4];
            expect(edgeLine).toMatch(/─+┤─+├─+/);  // Edge enters and exits node
        });

        it('should route edge around filled node (manual routing)', () => {
            const node = {
                row: 2,
                col: 8,
                width: 9,
                height: 5,
                shape: 'rectangle',
                hasFill: true,
                label: 'Block',
                label_align: 'center'
            };

            // Add edge that goes: horizontal → down → horizontal → up → horizontal
            // Before node (row 4, cols 0-7)
            for (let c = 0; c < 8; c++) {
                canvas.addFlags(4, c, BoxFlags.HORIZONTAL);
            }
            // Down to avoid node (col 7, rows 4-6)
            for (let r = 4; r <= 6; r++) {
                canvas.addFlags(r, 7, BoxFlags.VERTICAL);
            }
            // Around below node (row 6, cols 7-16)
            for (let c = 7; c <= 16; c++) {
                canvas.addFlags(6, c, BoxFlags.HORIZONTAL);
            }
            // Up after node (col 16, rows 4-6)
            for (let r = 4; r <= 6; r++) {
                canvas.addFlags(r, 16, BoxFlags.VERTICAL);
            }
            // Continue after node (row 4, cols 16-20)
            for (let c = 16; c < 20; c++) {
                canvas.addFlags(4, c, BoxFlags.HORIZONTAL);
            }

            // Add node (clears interior)
            renderer.renderNode(node);

            const output = canvas.render();
            const lines = output.split('\n');

            // Edge should route around, not through
            expect(lines[4]).toContain('Block');  // Node visible
            expect(lines[6]).toMatch(/─/);  // Edge below node
        });
    });

    describe('Scaled Diagrams', () => {
        /**
         * Render same logical diagram at different scales
         * Logical diagram: A → B
         */

        it('should render diagram at scale 1 (compact)', () => {
            const scale = 1;
            const nodeWidth = 5;
            const nodeHeight = 3;
            const gap = 2;

            const nodeA = {
                row: 0,
                col: 0,
                width: nodeWidth,
                height: nodeHeight,
                shape: 'rectangle',
                hasFill: true,
                label: 'A',
                label_align: 'center'
            };

            const nodeB = {
                row: 0,
                col: nodeWidth + gap,
                width: nodeWidth,
                height: nodeHeight,
                shape: 'rectangle',
                hasFill: true,
                label: 'B',
                label_align: 'center'
            };

            // Edge connecting A → B
            const edgeRow = Math.floor(nodeHeight / 2);
            for (let c = nodeWidth - 1; c <= nodeWidth + gap; c++) {
                canvas.addFlags(edgeRow, c, BoxFlags.HORIZONTAL);
            }

            renderer.renderNode(nodeA);
            renderer.renderNode(nodeB);

            const output = canvas.render();
            expect(output).toContain('A');
            expect(output).toContain('B');

            const lines = output.split('\n');
            expect(lines.length).toBe(nodeHeight);  // 3 lines tall
        });

        it('should render same diagram at scale 2 (larger)', () => {
            const scale = 2;
            const nodeWidth = 9;  // 5 * 2 - 1
            const nodeHeight = 5;  // 3 * 2 - 1
            const gap = 4;  // 2 * 2

            const nodeA = {
                row: 0,
                col: 0,
                width: nodeWidth,
                height: nodeHeight,
                shape: 'rectangle',
                hasFill: true,
                label: 'A',
                label_align: 'center'
            };

            const nodeB = {
                row: 0,
                col: nodeWidth + gap,
                width: nodeWidth,
                height: nodeHeight,
                shape: 'rectangle',
                hasFill: true,
                label: 'B',
                label_align: 'center'
            };

            // Edge connecting A → B
            const edgeRow = Math.floor(nodeHeight / 2);
            for (let c = nodeWidth - 1; c <= nodeWidth + gap; c++) {
                canvas.addFlags(edgeRow, c, BoxFlags.HORIZONTAL);
            }

            renderer.renderNode(nodeA);
            renderer.renderNode(nodeB);

            const output = canvas.render();
            expect(output).toContain('A');
            expect(output).toContain('B');

            const lines = output.split('\n');
            expect(lines.length).toBe(nodeHeight);  // 5 lines tall
            expect(lines[0].length).toBeGreaterThan(20);  // Wider than scale 1
        });

        it('should render same diagram at scale 3 (largest)', () => {
            const scale = 3;
            const nodeWidth = 13;  // 5 * 3 - 2
            const nodeHeight = 7;   // 3 * 3 - 2
            const gap = 6;  // 2 * 3

            const nodeA = {
                row: 0,
                col: 0,
                width: nodeWidth,
                height: nodeHeight,
                shape: 'rectangle',
                hasFill: true,
                label: 'A',
                label_align: 'center'
            };

            const nodeB = {
                row: 0,
                col: nodeWidth + gap,
                width: nodeWidth,
                height: nodeHeight,
                shape: 'rectangle',
                hasFill: true,
                label: 'B',
                label_align: 'center'
            };

            // Edge connecting A → B
            const edgeRow = Math.floor(nodeHeight / 2);
            for (let c = nodeWidth - 1; c <= nodeWidth + gap; c++) {
                canvas.addFlags(edgeRow, c, BoxFlags.HORIZONTAL);
            }

            renderer.renderNode(nodeA);
            renderer.renderNode(nodeB);

            const output = canvas.render();
            expect(output).toContain('A');
            expect(output).toContain('B');

            const lines = output.split('\n');
            expect(lines.length).toBe(nodeHeight);  // 7 lines tall
            expect(lines[0].length).toBeGreaterThan(30);  // Even wider
        });
    });

    describe('Complex Multi-Node Diagrams', () => {
        it('should render 3-tier architecture diagram', () => {
            // Frontend tier
            const web1 = {
                row: 0,
                col: 0,
                width: 9,
                height: 5,
                shape: 'rectangle',
                hasFill: true,
                label: 'Web1',
                label_align: 'center'
            };

            const web2 = {
                row: 0,
                col: 12,
                width: 9,
                height: 5,
                shape: 'rectangle',
                hasFill: true,
                label: 'Web2',
                label_align: 'center'
            };

            // Backend tier
            const api = {
                row: 7,
                col: 6,
                width: 9,
                height: 5,
                shape: 'rectangle',
                hasFill: true,
                label: 'API',
                label_align: 'center'
            };

            // Database tier
            const db = {
                row: 14,
                col: 6,
                width: 9,
                height: 5,
                shape: 'rectangle',
                hasFill: true,
                label: 'DB',
                label_align: 'center'
            };

            // Render all nodes
            renderer.renderNode(web1);
            renderer.renderNode(web2);
            renderer.renderNode(api);
            renderer.renderNode(db);

            // Edges: Web1 → API
            for (let r = 4; r <= 7; r++) {
                canvas.addFlags(r, 4, BoxFlags.VERTICAL);
            }
            for (let c = 4; c <= 6; c++) {
                canvas.addFlags(7, c, BoxFlags.HORIZONTAL);
            }

            // Edges: Web2 → API
            for (let r = 4; r <= 7; r++) {
                canvas.addFlags(r, 16, BoxFlags.VERTICAL);
            }
            for (let c = 14; c >= 6; c--) {
                canvas.addFlags(7, c, BoxFlags.HORIZONTAL);
            }

            // Edge: API → DB
            for (let r = 11; r <= 14; r++) {
                canvas.addFlags(r, 10, BoxFlags.VERTICAL);
            }

            const output = canvas.render();
            const lines = output.split('\n');

            // Should have all 4 nodes
            expect(output).toContain('Web1');
            expect(output).toContain('Web2');
            expect(output).toContain('API');
            expect(output).toContain('DB');

            // Should have vertical connections
            expect(output).toMatch(/│/);  // Vertical edges

            // Output should span full height
            expect(lines.length).toBeGreaterThanOrEqual(18);
        });

        it('should render circular topology (4 nodes)', () => {
            const size = 7;
            const spacing = 10;

            const nodeN = {
                row: 0,
                col: spacing,
                width: size,
                height: 5,
                shape: 'rectangle',
                hasFill: true,
                label: 'N',
                label_align: 'center'
            };

            const nodeE = {
                row: spacing,
                col: spacing * 2,
                width: size,
                height: 5,
                shape: 'rectangle',
                hasFill: true,
                label: 'E',
                label_align: 'center'
            };

            const nodeS = {
                row: spacing * 2,
                col: spacing,
                width: size,
                height: 5,
                shape: 'rectangle',
                hasFill: true,
                label: 'S',
                label_align: 'center'
            };

            const nodeW = {
                row: spacing,
                col: 0,
                width: size,
                height: 5,
                shape: 'rectangle',
                hasFill: true,
                label: 'W',
                label_align: 'center'
            };

            // Render all nodes
            renderer.renderNode(nodeN);
            renderer.renderNode(nodeE);
            renderer.renderNode(nodeS);
            renderer.renderNode(nodeW);

            // Add edges forming square (N→E→S→W→N)
            // N to E: down from N, right to E
            for (let r = 4; r <= 10; r++) {
                canvas.addFlags(r, spacing + 3, BoxFlags.VERTICAL);
            }
            for (let c = spacing + 3; c <= spacing * 2; c++) {
                canvas.addFlags(10, c, BoxFlags.HORIZONTAL);
            }

            // E to S: down from E
            for (let r = 14; r <= spacing * 2; r++) {
                canvas.addFlags(r, spacing * 2 + 3, BoxFlags.VERTICAL);
            }
            for (let c = spacing + 3; c <= spacing * 2 + 3; c++) {
                canvas.addFlags(spacing * 2, c, BoxFlags.HORIZONTAL);
            }

            const output = canvas.render();

            // All nodes should be present
            expect(output).toContain('N');
            expect(output).toContain('E');
            expect(output).toContain('S');
            expect(output).toContain('W');
        });
    });

    describe('Edge Cases and Stress Tests', () => {
        it('should handle very small nodes (2×2)', () => {
            const tiny = {
                row: 0,
                col: 0,
                width: 2,
                height: 2,
                shape: 'rectangle',
                hasFill: true
            };

            renderer.renderNode(tiny);
            const output = canvas.render();

            // Should still render corners and edges
            expect(output).toMatch(/^┌┐\n└┘$/);
        });

        it('should handle very large nodes (50×20)', () => {
            const huge = {
                row: 0,
                col: 0,
                width: 50,
                height: 20,
                shape: 'rectangle',
                hasFill: true,
                label: 'LARGE',
                label_align: 'center'
            };

            renderer.renderNode(huge);
            const output = canvas.render();
            const lines = output.split('\n');

            // Should have correct height
            expect(lines.length).toBe(20);

            // Should have correct width on each line
            expect(lines[0].length).toBeLessThanOrEqual(50);  // After trim

            // Label should be present
            expect(output).toContain('LARGE');
        });

        it('should handle dense node packing', () => {
            // Grid of 3×3 nodes
            for (let row = 0; row < 3; row++) {
                for (let col = 0; col < 3; col++) {
                    const node = {
                        row: row * 6,
                        col: col * 8,
                        width: 7,
                        height: 5,
                        shape: 'rectangle',
                        hasFill: true,
                        label: `${row}${col}`,
                        label_align: 'center'
                    };
                    renderer.renderNode(node);
                }
            }

            const output = canvas.render();
            const lines = output.split('\n');

            // Should have all 9 nodes
            expect(output).toContain('00');
            expect(output).toContain('11');
            expect(output).toContain('22');

            // Should span full grid
            expect(lines.length).toBeGreaterThanOrEqual(16);  // 3 * 6 - 2
        });
    });
});
