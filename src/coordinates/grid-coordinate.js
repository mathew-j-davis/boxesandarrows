/**
 * GridCoordinate - Represents a position in a grid-based coordinate system
 *
 * Format: "unit numerator:denominator"
 * Examples:
 *   "5 0:8"   - Unit 5, at start (0 offset)
 *   "5 4:8"   - Unit 5, 4/8 through (50%)
 *   "5 -2:8"  - Unit 5, 2 chars before start (negative offset)
 *   "5 10:8"  - Unit 5, 10 chars in (overflow past unit boundary)
 *   "-3 6:12" - Unit -3, 6 chars in (negative units allowed)
 *
 * Key Properties:
 * - Units can be any integer (including negative)
 * - Numerators can be negative or overflow (unlimited range)
 * - Denominator typically matches the unit size for the axis
 * - 0-based fractions: 0:n means "at start", no offset
 * - Bare numbers default to "unit 0:n" (at start of unit)
 */

class GridCoordinate {
    /**
     * Create a grid coordinate
     * @param {number} unit - Unit index (can be negative)
     * @param {number} numerator - Fraction numerator (can be negative or overflow)
     * @param {number} denominator - Fraction denominator (typically unit size)
     */
    constructor(unit, numerator, denominator) {
        this.unit = unit;
        this.num = numerator;
        this.den = denominator;
    }

    /**
     * Parse a coordinate string into a GridCoordinate
     * Formats:
     *   "5 4:8"   → unit=5, num=4, den=8
     *   "5"       → unit=5, num=0, den=defaultDenominator
     *   "-3 -2:12" → unit=-3, num=-2, den=12
     *
     * @param {string|number} input - Coordinate string or bare unit number
     * @param {number} defaultDenominator - Denominator to use if not specified
     * @returns {GridCoordinate}
     */
    static parse(input, defaultDenominator = 8) {
        if (typeof input === 'number') {
            // Bare number: treat as unit with 0 offset
            return new GridCoordinate(input, 0, defaultDenominator);
        }

        const str = String(input).trim();

        // Check if there's a space (separating unit from fraction)
        const spaceIndex = str.indexOf(' ');

        if (spaceIndex === -1) {
            // No space: just a unit number
            const unit = parseInt(str);
            return new GridCoordinate(unit, 0, defaultDenominator);
        }

        // Split into unit and fraction parts
        const unitStr = str.substring(0, spaceIndex).trim();
        const fracStr = str.substring(spaceIndex + 1).trim();

        const unit = parseInt(unitStr);

        // Parse fraction "numerator:denominator"
        const colonIndex = fracStr.indexOf(':');
        if (colonIndex === -1) {
            throw new Error(`Invalid fraction format: "${fracStr}". Expected "numerator:denominator"`);
        }

        const numStr = fracStr.substring(0, colonIndex).trim();
        const denStr = fracStr.substring(colonIndex + 1).trim();

        const num = parseInt(numStr);
        const den = parseInt(denStr);

        if (isNaN(unit) || isNaN(num) || isNaN(den)) {
            throw new Error(`Invalid coordinate: "${input}". Could not parse as numbers.`);
        }

        if (den === 0) {
            throw new Error(`Invalid denominator: 0. Denominator must be non-zero.`);
        }

        return new GridCoordinate(unit, num, den);
    }

    /**
     * Convert to string representation
     * @returns {string} Format: "unit numerator:denominator"
     */
    toString() {
        return `${this.unit} ${this.num}:${this.den}`;
    }

    /**
     * Convert to absolute character position
     * Formula: unit * (unitSize + padding) + (numerator / denominator) * unitSize
     *
     * @param {number} unitSize - Size of one unit in characters
     * @param {number} padding - Padding between units (default: 0)
     * @returns {number} Absolute character position
     */
    toAbsolute(unitSize, padding = 0) {
        const unitSpacing = unitSize + padding;
        const offset = (this.num / this.den) * unitSize;
        return this.unit * unitSpacing + offset;
    }

    /**
     * Convert from absolute character position to GridCoordinate
     *
     * @param {number} absolutePos - Absolute character position
     * @param {number} unitSize - Size of one unit in characters
     * @param {number} padding - Padding between units (default: 0)
     * @param {number} denominator - Denominator for result (default: unitSize)
     * @returns {GridCoordinate}
     */
    static fromAbsolute(absolutePos, unitSize, padding = 0, denominator = null) {
        const unitSpacing = unitSize + padding;
        const unit = Math.floor(absolutePos / unitSpacing);
        const remainder = absolutePos - (unit * unitSpacing);

        const den = denominator !== null ? denominator : unitSize;
        const num = Math.round((remainder / unitSize) * den);

        return new GridCoordinate(unit, num, den);
    }

    /**
     * Rescale to a different denominator
     * Maintains the same proportional position within the unit
     *
     * @param {number} newDenominator - New denominator
     * @returns {GridCoordinate}
     */
    rescale(newDenominator) {
        const ratio = this.num / this.den;
        const newNum = Math.round(ratio * newDenominator);
        return new GridCoordinate(this.unit, newNum, newDenominator);
    }

    /**
     * Add an offset to this coordinate
     *
     * @param {number} offsetNumerator - Numerator to add
     * @param {number} offsetDenominator - Denominator of offset (default: same as this coord)
     * @returns {GridCoordinate}
     */
    add(offsetNumerator, offsetDenominator = null) {
        const offsetDen = offsetDenominator !== null ? offsetDenominator : this.den;

        // Convert both to same denominator
        if (offsetDen !== this.den) {
            const thisRatio = this.num / this.den;
            const offsetRatio = offsetNumerator / offsetDen;
            const totalRatio = thisRatio + offsetRatio;
            const newNum = Math.round(totalRatio * this.den);
            return new GridCoordinate(this.unit, newNum, this.den);
        } else {
            return new GridCoordinate(this.unit, this.num + offsetNumerator, this.den);
        }
    }

    /**
     * Add a full unit offset
     *
     * @param {number} units - Number of units to add (can be negative)
     * @returns {GridCoordinate}
     */
    addUnits(units) {
        return new GridCoordinate(this.unit + units, this.num, this.den);
    }

    /**
     * Normalize coordinate so numerator is within [0, denominator)
     * Carries overflow/underflow to units
     *
     * Example: 5 10:8 → 6 2:8 (if unitSize=8, padding=0)
     *
     * @param {number} unitSize - Size of one unit
     * @param {number} padding - Padding between units
     * @returns {GridCoordinate}
     */
    normalize(unitSize, padding = 0) {
        // Convert to absolute and back
        const abs = this.toAbsolute(unitSize, padding);
        return GridCoordinate.fromAbsolute(abs, unitSize, padding, this.den);
    }

    /**
     * Clone this coordinate
     * @returns {GridCoordinate}
     */
    clone() {
        return new GridCoordinate(this.unit, this.num, this.den);
    }

    /**
     * Check equality with another coordinate
     * @param {GridCoordinate} other
     * @returns {boolean}
     */
    equals(other) {
        // Compare proportions in case denominators differ
        return this.unit === other.unit &&
               (this.num / this.den) === (other.num / other.den);
    }

    /**
     * Get the proportion within the unit (as a decimal 0-1)
     * @returns {number}
     */
    getProportion() {
        return this.num / this.den;
    }
}

module.exports = GridCoordinate;
