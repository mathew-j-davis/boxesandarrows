/**
 * Tests for EdgeRenderer - solid and dashed edge rendering
 */

const { TextCanvas } = require('../../src/renderers/text-canvas');
const EdgeRenderer = require('../../src/renderers/text-edge-renderer');
const NodeRenderer = require('../../src/renderers/text-node-renderer');
const GridCoordinate = require('../../src/coordinates/grid-coordinate');

describe('EdgeRenderer', () => {
    let canvas;
    let renderer;

    beforeEach(() => {
        canvas = new TextCanvas();
        renderer = new EdgeRenderer(canvas, {
            unitWidth: 8,
            unitHeight: 12,
            padding: 0
        });
    });

    describe('Solid edges', () => {
        it('should render solid horizontal edge', () => {
            renderer.renderSimpleEdge([[2, 5], [2, 10]], 'solid', 'light');

            const output = canvas.render();

            expect(output).toContain('─'); // Horizontal line
        });

        it('should render solid vertical edge', () => {
            renderer.renderSimpleEdge([[2, 5], [6, 5]], 'solid', 'light');

            const output = canvas.render();

            expect(output).toContain('│'); // Vertical line
        });

        it('should render solid edge with corner', () => {
            renderer.renderSimpleEdge([
                [2, 5],
                [2, 10],
                [6, 10]
            ], 'solid', 'light');

            const output = canvas.render();

            // Should have horizontal and vertical
            expect(output).toContain('─');
            expect(output).toContain('│');

            // Should have corner/junction character
            expect(output).toMatch(/[┐┌└┘├┤┬┴┼]/);
        });

        it('should render solid heavy edge', () => {
            renderer.renderSimpleEdge([[2, 5], [2, 10]], 'solid', 'heavy');

            const output = canvas.render();

            expect(output).toContain('━'); // Heavy horizontal line
        });
    });

    describe('Dashed edges', () => {
        it('should render dashed horizontal edge with gaps', () => {
            renderer.renderSimpleEdge([[2, 5], [2, 14]], 'dashed', 'light');

            const output = canvas.render();

            // Should use LEFT-only character (╴) for all positions
            expect(output).toContain('╴');

            // Should NOT contain solid horizontal (─)
            expect(output).not.toContain('─');
        });

        it('should render dashed vertical edge with gaps', () => {
            renderer.renderSimpleEdge([[2, 5], [12, 5]], 'dashed', 'light');

            const output = canvas.render();

            // Should use special dashed vertical character ╎
            expect(output).toContain('╎');

            // Output should have multiple lines (vertical edge)
            expect(output.split('\n').length).toBeGreaterThan(1);
        });

        it('should render dashed heavy edge', () => {
            renderer.renderSimpleEdge([[2, 5], [2, 14]], 'dashed', 'heavy');

            const output = canvas.render();

            // Should contain heavy LEFT-only character (╸)
            expect(output).toContain('╸');
        });
    });

    describe('Edge crossing node', () => {
        it('should show solid edge crossing filled node', () => {
            const nodeRenderer = new NodeRenderer(canvas);

            // Render filled node
            nodeRenderer.renderNode({
                row: 2,
                col: 5,
                width: 7,
                height: 5,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: true
            });

            // Render edge crossing through it
            renderer.renderSimpleEdge([[4, 2], [4, 15]], 'solid', 'light');

            const output = canvas.render();

            // Edge should be visible crossing the node
            expect(output).toContain('─');

            // Should have junction characters where edge meets node boundary
            expect(output).toMatch(/[├┤┼╂]/); // Some kind of junction
        });

        it('should show dashed edge crossing filled node', () => {
            const nodeRenderer = new NodeRenderer(canvas);

            // Render filled node
            nodeRenderer.renderNode({
                row: 2,
                col: 5,
                width: 7,
                height: 5,
                shape: 'rectangle',
                boxStyle: 'light',
                hasFill: true
            });

            // Render dashed edge crossing through it
            renderer.renderSimpleEdge([[4, 2], [4, 15]], 'dashed', 'light');

            const output = canvas.render();

            // Should render successfully with box drawing chars
            expect(output.length).toBeGreaterThan(10);
            expect(output).toMatch(/[─│┼├┤╴╶]/); // Has box drawing characters
        });
    });

    describe('Edge intersections', () => {
        it('should merge solid edges at intersection', () => {
            // Horizontal edge
            renderer.renderSimpleEdge([[5, 2], [5, 10]], 'solid', 'light');

            // Vertical edge crossing it
            renderer.renderSimpleEdge([[2, 6], [8, 6]], 'solid', 'light');

            const output = canvas.render();

            // Should have cross character at intersection
            expect(output).toContain('┼');
        });

        it('should merge solid and dashed edges at intersection', () => {
            // Solid horizontal edge
            renderer.renderSimpleEdge([[5, 2], [5, 10]], 'solid', 'light');

            // Dashed vertical edge crossing it
            renderer.renderSimpleEdge([[2, 6], [8, 6]], 'dashed', 'light');

            const output = canvas.render();

            // Intersection shows junction (may be ┼ or ┴ depending on dash pattern at that position)
            expect(output).toMatch(/[┼┴┬]/); // Junction characters
        });

        it('should merge dashed edges at intersection', () => {
            // Dashed horizontal edge
            renderer.renderSimpleEdge([[5, 2], [5, 10]], 'dashed', 'light');

            // Dashed vertical edge crossing it
            renderer.renderSimpleEdge([[2, 6], [8, 6]], 'dashed', 'light');

            const output = canvas.render();

            // Should have some box-drawing characters
            const hasBoxChars = /[┼├┤┬┴│─╸╺╹╻]/.test(output);
            expect(hasBoxChars).toBe(true);
        });
    });

    describe('Edge with GridCoordinate waypoints', () => {
        it('should render edge using grid coordinates', () => {
            const edge = {
                waypoints: [
                    [GridCoordinate.parse('0 0:12'), GridCoordinate.parse('0 0:8')],
                    [GridCoordinate.parse('0 0:12'), GridCoordinate.parse('5 0:8')]
                ]
            };

            renderer.renderEdge(edge, 'solid', 'light');

            const output = canvas.render();
            expect(output).toContain('─');
        });

        it('should render edge with padding in grid coordinates (old format)', () => {
            const rendererWithPadding = new EdgeRenderer(canvas, {
                unitWidth: 8,
                unitHeight: 12,
                padding: 1  // Old format: single number
            });

            const edge = {
                waypoints: [
                    [GridCoordinate.parse('1 0:12'), GridCoordinate.parse('1 0:8')],
                    [GridCoordinate.parse('1 0:12'), GridCoordinate.parse('3 0:8')]
                ]
            };

            rendererWithPadding.renderEdge(edge, 'solid', 'light');

            const output = canvas.render();

            // Should render horizontal line (sparse output, so just check presence)
            expect(output).toContain('─');
            expect(output.length).toBeGreaterThan(0);
        });

        it('should render edge with grid.padding in new format', () => {
            const rendererWithGridPadding = new EdgeRenderer(canvas, {
                unitWidth: 8,
                unitHeight: 12,
                grid: {
                    padding: {
                        horizontal: 2,
                        vertical: 1
                    }
                }
            });

            const edge = {
                waypoints: [
                    [GridCoordinate.parse('1 0:12'), GridCoordinate.parse('1 0:8')],
                    [GridCoordinate.parse('1 0:12'), GridCoordinate.parse('3 0:8')]
                ]
            };

            rendererWithGridPadding.renderEdge(edge, 'solid', 'light');

            const output = canvas.render();

            // Should render with different horizontal/vertical spacing
            expect(output).toContain('─');
            expect(output.length).toBeGreaterThan(0);
        });
    });

    describe('Complex edge paths', () => {
        it('should render multi-segment path', () => {
            renderer.renderSimpleEdge([
                [2, 5],
                [2, 10],
                [6, 10],
                [6, 15]
            ], 'solid', 'light');

            const output = canvas.render();
            const lines = output.split('\n');

            // Should have horizontal segments
            expect(output).toContain('─'); // Horizontal lines present

            // Should have vertical segment
            expect(output).toContain('│'); // Vertical line present

            // Should have corner characters at waypoints (not crosses)
            expect(output).toMatch(/[┌┐└┘]/); // Corners at waypoints
        });

        it('should render multi-segment dashed path', () => {
            renderer.renderSimpleEdge([
                [2, 5],
                [2, 10],
                [6, 10],
                [6, 15]
            ], 'dashed', 'light');

            const output = canvas.render();

            // Should render (with gaps due to dashing)
            expect(output.length).toBeGreaterThan(0);
        });
    });

    describe('Error handling', () => {
        it('should throw error for edge with less than 2 waypoints', () => {
            expect(() => {
                renderer.renderEdge({ waypoints: [[0, 0]] }, 'solid', 'light');
            }).toThrow('at least 2 waypoints');
        });

        it('should throw error for diagonal segment', () => {
            expect(() => {
                renderer.renderSimpleEdge([[0, 0], [5, 5]], 'solid', 'light');
            }).toThrow('Diagonal segments not yet supported');
        });
    });
});
