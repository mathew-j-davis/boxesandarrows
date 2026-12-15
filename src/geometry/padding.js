/**
 * Padding utilities for handling individual side padding
 * Supports both uniform padding and per-side padding
 */

/**
 * Parse padding from node attributes
 * Returns object with left, top, right, bottom values (as numbers)
 *
 * Priority:
 * 1. Individual sides (padding_left, padding_top, etc.)
 * 2. Uniform padding (padding)
 * 3. Default to 0
 *
 * @param {Object} node - Node with padding attributes
 * @param {string} prefix - Prefix for padding attribute names ('padding' or 'text_padding')
 * @returns {{left: number, top: number, right: number, bottom: number}}
 */
function parsePadding(node, prefix = 'padding') {
    // Helper to convert to number (handles string, number, undefined, empty string)
    const toNumber = (val) => {
        if (val === undefined || val === null || val === '') return 0;
        const num = parseFloat(val);
        return isNaN(num) ? 0 : num;
    };

    // Get uniform padding as default
    const uniformPadding = toNumber(node[prefix]);

    // Individual sides override uniform padding
    return {
        left: node[`${prefix}_left`] !== undefined && node[`${prefix}_left`] !== ''
            ? toNumber(node[`${prefix}_left`]) : uniformPadding,
        top: node[`${prefix}_top`] !== undefined && node[`${prefix}_top`] !== ''
            ? toNumber(node[`${prefix}_top`]) : uniformPadding,
        right: node[`${prefix}_right`] !== undefined && node[`${prefix}_right`] !== ''
            ? toNumber(node[`${prefix}_right`]) : uniformPadding,
        bottom: node[`${prefix}_bottom`] !== undefined && node[`${prefix}_bottom`] !== ''
            ? toNumber(node[`${prefix}_bottom`]) : uniformPadding
    };
}

/**
 * Check if padding is symmetric (all sides equal)
 * @param {{left: number, top: number, right: number, bottom: number}} padding
 * @returns {boolean}
 */
function isSymmetric(padding) {
    return padding.left === padding.right &&
           padding.top === padding.bottom &&
           padding.left === padding.top;
}

/**
 * Get total horizontal padding (left + right)
 * @param {{left: number, top: number, right: number, bottom: number}} padding
 * @returns {number}
 */
function totalHorizontal(padding) {
    return padding.left + padding.right;
}

/**
 * Get total vertical padding (top + bottom)
 * @param {{left: number, top: number, right: number, bottom: number}} padding
 * @returns {number}
 */
function totalVertical(padding) {
    return padding.top + padding.bottom;
}

module.exports = {
    parsePadding,
    isSymmetric,
    totalHorizontal,
    totalVertical
};
