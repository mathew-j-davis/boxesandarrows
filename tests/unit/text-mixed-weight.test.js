/**
 * Tests for mixed-weight character support
 * Tests proper handling of light + heavy line combinations
 */

const { TextCanvas, GridCell } = require('../../src/renderers/text-canvas');
const NodeRenderer = require('../../src/renderers/text-node-renderer');
const { BoxFlags } = require('../../src/renderers/text-box-drawing');

describe('Mixed Weight Characters', () => {
    describe('GridCell mixed flags', () => {
        it('should render light vertical + heavy horizontal as ╪', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.VERTICAL, 'light');   // UP+DOWN
            cell.addFlags(BoxFlags.HORIZONTAL, 'heavy'); // LEFT+RIGHT

            expect(cell.getFinalChar()).toBe('╪');  // Light vertical, heavy horizontal
        });

        it('should render light horizontal + heavy vertical as ╂', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.HORIZONTAL, 'light');
            cell.addFlags(BoxFlags.VERTICAL, 'heavy');

            expect(cell.getFinalChar()).toBe('╂');  // Light horizontal, heavy vertical
        });

        it('should render light right + heavy left as ╾', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.RIGHT, 'light');
            cell.addFlags(BoxFlags.LEFT, 'heavy');

            expect(cell.getFinalChar()).toBe('╾');
        });

        it('should render light left + heavy right as ╼', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.LEFT, 'light');
            cell.addFlags(BoxFlags.RIGHT, 'heavy');

            expect(cell.getFinalChar()).toBe('╼');
        });

        it('should handle heavy overriding light in same direction', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.LEFT, 'light');
            cell.addFlags(BoxFlags.LEFT, 'heavy'); // Same direction - heavy wins

            // Only heavy LEFT, no other flags
            expect(cell.light_flags).toBe(BoxFlags.LEFT);
            expect(cell.heavy_flags).toBe(BoxFlags.LEFT);
            expect(cell.getFinalChar()).toBe('╸'); // Heavy left only
        });

        it('should render pure light when no heavy', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.ALL, 'light');

            expect(cell.getFinalChar()).toBe('┼'); // Light cross
        });

        it('should render pure heavy when no light', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.ALL, 'heavy');

            expect(cell.getFinalChar()).toBe('╋'); // Heavy cross
        });
    });

    describe('Nested boxes', () => {
        it('should use mixed characters where light outer meets heavy inner', () => {
            const canvas = new TextCanvas();
            const renderer = new NodeRenderer(canvas);

            // Light outer box (11×7)
            renderer.renderNode({
                row: 0,
                col: 0,
                width: 11,
                height: 7,
                shape: 'rectangle',
                boxStyle: 'light'
            });

            // Heavy inner box (5×3) overlapping right edge
            renderer.renderNode({
                row: 2,
                col: 8,
                width: 5,
                height: 3,
                shape: 'rectangle',
                boxStyle: 'heavy'
            });

            const output = canvas.render();
            const lines = output.split('\n');

            // Row 2: Light vertical from outer meets heavy horizontal from inner
            expect(lines[2]).toContain('╪'); // Light vertical + heavy horizontal

            // Row 4: Same at bottom
            expect(lines[4]).toContain('╪');
        });

        it('should render complete nested box diagram correctly', () => {
            const canvas = new TextCanvas();
            const renderer = new NodeRenderer(canvas);

            // Light outer
            renderer.renderNode({
                row: 0,
                col: 0,
                width: 11,
                height: 7,
                shape: 'rectangle',
                boxStyle: 'light',
                label: 'Outer',
                label_align: 'center'
            });

            // Heavy inner
            renderer.renderNode({
                row: 2,
                col: 3,
                width: 7,
                height: 3,
                shape: 'rectangle',
                boxStyle: 'heavy',
                label: 'Inner',
                label_align: 'center'
            });

            const output = canvas.render();

            // Should contain both light and heavy characters
            expect(output).toContain('─'); // Light horizontal
            expect(output).toContain('│'); // Light vertical
            expect(output).toContain('━'); // Heavy horizontal
            expect(output).toContain('┃'); // Heavy vertical

            // Should contain labels (note: "Outer" gets partially overlapped by inner box)
            expect(output).toContain('Inner');
            // "Outer" is partially visible but overlapped, so just check structure is correct
        });
    });

    describe('TextCanvas with mixed weights', () => {
        it('should track light and heavy flags independently', () => {
            const canvas = new TextCanvas();

            canvas.addFlags(5, 10, BoxFlags.LEFT, 'light');
            canvas.addFlags(5, 10, BoxFlags.RIGHT, 'heavy');

            const cell = canvas.getCell(5, 10);
            expect(cell.light_flags).toBe(BoxFlags.LEFT);
            expect(cell.heavy_flags).toBe(BoxFlags.RIGHT);
            expect(cell.getFinalChar()).toBe('╼'); // Light left + heavy right
        });

        it('should allow multiple light additions', () => {
            const canvas = new TextCanvas();

            canvas.addFlags(0, 0, BoxFlags.LEFT, 'light');
            canvas.addFlags(0, 0, BoxFlags.RIGHT, 'light');
            canvas.addFlags(0, 0, BoxFlags.UP, 'light');

            const cell = canvas.getCell(0, 0);
            expect(cell.light_flags).toBe(BoxFlags.LEFT | BoxFlags.RIGHT | BoxFlags.UP);
        });

        it('should allow multiple heavy additions', () => {
            const canvas = new TextCanvas();

            canvas.addFlags(0, 0, BoxFlags.UP, 'heavy');
            canvas.addFlags(0, 0, BoxFlags.DOWN, 'heavy');

            const cell = canvas.getCell(0, 0);
            expect(cell.heavy_flags).toBe(BoxFlags.UP | BoxFlags.DOWN);
            expect(cell.getFinalChar()).toBe('┃'); // Heavy vertical
        });

        it('should remove flags from both light and heavy', () => {
            const canvas = new TextCanvas();

            canvas.addFlags(0, 0, BoxFlags.ALL, 'light');
            canvas.addFlags(0, 0, BoxFlags.ALL, 'heavy');
            canvas.removeFlags(0, 0, BoxFlags.LEFT | BoxFlags.RIGHT);

            const cell = canvas.getCell(0, 0);
            expect(cell.light_flags).toBe(BoxFlags.UP | BoxFlags.DOWN);
            expect(cell.heavy_flags).toBe(BoxFlags.UP | BoxFlags.DOWN);
        });
    });

    describe('Edge cases', () => {
        it('should handle all 15 flag combinations for light', () => {
            for (let flags = 1; flags <= 15; flags++) {
                const cell = new GridCell();
                cell.addFlags(flags, 'light');
                const char = cell.getFinalChar();
                expect(char).not.toBe(' '); // Should have a character
                expect(char.length).toBe(1); // Should be single character
            }
        });

        it('should handle all 15 flag combinations for heavy', () => {
            for (let flags = 1; flags <= 15; flags++) {
                const cell = new GridCell();
                cell.addFlags(flags, 'heavy');
                const char = cell.getFinalChar();
                expect(char).not.toBe(' '); // Should have a character
                expect(char.length).toBe(1); // Should be single character
            }
        });

        it('should handle text overlay over mixed flags', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.VERTICAL, 'light');
            cell.addFlags(BoxFlags.HORIZONTAL, 'heavy');
            cell.setText('X');

            expect(cell.getFinalChar()).toBe('X'); // Text wins
        });
    });
});
