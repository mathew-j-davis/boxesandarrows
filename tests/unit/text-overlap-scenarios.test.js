/**
 * Comprehensive overlap tests for mixed-weight characters
 * Tests all edge positions and corner overlaps
 */

const { TextCanvas } = require('../../src/renderers/text-canvas');
const NodeRenderer = require('../../src/renderers/text-node-renderer');

describe('Overlap Scenarios - All Edge Positions', () => {
    let canvas;
    let renderer;

    beforeEach(() => {
        canvas = new TextCanvas();
        renderer = new NodeRenderer(canvas);
    });

    describe('Edge overlaps', () => {
        it('should handle heavy box touching light box LEFT edge', () => {
            // Light box at cols 2-12, Heavy box at cols 0-3 (overlaps left edge)
            renderer.renderNode({
                row: 0, col: 2, width: 11, height: 7,
                shape: 'rectangle', boxStyle: 'light', hasFill: true
            });
            renderer.renderNode({
                row: 2, col: 0, width: 4, height: 3,
                shape: 'rectangle', boxStyle: 'heavy', hasFill: true
            });

            const output = canvas.render();
            const lines = output.split('\n');

            // Should have mixed characters at overlap (col 2)
            expect(lines[2]).toContain('┷'); // Light horizontal + heavy down
            expect(lines[4]).toContain('┯'); // Light horizontal + heavy up
        });

        it('should handle heavy box touching light box RIGHT edge', () => {
            // Light box at cols 0-10, Heavy box at cols 7-10 (touches right edge)
            renderer.renderNode({
                row: 0, col: 0, width: 11, height: 7,
                shape: 'rectangle', boxStyle: 'light', hasFill: true
            });
            renderer.renderNode({
                row: 2, col: 7, width: 4, height: 3,
                shape: 'rectangle', boxStyle: 'heavy', hasFill: true
            });

            const output = canvas.render();
            const lines = output.split('\n');

            // Should have mixed characters at overlap (col 10)
            expect(lines[2]).toContain('┪'); // Light vertical + heavy horizontal
            expect(lines[4]).toContain('┩'); // Light vertical + heavy horizontal
        });

        it('should handle heavy box touching light box TOP edge', () => {
            // Light box at rows 2-8, Heavy box at rows 0-3 (overlaps top edge)
            renderer.renderNode({
                row: 2, col: 0, width: 11, height: 7,
                shape: 'rectangle', boxStyle: 'light', hasFill: true
            });
            renderer.renderNode({
                row: 0, col: 2, width: 7, height: 4,
                shape: 'rectangle', boxStyle: 'heavy', hasFill: true
            });

            const output = canvas.render();

            // Should have mixed characters at overlap (row 2)
            expect(output).toContain('┨'); // Light horizontal + heavy vertical
            expect(output).toContain('┠'); // Light horizontal + heavy vertical
        });

        it('should handle heavy box touching light box BOTTOM edge', () => {
            // Light box at rows 0-6, Heavy box at rows 4-7 (overlaps bottom edge)
            renderer.renderNode({
                row: 0, col: 0, width: 11, height: 7,
                shape: 'rectangle', boxStyle: 'light', hasFill: true
            });
            renderer.renderNode({
                row: 4, col: 2, width: 7, height: 4,
                shape: 'rectangle', boxStyle: 'heavy', hasFill: true
            });

            const output = canvas.render();

            // Should have mixed characters at overlap (row 6)
            expect(output).toContain('┨'); // Light horizontal + heavy vertical
            expect(output).toContain('┠'); // Light horizontal + heavy vertical
        });
    });

    describe('Corner overlaps', () => {
        it('should handle heavy box at TOP-LEFT corner', () => {
            // Light box at (2,2), Heavy box at (0,0) overlapping top-left
            renderer.renderNode({
                row: 2, col: 2, width: 9, height: 7,
                shape: 'rectangle', boxStyle: 'light', hasFill: true
            });
            renderer.renderNode({
                row: 0, col: 0, width: 4, height: 4,
                shape: 'rectangle', boxStyle: 'heavy', hasFill: true
            });

            const output = canvas.render();

            // Should have mixed characters at corner overlap
            expect(output).toContain('┠'); // At vertical overlap
            expect(output).toContain('┯'); // At horizontal overlap
        });

        it('should handle heavy box at TOP-RIGHT corner', () => {
            // Light box at (2,0), Heavy box at (0,7) overlapping top-right
            renderer.renderNode({
                row: 2, col: 0, width: 9, height: 7,
                shape: 'rectangle', boxStyle: 'light', hasFill: true
            });
            renderer.renderNode({
                row: 0, col: 7, width: 4, height: 4,
                shape: 'rectangle', boxStyle: 'heavy', hasFill: true
            });

            const output = canvas.render();

            // Should have mixed characters at corner overlap
            expect(output).toContain('┨'); // At vertical overlap
            expect(output).toContain('┯'); // At horizontal overlap
        });

        it('should handle heavy box at BOTTOM-LEFT corner', () => {
            // Light box at (0,2), Heavy box at (5,0) overlapping bottom-left
            renderer.renderNode({
                row: 0, col: 2, width: 9, height: 7,
                shape: 'rectangle', boxStyle: 'light', hasFill: true
            });
            renderer.renderNode({
                row: 5, col: 0, width: 4, height: 4,
                shape: 'rectangle', boxStyle: 'heavy', hasFill: true
            });

            const output = canvas.render();

            // Should have mixed characters at corner overlap
            expect(output).toContain('┠'); // At vertical overlap
            expect(output).toContain('┷'); // At horizontal overlap
        });

        it('should handle heavy box at BOTTOM-RIGHT corner', () => {
            // Light box at (0,0), Heavy box at (5,7) overlapping bottom-right
            renderer.renderNode({
                row: 0, col: 0, width: 9, height: 7,
                shape: 'rectangle', boxStyle: 'light', hasFill: true
            });
            renderer.renderNode({
                row: 5, col: 7, width: 4, height: 4,
                shape: 'rectangle', boxStyle: 'heavy', hasFill: true
            });

            const output = canvas.render();

            // Should have mixed characters at corner overlap
            expect(output).toContain('┨'); // At vertical overlap
            expect(output).toContain('┷'); // At horizontal overlap
        });
    });

    describe('Complete containment', () => {
        it('should handle heavy box completely inside light box (no overlap)', () => {
            renderer.renderNode({
                row: 0, col: 0, width: 11, height: 7,
                shape: 'rectangle', boxStyle: 'light', hasFill: true
            });
            renderer.renderNode({
                row: 2, col: 2, width: 7, height: 3,
                shape: 'rectangle', boxStyle: 'heavy', hasFill: true
            });

            const output = canvas.render();

            // Should have pure light and pure heavy, no mixed characters
            expect(output).toContain('│'); // Light vertical
            expect(output).toContain('─'); // Light horizontal
            expect(output).toContain('┃'); // Heavy vertical
            expect(output).toContain('━'); // Heavy horizontal

            // Should NOT have mixed junction characters
            expect(output).not.toContain('┪');
            expect(output).not.toContain('┩');
            expect(output).not.toContain('┨');
            expect(output).not.toContain('┠');
        });
    });

    describe('Multiple overlaps', () => {
        it('should handle heavy box overlapping two edges (corner case)', () => {
            // Heavy box positioned to overlap both top and left edges
            renderer.renderNode({
                row: 2, col: 2, width: 9, height: 7,
                shape: 'rectangle', boxStyle: 'light', hasFill: true
            });
            renderer.renderNode({
                row: 0, col: 0, width: 4, height: 4,
                shape: 'rectangle', boxStyle: 'heavy', hasFill: true
            });

            const output = canvas.render();
            const lines = output.split('\n');

            // Should handle both edge overlaps correctly
            expect(output).toContain('┠'); // Vertical edge overlap
            expect(output).toContain('┯'); // Horizontal edge overlap

            // Verify structure is correct
            expect(lines.length).toBeGreaterThan(5);
        });
    });

    describe('Character verification', () => {
        it('should use correct mixed characters for each overlap type', () => {
            // Map of expected characters for different overlaps
            const expectedChars = {
                leftEdge: ['┷', '┯'],    // Light horizontal + heavy down/up
                rightEdge: ['┪', '┩'],   // Light vertical + heavy right/left
                topEdge: ['┨', '┠'],     // Light horizontal + heavy vertical
                bottomEdge: ['┨', '┠']   // Light horizontal + heavy vertical
            };

            // Test each and verify characters are from expected set
            const tests = [
                { light: {row: 0, col: 2, width: 11, height: 7}, heavy: {row: 2, col: 0, width: 4, height: 3}, expected: expectedChars.leftEdge },
                { light: {row: 0, col: 0, width: 11, height: 7}, heavy: {row: 2, col: 7, width: 4, height: 3}, expected: expectedChars.rightEdge },
                { light: {row: 2, col: 0, width: 11, height: 7}, heavy: {row: 0, col: 2, width: 7, height: 4}, expected: expectedChars.topEdge },
                { light: {row: 0, col: 0, width: 11, height: 7}, heavy: {row: 4, col: 2, width: 7, height: 4}, expected: expectedChars.bottomEdge }
            ];

            tests.forEach(({ light, heavy, expected }) => {
                const c = new TextCanvas();
                const r = new NodeRenderer(c);
                r.renderNode({ ...light, shape: 'rectangle', boxStyle: 'light', hasFill: true });
                r.renderNode({ ...heavy, shape: 'rectangle', boxStyle: 'heavy', hasFill: true });
                const output = c.render();

                // Should contain at least one expected character
                const hasExpected = expected.some(char => output.includes(char));
                expect(hasExpected).toBe(true);
            });
        });
    });
});
