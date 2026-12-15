/**
 * Spacing notation parser for text rendering
 *
 * Supports three formats:
 * 1. Grid units: "1" or "1 2:4" (fractional)
 * 2. Explicit characters: "2c" or "10c"
 *
 * Examples:
 *   "1"       → 1.0 grid units
 *   "1 2:4"   → 1.5 grid units (1 + 2/4)
 *   "0 3:10"  → 0.3 grid units
 *   "2c"      → 2 characters (explicit, not scaled)
 *   "10c"     → 10 characters (explicit, not scaled)
 */

class SpacingValue {
    /**
     * @param {number} value - The numeric value
     * @param {string} unit - Either 'grid' or 'char'
     */
    constructor(value, unit) {
        this.value = value;
        this.unit = unit; // 'grid' or 'char'
    }

    /**
     * Convert to scaled value
     * @param {number} scale - Characters per grid unit (ignored if unit is 'char')
     * @returns {number} Value in characters
     */
    toCharacters(scale) {
        if (this.unit === 'char') {
            return this.value;
        }
        // Grid units: scale to characters
        return this.value * scale;
    }

    /**
     * Check if this is an explicit character value
     * @returns {boolean}
     */
    isExplicit() {
        return this.unit === 'char';
    }

    toString() {
        if (this.unit === 'char') {
            return `${this.value}c`;
        }
        return `${this.value}`;
    }
}

/**
 * Parse spacing notation
 * @param {string|number} input - Input string or number
 * @returns {SpacingValue} Parsed spacing value
 */
function parseSpacing(input) {
    if (typeof input === 'number') {
        return new SpacingValue(input, 'grid');
    }

    const str = String(input).trim();

    // Check for explicit character notation: "2c", "10c"
    // Check if ends with any letter
    const hasLetterSuffix = /[a-zA-Z]$/.test(str);

    if (hasLetterSuffix) {
        if (str.endsWith('c')) {
            const numStr = str.substring(0, str.length - 1).trim();
            const value = parseFloat(numStr);

            if (isNaN(value)) {
                throw new Error(`Invalid character value: "${str}". Expected format: "2c"`);
            }

            return new SpacingValue(value, 'char');
        } else {
            throw new Error(`Invalid spacing notation: "${str}". Only "c" suffix is supported for explicit characters.`);
        }
    }

    // Parse as grid units (possibly fractional)
    const spaceIndex = str.indexOf(' ');

    if (spaceIndex === -1) {
        // No space: just a number
        const value = parseFloat(str);

        if (isNaN(value)) {
            throw new Error(`Invalid spacing value: "${str}". Expected number, fraction, or character value (e.g., "1", "1 2:4", "2c")`);
        }

        return new SpacingValue(value, 'grid');
    }

    // Split into whole and fraction parts: "1 2:4"
    const wholeStr = str.substring(0, spaceIndex).trim();
    const fracStr = str.substring(spaceIndex + 1).trim();

    const whole = parseInt(wholeStr);

    // Parse fraction "numerator:denominator"
    const colonIndex = fracStr.indexOf(':');
    if (colonIndex === -1) {
        throw new Error(`Invalid fraction format: "${fracStr}". Expected "numerator:denominator"`);
    }

    const numStr = fracStr.substring(0, colonIndex).trim();
    const denStr = fracStr.substring(colonIndex + 1).trim();

    const num = parseInt(numStr);
    const den = parseInt(denStr);

    if (isNaN(whole) || isNaN(num) || isNaN(den)) {
        throw new Error(`Invalid spacing notation: "${input}". Could not parse as numbers.`);
    }

    if (den === 0) {
        throw new Error(`Invalid denominator: 0. Denominator must be non-zero.`);
    }

    // Calculate decimal value
    const value = whole + (num / den);

    return new SpacingValue(value, 'grid');
}

module.exports = {
    SpacingValue,
    parseSpacing
};
