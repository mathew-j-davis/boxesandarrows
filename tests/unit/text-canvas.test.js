/**
 * Tests for TextCanvas and GridCell
 * Tests the core flag-based layered rendering architecture
 */

const { TextCanvas, GridCell } = require('../../src/renderers/text-canvas');
const { BoxFlags } = require('../../src/renderers/text-box-drawing');

describe('GridCell', () => {
    describe('addFlags', () => {
        it('should start with SPACE (0) flags', () => {
            const cell = new GridCell();
            expect(cell.light_flags).toBe(BoxFlags.SPACE);
        });

        it('should add single direction flag', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.LEFT);
            expect(cell.light_flags).toBe(BoxFlags.LEFT);
        });

        it('should merge multiple flags via OR operation', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.LEFT);
            cell.addFlags(BoxFlags.RIGHT);
            expect(cell.light_flags).toBe(BoxFlags.LEFT | BoxFlags.RIGHT); // 5
        });

        it('should merge flags in one call', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.LEFT | BoxFlags.RIGHT);
            expect(cell.light_flags).toBe(5); // HORIZONTAL
        });

        it('should accumulate all 4 directions', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.LEFT);
            cell.addFlags(BoxFlags.UP);
            cell.addFlags(BoxFlags.RIGHT);
            cell.addFlags(BoxFlags.DOWN);
            expect(cell.light_flags).toBe(BoxFlags.ALL); // 15
        });
    });

    describe('removeFlags', () => {
        it('should remove specific direction', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.ALL); // All 4 directions
            cell.removeFlags(BoxFlags.LEFT);
            expect(cell.light_flags).toBe(BoxFlags.UP | BoxFlags.RIGHT | BoxFlags.DOWN); // 14
        });

        it('should remove multiple directions', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.ALL);
            cell.removeFlags(BoxFlags.LEFT | BoxFlags.RIGHT);
            expect(cell.light_flags).toBe(BoxFlags.UP | BoxFlags.DOWN); // VERTICAL = 10
        });

        it('should clear all flags with BoxFlags.ALL', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.ALL);
            cell.removeFlags(BoxFlags.ALL);
            expect(cell.light_flags).toBe(BoxFlags.SPACE);
        });

        it('should be idempotent - removing already removed flags', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.LEFT);
            cell.removeFlags(BoxFlags.RIGHT);
            expect(cell.light_flags).toBe(BoxFlags.LEFT);
        });
    });

    describe('setText', () => {
        it('should set text overlay', () => {
            const cell = new GridCell();
            cell.setText('A');
            expect(cell.text).toBe('A');
        });

        it('should override text', () => {
            const cell = new GridCell();
            cell.setText('A');
            cell.setText('B');
            expect(cell.text).toBe('B');
        });

        it('should clear text with null', () => {
            const cell = new GridCell();
            cell.setText('A');
            cell.setText(null);
            expect(cell.text).toBe(null);
        });
    });

    describe('getFinalChar', () => {
        it('should return space for empty cell', () => {
            const cell = new GridCell();
            expect(cell.getFinalChar()).toBe(' ');
        });

        it('should return light horizontal for LEFT|RIGHT', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.LEFT | BoxFlags.RIGHT);
            expect(cell.getFinalChar()).toBe('─'); // Light horizontal
        });

        it('should return light vertical for UP|DOWN', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.UP | BoxFlags.DOWN);
            expect(cell.getFinalChar()).toBe('│'); // Light vertical
        });

        it('should return light cross for all directions', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.ALL);
            expect(cell.getFinalChar()).toBe('┼'); // Light cross
        });

        it('should return light corner for RIGHT|DOWN', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.RIGHT | BoxFlags.DOWN);
            expect(cell.getFinalChar()).toBe('┌'); // Top-left corner
        });

        it('should return heavy horizontal when style is heavy', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.LEFT | BoxFlags.RIGHT, 'heavy');
            expect(cell.getFinalChar()).toBe('━'); // Heavy horizontal
        });

        it('should prioritize text over flags', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.ALL); // Would be '┼'
            cell.setText('X');
            expect(cell.getFinalChar()).toBe('X'); // Text wins
        });

        it('should return flags after text cleared', () => {
            const cell = new GridCell();
            cell.addFlags(BoxFlags.HORIZONTAL);
            cell.setText('X');
            cell.setText(null);
            expect(cell.getFinalChar()).toBe('─'); // Back to flags
        });
    });
});

