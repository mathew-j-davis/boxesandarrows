/**
 * Tests for NodeRenderer
 * Tests node boundary, fill, and label rendering
 */

const { TextCanvas } = require('../../src/renderers/text-canvas');
const NodeRenderer = require('../../src/renderers/text-node-renderer');

describe('NodeRenderer', () => {
    let canvas;
    let renderer;

    beforeEach(() => {
        canvas = new TextCanvas();
        renderer = new NodeRenderer(canvas);
    });

    describe('renderNodeBoundary', () => {
        it('should render 3x3 box', () => {
            const node = {
                row: 0,
                col: 0,
                width: 3,
                height: 3,
                shape: 'rectangle'
            };

            renderer.renderNodeBoundary(node);
            const output = canvas.render();

            expect(output).toBe('┌─┐\n│ │\n└─┘');
        });

        it('should render 5x3 box', () => {
            const node = {
                row: 0,
                col: 0,
                width: 5,
                height: 3,
                shape: 'rectangle'
            };

            renderer.renderNodeBoundary(node);
            const output = canvas.render();

            expect(output).toBe('┌───┐\n│   │\n└───┘');
        });

        it('should render heavy box when boxStyle is heavy', () => {
            const node = {
                row: 0,
                col: 0,
                width: 3,
                height: 3,
                shape: 'rectangle',
                boxStyle: 'heavy'
            };

            renderer.renderNodeBoundary(node);
            const output = canvas.render();

            expect(output).toBe('┏━┓\n┃ ┃\n┗━┛');
        });

        it('should skip rendering if shape is none', () => {
            const node = {
                row: 0,
                col: 0,
                width: 3,
                height: 3,
                shape: 'none'
            };

            renderer.renderNodeBoundary(node);
            const output = canvas.render();

            expect(output).toBe('');
        });

        it('should render tall box (height > width)', () => {
            const node = {
                row: 0,
                col: 0,
                width: 3,
                height: 5,
                shape: 'rectangle'
            };

            renderer.renderNodeBoundary(node);
            const output = canvas.render();

            expect(output).toBe('┌─┐\n│ │\n│ │\n│ │\n└─┘');
        });

        it('should render wide box (width > height)', () => {
            const node = {
                row: 0,
                col: 0,
                width: 7,
                height: 3,
                shape: 'rectangle'
            };

            renderer.renderNodeBoundary(node);
            const output = canvas.render();

            expect(output).toBe('┌─────┐\n│     │\n└─────┘');
        });
    });

    describe('clearNodeInterior', () => {
        it('should not clear interior if hasFill is false', () => {
            const node = {
                row: 0,
                col: 0,
                width: 5,
                height: 3,
                shape: 'rectangle',
                hasFill: false
            };

            renderer.renderNodeBoundary(node);
            // Add some flags to interior (simulate edge passing through)
            canvas.addFlags(1, 2, 7); // LEFT|UP|RIGHT
            renderer.clearNodeInterior(node);

            const cell = canvas.getCell(1, 2);
            expect(cell.light_flags).toBe(7); // Still has flags
        });

        it('should clear interior if hasFill is true', () => {
            const node = {
                row: 0,
                col: 0,
                width: 5,
                height: 3,
                shape: 'rectangle',
                hasFill: true
            };

            renderer.renderNodeBoundary(node);
            // Add some flags to interior
            canvas.addFlags(1, 2, 7); // LEFT|UP|RIGHT
            renderer.clearNodeInterior(node);

            const cell = canvas.getCell(1, 2);
            expect(cell.light_flags).toBe(0); // Cleared
            expect(cell.heavy_flags).toBe(0); // Also cleared
        });

        it('should only clear interior, not boundary', () => {
            const node = {
                row: 0,
                col: 0,
                width: 5,
                height: 3,
                shape: 'rectangle',
                hasFill: true
            };

            renderer.renderNodeBoundary(node);
            renderer.clearNodeInterior(node);

            const output = canvas.render();
            expect(output).toBe('┌───┐\n│   │\n└───┘'); // Boundary intact
        });
    });

    describe('renderLabels', () => {
        it('should render label inside centered', () => {
            const node = {
                row: 0,
                col: 0,
                width: 7,
                height: 3,
                shape: 'rectangle',
                label: 'API',
                label_align: 'center'
            };

            renderer.renderNodeBoundary(node);
            renderer.renderLabels(node);

            const output = canvas.render();
            expect(output).toBe('┌─────┐\n│ API │\n└─────┘');
        });

        it('should render label above node', () => {
            const node = {
                row: 1,
                col: 0,
                width: 5,
                height: 3,
                shape: 'rectangle',
                label_above: 'Web',
                label_above_align: 'center'
            };

            renderer.renderNodeBoundary(node);
            renderer.renderLabels(node);

            const output = canvas.render();
            expect(output).toBe(' Web\n┌───┐\n│   │\n└───┘');
        });

        it('should render label below node', () => {
            const node = {
                row: 0,
                col: 0,
                width: 5,
                height: 3,
                shape: 'rectangle',
                label_below: 'DB',
                label_below_align: 'center'
            };

            renderer.renderNodeBoundary(node);
            renderer.renderLabels(node);

            const output = canvas.render();
            expect(output).toBe('┌───┐\n│   │\n└───┘\n DB');
        });

        it('should render all three labels', () => {
            const node = {
                row: 1,
                col: 0,
                width: 7,
                height: 3,
                shape: 'rectangle',
                label_above: 'Top',
                label_above_align: 'center',
                label: 'Mid',
                label_align: 'center',
                label_below: 'Bot',
                label_below_align: 'center'
            };

            renderer.renderNodeBoundary(node);
            renderer.renderLabels(node);

            const output = canvas.render();
            expect(output).toBe('  Top\n┌─────┐\n│ Mid │\n└─────┘\n  Bot');
        });

        it('should align label left', () => {
            const node = {
                row: 0,
                col: 0,
                width: 7,
                height: 3,
                shape: 'rectangle',
                label: 'API',
                label_align: 'left'
            };

            renderer.renderNodeBoundary(node);
            renderer.renderLabels(node);

            const output = canvas.render();
            expect(output).toBe('┌─────┐\n│API  │\n└─────┘');
        });

        it('should align label right', () => {
            const node = {
                row: 0,
                col: 0,
                width: 7,
                height: 3,
                shape: 'rectangle',
                label: 'API',
                label_align: 'right'
            };

            renderer.renderNodeBoundary(node);
            renderer.renderLabels(node);

            const output = canvas.render();
            expect(output).toBe('┌─────┐\n│  API│\n└─────┘');
        });

        it('should render label for shape none', () => {
            const node = {
                row: 5,
                col: 10,
                width: 5,
                height: 1,
                shape: 'none',
                label: 'Text',
                label_align: 'center'
            };

            renderer.renderLabels(node);

            const output = canvas.render();
            expect(output).toBe('Text'); // Just text, no box
        });
    });

    describe('renderNode', () => {
        it('should render complete node with all layers', () => {
            const node = {
                row: 0,
                col: 0,
                width: 7,
                height: 3,
                shape: 'rectangle',
                hasFill: true,
                label: 'API',
                label_align: 'center'
            };

            renderer.renderNode(node);

            const output = canvas.render();
            expect(output).toBe('┌─────┐\n│ API │\n└─────┘');
        });

        it('should allow edge to show through unfilled node', () => {
            const node = {
                row: 0,
                col: 0,
                width: 7,
                height: 3,
                shape: 'rectangle',
                hasFill: false
            };

            // Add edge BEFORE rendering node
            canvas.addFlags(1, 3, 5); // HORIZONTAL
            renderer.renderNode(node);

            const output = canvas.render();
            // Edge shows through because hasFill is false and no label there
            expect(output).toBe('┌─────┐\n│  ─  │\n└─────┘');
        });

        it('should block edge from showing through filled node', () => {
            const node = {
                row: 0,
                col: 0,
                width: 7,
                height: 3,
                shape: 'rectangle',
                hasFill: true
            };

            // Add edge BEFORE rendering node
            canvas.addFlags(1, 3, 5); // HORIZONTAL
            renderer.renderNode(node);

            const output = canvas.render();
            // Edge doesn't show because interior was cleared by fill
            expect(output).toBe('┌─────┐\n│     │\n└─────┘');
        });
    });

    describe('multiple nodes', () => {
        it('should render two separate nodes', () => {
            const node1 = {
                row: 0,
                col: 0,
                width: 5,
                height: 3,
                shape: 'rectangle',
                label: 'A'
            };

            const node2 = {
                row: 0,
                col: 7,
                width: 5,
                height: 3,
                shape: 'rectangle',
                label: 'B'
            };

            renderer.renderNode(node1);
            renderer.renderNode(node2);

            const output = canvas.render();
            expect(output).toBe('┌───┐  ┌───┐\n│ A │  │ B │\n└───┘  └───┘');
        });

        it('should render nested boxes with heavy outer', () => {
            const outer = {
                row: 0,
                col: 0,
                width: 9,
                height: 5,
                shape: 'rectangle',
                boxStyle: 'heavy'
            };

            const inner = {
                row: 1,
                col: 1,
                width: 7,
                height: 3,
                shape: 'rectangle',
                boxStyle: 'light',
                label: 'API'
            };

            renderer.renderNode(outer);
            renderer.renderNode(inner);

            const output = canvas.render();
            expect(output).toBe('┏━━━━━━━┓\n┃┌─────┐┃\n┃│ API │┃\n┃└─────┘┃\n┗━━━━━━━┛');
        });
    });
});
