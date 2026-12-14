/**
 * Tests for GridCoordinate class
 */

const GridCoordinate = require('../../src/coordinates/grid-coordinate');

describe('GridCoordinate', () => {
    describe('Constructor', () => {
        it('should create a coordinate with unit, numerator, denominator', () => {
            const coord = new GridCoordinate(5, 4, 8);
            expect(coord.unit).toBe(5);
            expect(coord.num).toBe(4);
            expect(coord.den).toBe(8);
        });

        it('should allow negative units', () => {
            const coord = new GridCoordinate(-3, 2, 8);
            expect(coord.unit).toBe(-3);
        });

        it('should allow negative numerators', () => {
            const coord = new GridCoordinate(5, -2, 8);
            expect(coord.num).toBe(-2);
        });

        it('should allow overflow numerators', () => {
            const coord = new GridCoordinate(5, 10, 8);
            expect(coord.num).toBe(10);
        });
    });

    describe('parse()', () => {
        it('should parse "unit numerator:denominator" format', () => {
            const coord = GridCoordinate.parse('5 4:8');
            expect(coord.unit).toBe(5);
            expect(coord.num).toBe(4);
            expect(coord.den).toBe(8);
        });

        it('should parse bare unit number with default denominator', () => {
            const coord = GridCoordinate.parse('5', 12);
            expect(coord.unit).toBe(5);
            expect(coord.num).toBe(0);
            expect(coord.den).toBe(12);
        });

        it('should parse bare unit number as numeric input', () => {
            const coord = GridCoordinate.parse(5, 8);
            expect(coord.unit).toBe(5);
            expect(coord.num).toBe(0);
            expect(coord.den).toBe(8);
        });

        it('should parse negative units', () => {
            const coord = GridCoordinate.parse('-3 2:8');
            expect(coord.unit).toBe(-3);
            expect(coord.num).toBe(2);
        });

        it('should parse negative numerators', () => {
            const coord = GridCoordinate.parse('5 -2:8');
            expect(coord.unit).toBe(5);
            expect(coord.num).toBe(-2);
        });

        it('should parse overflow numerators', () => {
            const coord = GridCoordinate.parse('5 10:8');
            expect(coord.unit).toBe(5);
            expect(coord.num).toBe(10);
        });

        it('should handle extra whitespace', () => {
            const coord = GridCoordinate.parse('  5   4:8  ');
            expect(coord.unit).toBe(5);
            expect(coord.num).toBe(4);
            expect(coord.den).toBe(8);
        });

        it('should throw error for invalid fraction format', () => {
            expect(() => GridCoordinate.parse('5 4')).toThrow('Invalid fraction format');
        });

        it('should throw error for zero denominator', () => {
            expect(() => GridCoordinate.parse('5 4:0')).toThrow('Invalid denominator: 0');
        });
    });

    describe('toString()', () => {
        it('should convert to string format', () => {
            const coord = new GridCoordinate(5, 4, 8);
            expect(coord.toString()).toBe('5 4:8');
        });

        it('should handle negative units', () => {
            const coord = new GridCoordinate(-3, 2, 8);
            expect(coord.toString()).toBe('-3 2:8');
        });

        it('should handle negative numerators', () => {
            const coord = new GridCoordinate(5, -2, 8);
            expect(coord.toString()).toBe('5 -2:8');
        });
    });

    describe('toAbsolute()', () => {
        it('should convert to absolute position with no padding', () => {
            const coord = new GridCoordinate(5, 0, 8);
            expect(coord.toAbsolute(8, 0)).toBe(40); // 5*8 + 0
        });

        it('should convert with offset', () => {
            const coord = new GridCoordinate(5, 4, 8);
            expect(coord.toAbsolute(8, 0)).toBe(44); // 5*8 + 4
        });

        it('should handle padding', () => {
            const coord = new GridCoordinate(5, 0, 8);
            expect(coord.toAbsolute(8, 1)).toBe(45); // 5*9 + 0
        });

        it('should handle padding with offset', () => {
            const coord = new GridCoordinate(5, 4, 8);
            expect(coord.toAbsolute(8, 1)).toBe(49); // 5*9 + 4
        });

        it('should handle negative units', () => {
            const coord = new GridCoordinate(-2, 0, 8);
            expect(coord.toAbsolute(8, 0)).toBe(-16); // -2*8 + 0
        });

        it('should handle negative numerators', () => {
            const coord = new GridCoordinate(5, -2, 8);
            expect(coord.toAbsolute(8, 0)).toBe(38); // 5*8 + (-2)
        });

        it('should handle overflow numerators', () => {
            const coord = new GridCoordinate(5, 10, 8);
            expect(coord.toAbsolute(8, 0)).toBe(50); // 5*8 + 10
        });

        it('should handle fractional offsets correctly', () => {
            const coord = new GridCoordinate(2, 2, 4);
            expect(coord.toAbsolute(8, 1)).toBe(22); // 2*9 + (2/4)*8 = 18 + 4 = 22
        });
    });

    describe('fromAbsolute()', () => {
        it('should convert from absolute position with no padding', () => {
            const coord = GridCoordinate.fromAbsolute(44, 8, 0);
            expect(coord.unit).toBe(5);
            expect(coord.num).toBe(4);
            expect(coord.den).toBe(8);
        });

        it('should convert with padding', () => {
            const coord = GridCoordinate.fromAbsolute(49, 8, 1);
            expect(coord.unit).toBe(5);
            expect(coord.num).toBe(4);
            expect(coord.den).toBe(8);
        });

        it('should handle negative positions', () => {
            const coord = GridCoordinate.fromAbsolute(-16, 8, 0);
            expect(coord.unit).toBe(-2);
            expect(coord.num).toBe(0);
        });

        it('should allow custom denominator', () => {
            const coord = GridCoordinate.fromAbsolute(44, 8, 0, 4);
            expect(coord.unit).toBe(5);
            expect(coord.den).toBe(4);
            expect(coord.num).toBe(2); // (4/8)*4 = 2
        });

        it('should round-trip correctly', () => {
            const original = new GridCoordinate(5, 4, 8);
            const absolute = original.toAbsolute(8, 1);
            const restored = GridCoordinate.fromAbsolute(absolute, 8, 1, 8);
            expect(restored.equals(original)).toBe(true);
        });
    });

    describe('rescale()', () => {
        it('should rescale to larger denominator', () => {
            const coord = new GridCoordinate(5, 2, 4);
            const rescaled = coord.rescale(8);
            expect(rescaled.unit).toBe(5);
            expect(rescaled.num).toBe(4); // 2/4 = 4/8
            expect(rescaled.den).toBe(8);
        });

        it('should rescale to smaller denominator', () => {
            const coord = new GridCoordinate(5, 4, 8);
            const rescaled = coord.rescale(4);
            expect(rescaled.unit).toBe(5);
            expect(rescaled.num).toBe(2); // 4/8 = 2/4
            expect(rescaled.den).toBe(4);
        });

        it('should handle negative numerators', () => {
            const coord = new GridCoordinate(5, -2, 4);
            const rescaled = coord.rescale(8);
            expect(rescaled.num).toBe(-4);
        });

        it('should maintain proportion', () => {
            const coord = new GridCoordinate(5, 3, 12);
            const rescaled = coord.rescale(8);
            expect(coord.getProportion()).toBeCloseTo(rescaled.getProportion(), 5);
        });
    });

    describe('add()', () => {
        it('should add offset with same denominator', () => {
            const coord = new GridCoordinate(5, 2, 8);
            const result = coord.add(3);
            expect(result.unit).toBe(5);
            expect(result.num).toBe(5);
            expect(result.den).toBe(8);
        });

        it('should add offset with different denominator', () => {
            const coord = new GridCoordinate(5, 2, 8);
            const result = coord.add(1, 4); // Add 1/4
            expect(result.unit).toBe(5);
            expect(result.num).toBe(4); // 2/8 + 1/4 = 2/8 + 2/8 = 4/8
        });

        it('should handle negative offsets', () => {
            const coord = new GridCoordinate(5, 4, 8);
            const result = coord.add(-2);
            expect(result.num).toBe(2);
        });
    });

    describe('addUnits()', () => {
        it('should add units', () => {
            const coord = new GridCoordinate(5, 4, 8);
            const result = coord.addUnits(2);
            expect(result.unit).toBe(7);
            expect(result.num).toBe(4);
            expect(result.den).toBe(8);
        });

        it('should handle negative unit offsets', () => {
            const coord = new GridCoordinate(5, 4, 8);
            const result = coord.addUnits(-3);
            expect(result.unit).toBe(2);
        });
    });

    describe('normalize()', () => {
        it('should normalize overflow numerator to next unit', () => {
            const coord = new GridCoordinate(5, 10, 8);
            const normalized = coord.normalize(8, 0);
            expect(normalized.unit).toBe(6);
            expect(normalized.num).toBe(2); // 10 - 8 = 2
        });

        it('should normalize negative numerator to previous unit', () => {
            const coord = new GridCoordinate(5, -2, 8);
            const normalized = coord.normalize(8, 0);
            expect(normalized.unit).toBe(4);
            expect(normalized.num).toBe(6); // 8 - 2 = 6
        });

        it('should handle padding in normalization', () => {
            const coord = new GridCoordinate(5, 10, 8);
            const normalized = coord.normalize(8, 1);
            expect(normalized.unit).toBe(6);
            // With padding, position wraps differently
        });
    });

    describe('clone()', () => {
        it('should create an independent copy', () => {
            const original = new GridCoordinate(5, 4, 8);
            const clone = original.clone();
            expect(clone.equals(original)).toBe(true);
            expect(clone).not.toBe(original);
        });
    });

    describe('equals()', () => {
        it('should return true for equal coordinates', () => {
            const coord1 = new GridCoordinate(5, 4, 8);
            const coord2 = new GridCoordinate(5, 4, 8);
            expect(coord1.equals(coord2)).toBe(true);
        });

        it('should return true for equivalent proportions', () => {
            const coord1 = new GridCoordinate(5, 2, 4);
            const coord2 = new GridCoordinate(5, 4, 8);
            expect(coord1.equals(coord2)).toBe(true);
        });

        it('should return false for different units', () => {
            const coord1 = new GridCoordinate(5, 4, 8);
            const coord2 = new GridCoordinate(6, 4, 8);
            expect(coord1.equals(coord2)).toBe(false);
        });

        it('should return false for different proportions', () => {
            const coord1 = new GridCoordinate(5, 4, 8);
            const coord2 = new GridCoordinate(5, 5, 8);
            expect(coord1.equals(coord2)).toBe(false);
        });
    });

    describe('getProportion()', () => {
        it('should return proportion as decimal', () => {
            const coord = new GridCoordinate(5, 4, 8);
            expect(coord.getProportion()).toBe(0.5);
        });

        it('should handle negative proportions', () => {
            const coord = new GridCoordinate(5, -2, 8);
            expect(coord.getProportion()).toBe(-0.25);
        });

        it('should handle overflow proportions', () => {
            const coord = new GridCoordinate(5, 10, 8);
            expect(coord.getProportion()).toBe(1.25);
        });
    });

    describe('Edge cases', () => {
        it('should handle zero unit', () => {
            const coord = new GridCoordinate(0, 4, 8);
            expect(coord.toAbsolute(8, 0)).toBe(4);
        });

        it('should handle zero numerator', () => {
            const coord = new GridCoordinate(5, 0, 8);
            expect(coord.toAbsolute(8, 0)).toBe(40);
        });

        it('should handle large denominators', () => {
            const coord = new GridCoordinate(1, 50, 100);
            expect(coord.toAbsolute(100, 0)).toBe(150);
        });

        it('should handle complex rescaling', () => {
            const coord = new GridCoordinate(3, 3, 7);
            const rescaled = coord.rescale(13);
            // 3/7 ≈ 0.4286, 0.4286 * 13 ≈ 5.57 → rounds to 6
            expect(rescaled.num).toBe(6);
        });
    });
});