describe('TextCanvas', () => {
    describe('addFlags', () => {
        it('should create cell and add flags', () => {
            const canvas = new TextCanvas();
            canvas.addFlags(5, 10, BoxFlags.LEFT);

            const cell = canvas.getCell(5, 10);
            expect(cell).not.toBeNull();
            expect(cell.light_flags).toBe(BoxFlags.LEFT);
        });

        it('should merge flags on same cell from multiple calls', () => {
            const canvas = new TextCanvas();
            canvas.addFlags(5, 10, BoxFlags.LEFT);
            canvas.addFlags(5, 10, BoxFlags.RIGHT);

            const cell = canvas.getCell(5, 10);
            expect(cell.light_flags).toBe(BoxFlags.HORIZONTAL); // LEFT | RIGHT
        });

        it('should set style on cell', () => {
            const canvas = new TextCanvas();
            canvas.addFlags(5, 10, BoxFlags.LEFT, 'heavy');

            const cell = canvas.getCell(5, 10);
        });

        it('should track bounds', () => {
            const canvas = new TextCanvas();
            canvas.addFlags(5, 10, BoxFlags.LEFT);
            canvas.addFlags(8, 15, BoxFlags.RIGHT);

            const bounds = canvas.getBounds();
            expect(bounds.minRow).toBe(5);
            expect(bounds.maxRow).toBe(8);
            expect(bounds.minCol).toBe(10);
            expect(bounds.maxCol).toBe(15);
        });
    });

    describe('removeFlags', () => {
        it('should remove flags from cell', () => {
            const canvas = new TextCanvas();
            canvas.addFlags(5, 10, BoxFlags.ALL);
            canvas.removeFlags(5, 10, BoxFlags.LEFT);

            const cell = canvas.getCell(5, 10);
            expect(cell.light_flags).toBe(BoxFlags.UP | BoxFlags.RIGHT | BoxFlags.DOWN);
        });

        it('should clear all flags', () => {
            const canvas = new TextCanvas();
            canvas.addFlags(5, 10, BoxFlags.ALL);
            canvas.removeFlags(5, 10, BoxFlags.ALL);

            const cell = canvas.getCell(5, 10);
            expect(cell.light_flags).toBe(BoxFlags.SPACE);
        });
    });

    describe('setText', () => {
        it('should set text on cell', () => {
            const canvas = new TextCanvas();
            canvas.setText(5, 10, 'A');

            const cell = canvas.getCell(5, 10);
            expect(cell.text).toBe('A');
        });

        it('should override flags when rendering', () => {
            const canvas = new TextCanvas();
            canvas.addFlags(5, 10, BoxFlags.ALL);
            canvas.setText(5, 10, 'X');

            const output = canvas.render();
            expect(output).toBe('X');
        });
    });

    describe('render', () => {
        it('should return empty string for empty canvas', () => {
            const canvas = new TextCanvas();
            expect(canvas.render()).toBe('');
        });

        it('should render single cell', () => {
            const canvas = new TextCanvas();
            canvas.addFlags(0, 0, BoxFlags.HORIZONTAL);
            expect(canvas.render()).toBe('─');
        });

        it('should render horizontal line', () => {
            const canvas = new TextCanvas();
            canvas.addFlags(0, 0, BoxFlags.RIGHT);
            canvas.addFlags(0, 1, BoxFlags.HORIZONTAL);
            canvas.addFlags(0, 2, BoxFlags.HORIZONTAL);
            canvas.addFlags(0, 3, BoxFlags.LEFT);

            expect(canvas.render()).toBe('╶──╴');
        });

        it('should render vertical line', () => {
            const canvas = new TextCanvas();
            canvas.addFlags(0, 0, BoxFlags.DOWN);
            canvas.addFlags(1, 0, BoxFlags.VERTICAL);
            canvas.addFlags(2, 0, BoxFlags.UP);

            const output = canvas.render();
            expect(output).toBe('╷\n│\n╵');
        });

        it('should render simple box', () => {
            const canvas = new TextCanvas();
            // Top row
            canvas.addFlags(0, 0, BoxFlags.RIGHT | BoxFlags.DOWN);
            canvas.addFlags(0, 1, BoxFlags.HORIZONTAL);
            canvas.addFlags(0, 2, BoxFlags.LEFT | BoxFlags.DOWN);
            // Middle row
            canvas.addFlags(1, 0, BoxFlags.VERTICAL);
            canvas.addFlags(1, 2, BoxFlags.VERTICAL);
            // Bottom row
            canvas.addFlags(2, 0, BoxFlags.RIGHT | BoxFlags.UP);
            canvas.addFlags(2, 1, BoxFlags.HORIZONTAL);
            canvas.addFlags(2, 2, BoxFlags.LEFT | BoxFlags.UP);

            const output = canvas.render();
            expect(output).toBe('┌─┐\n│ │\n└─┘');
        });

        it('should preserve whitespace between cells', () => {
            const canvas = new TextCanvas();
            canvas.addFlags(0, 0, BoxFlags.ALL);
            canvas.addFlags(0, 5, BoxFlags.ALL);

            expect(canvas.render()).toBe('┼    ┼');
        });

        it('should trim trailing spaces on each line', () => {
            const canvas = new TextCanvas();
            canvas.addFlags(0, 0, BoxFlags.ALL);
            // No cells at cols 1-9

            expect(canvas.render()).toBe('┼'); // Not '┼         '
        });
    });

    describe('integration scenarios', () => {
        it('should merge edges at intersection', () => {
            const canvas = new TextCanvas();
            // Horizontal edge
            canvas.addFlags(5, 10, BoxFlags.LEFT | BoxFlags.RIGHT);
            // Vertical edge passes through same point
            canvas.addFlags(5, 10, BoxFlags.UP | BoxFlags.DOWN);

            const cell = canvas.getCell(5, 10);
            expect(cell.light_flags).toBe(BoxFlags.ALL); // All 4 directions
            expect(cell.getFinalChar()).toBe('┼'); // Cross
        });

        it('should merge node corner with edge', () => {
            const canvas = new TextCanvas();
            // Node has top-right corner
            canvas.addFlags(5, 10, BoxFlags.LEFT | BoxFlags.DOWN);
            // Edge passes through going up
            canvas.addFlags(5, 10, BoxFlags.UP);

            const cell = canvas.getCell(5, 10);
            expect(cell.light_flags).toBe(BoxFlags.LEFT | BoxFlags.UP | BoxFlags.DOWN);
            expect(cell.getFinalChar()).toBe('┤'); // T-junction right
        });

        it('should clear interior for fill', () => {
            const canvas = new TextCanvas();
            // Add boundary
            canvas.addFlags(5, 10, BoxFlags.ALL);
            canvas.addFlags(5, 11, BoxFlags.ALL);
            canvas.addFlags(6, 10, BoxFlags.ALL);
            canvas.addFlags(6, 11, BoxFlags.ALL);

            // Clear interior (simulate fill)
            canvas.removeFlags(5, 10, BoxFlags.ALL);
            canvas.removeFlags(5, 11, BoxFlags.ALL);

            const cell1 = canvas.getCell(5, 10);
            const cell2 = canvas.getCell(5, 11);
            expect(cell1.light_flags).toBe(BoxFlags.SPACE);
            expect(cell1.heavy_flags).toBe(BoxFlags.SPACE);
            expect(cell2.light_flags).toBe(BoxFlags.SPACE);
            expect(cell2.heavy_flags).toBe(BoxFlags.SPACE);
            expect(cell1.getFinalChar()).toBe(' ');
            expect(cell2.getFinalChar()).toBe(' ');
        });

        it('should layer: boundary → fill → edge → text', () => {
            const canvas = new TextCanvas();

            // Layer 1: Boundary
            canvas.addFlags(0, 0, BoxFlags.RIGHT | BoxFlags.DOWN);
            canvas.addFlags(0, 1, BoxFlags.LEFT | BoxFlags.RIGHT);
            canvas.addFlags(0, 2, BoxFlags.LEFT | BoxFlags.DOWN);

            // Layer 2: Fill (clear interior - in this case col 1)
            canvas.removeFlags(0, 1, BoxFlags.ALL);

            // Layer 3: Edge passes through cleared area
            canvas.addFlags(0, 1, BoxFlags.HORIZONTAL);

            // Layer 4: Text overlay
            canvas.setText(0, 1, '→');

            const output = canvas.render();
            expect(output).toBe('┌→┐');
        });

        it('should render node with label inside', () => {
            const canvas = new TextCanvas();

            // Node boundary
            canvas.addFlags(0, 0, BoxFlags.RIGHT | BoxFlags.DOWN);
            canvas.addFlags(0, 1, BoxFlags.HORIZONTAL);
            canvas.addFlags(0, 2, BoxFlags.HORIZONTAL);
            canvas.addFlags(0, 3, BoxFlags.LEFT | BoxFlags.DOWN);
            canvas.addFlags(1, 0, BoxFlags.VERTICAL);
            canvas.addFlags(1, 3, BoxFlags.VERTICAL);
            canvas.addFlags(2, 0, BoxFlags.RIGHT | BoxFlags.UP);
            canvas.addFlags(2, 1, BoxFlags.HORIZONTAL);
            canvas.addFlags(2, 2, BoxFlags.HORIZONTAL);
            canvas.addFlags(2, 3, BoxFlags.LEFT | BoxFlags.UP);

            // Label (overrides any flags in interior)
            canvas.setText(1, 1, 'A');
            canvas.setText(1, 2, 'B');

            const output = canvas.render();
            expect(output).toBe('┌──┐\n│AB│\n└──┘');
        });

        it('should handle heavy lines for nested boxes', () => {
            const canvas = new TextCanvas();

            // Outer box (heavy)
            canvas.addFlags(0, 0, BoxFlags.RIGHT | BoxFlags.DOWN, 'heavy');
            canvas.addFlags(0, 1, BoxFlags.HORIZONTAL, 'heavy');
            canvas.addFlags(0, 2, BoxFlags.LEFT | BoxFlags.DOWN, 'heavy');

            const cell = canvas.getCell(0, 0);
            expect(cell.getFinalChar()).toBe('┏'); // Heavy corner
        });
    });

    describe('bounds tracking', () => {
        it('should handle negative coordinates', () => {
            const canvas = new TextCanvas();
            canvas.addFlags(-5, -10, BoxFlags.ALL);
            canvas.addFlags(5, 10, BoxFlags.ALL);

            const bounds = canvas.getBounds();
            expect(bounds.minRow).toBe(-5);
            expect(bounds.maxRow).toBe(5);
            expect(bounds.minCol).toBe(-10);
            expect(bounds.maxCol).toBe(10);
        });

        it('should return zeros for empty canvas bounds', () => {
            const canvas = new TextCanvas();
            const bounds = canvas.getBounds();

            expect(bounds.minRow).toBe(0);
            expect(bounds.maxRow).toBe(0);
            expect(bounds.minCol).toBe(0);
            expect(bounds.maxCol).toBe(0);
        });
    });

    describe('clear', () => {
        it('should clear all cells', () => {
            const canvas = new TextCanvas();
            canvas.addFlags(5, 10, BoxFlags.ALL);
            canvas.addFlags(8, 15, BoxFlags.ALL);

            canvas.clear();

            expect(canvas.grid.size).toBe(0);
            expect(canvas.render()).toBe('');
        });

        it('should reset bounds', () => {
            const canvas = new TextCanvas();
            canvas.addFlags(5, 10, BoxFlags.ALL);

            canvas.clear();

            const bounds = canvas.getBounds();
            expect(bounds.minRow).toBe(0);
            expect(bounds.maxRow).toBe(0);
        });
    });
});
