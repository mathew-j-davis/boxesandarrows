/**
 * Box Drawing Character System
 *
 * Power-of-two flag system for additive borders (adapted from chesh)
 * Directions combine via bitwise OR to determine Unicode box drawing character
 */

// Direction flags (powers of 2 for bitwise operations)
// CRITICAL: These are directions FROM a center point, not line types!
const BoxFlags = {
    SPACE: 0,
    LEFT: 1,    // 0001 - line extends to the left
    UP: 2,      // 0010 - line extends upward
    RIGHT: 4,   // 0100 - line extends to the right
    DOWN: 8,    // 1000 - line extends downward

    // Common combinations (for convenience, but not special cases!)
    HORIZONTAL: 1 | 4,  // LEFT | RIGHT = 5 (line goes both ways horizontally)
    VERTICAL: 2 | 8,    // UP | DOWN = 10 (line goes both ways vertically)
    ALL: 1 | 2 | 4 | 8  // 15 (lines in all 4 directions = cross)
};

// NOTE: There is NO separate "edge" or "corner" flag!
// Everything is just combinations of these 4 directions.
// A horizontal edge is just LEFT|RIGHT at each point along it.
// A node corner is just two directions (e.g., RIGHT|DOWN for top-left).
// When they meet, the flags OR together naturally.

// Light line characters (single-line box drawing)
const LIGHT_CHARS = {
    0: ' ',    // SPACE
    1: '╴',    // LEFT
    2: '╵',    // UP
    3: '┘',    // LEFT+UP (bottom-right corner)
    4: '╶',    // RIGHT
    5: '─',    // LEFT+RIGHT (horizontal)
    6: '└',    // UP+RIGHT (bottom-left corner)
    7: '┴',    // LEFT+UP+RIGHT (T bottom)
    8: '╷',    // DOWN
    9: '┐',    // LEFT+DOWN (top-right corner)
    10: '│',   // UP+DOWN (vertical)
    11: '┤',   // LEFT+UP+DOWN (T right)
    12: '┌',   // RIGHT+DOWN (top-left corner)
    13: '┬',   // LEFT+RIGHT+DOWN (T top)
    14: '├',   // UP+RIGHT+DOWN (T left)
    15: '┼'    // LEFT+UP+RIGHT+DOWN (cross)
};

// Heavy line characters (double-line box drawing)
const HEAVY_CHARS = {
    0: ' ',    // SPACE
    1: '╸',    // LEFT
    2: '╹',    // UP
    3: '┛',    // LEFT+UP
    4: '╺',    // RIGHT
    5: '━',    // LEFT+RIGHT
    6: '┗',    // UP+RIGHT
    7: '┻',    // LEFT+UP+RIGHT
    8: '╻',    // DOWN
    9: '┓',    // LEFT+DOWN
    10: '┃',   // UP+DOWN
    11: '┫',   // LEFT+UP+DOWN
    12: '┏',   // RIGHT+DOWN
    13: '┳',   // LEFT+RIGHT+DOWN
    14: '┣',   // UP+RIGHT+DOWN
    15: '╋'    // LEFT+UP+RIGHT+DOWN
};

// Mixed weight characters (light + heavy combinations)
// Key format: "visible_light_flags,heavy_flags"
// visible_light_flags = light_flags & ~heavy_flags (heavy overrides only overlapping directions)
const MIXED_CHARS = {
    // Pure light lines (heavy = 0) - same as LIGHT_CHARS
    '1,0': '╴', '2,0': '╵', '3,0': '┘', '4,0': '╶', '5,0': '─',
    '6,0': '└', '7,0': '┴', '8,0': '╷', '9,0': '┐', '10,0': '│',
    '11,0': '┤', '12,0': '┌', '13,0': '┬', '14,0': '├', '15,0': '┼',

    // Heavy LEFT (1) combinations
    '0,1': '╸',   // Pure heavy LEFT
    '2,1': '┙',   // UP light + LEFT heavy
    '4,1': '╾',   // RIGHT light + LEFT heavy
    '6,1': '┵',   // UP+RIGHT light + LEFT heavy
    '8,1': '┑',   // DOWN light + LEFT heavy
    '10,1': '┥',  // UP+DOWN light + LEFT heavy
    '12,1': '┭',  // RIGHT+DOWN light + LEFT heavy
    '14,1': '┽',  // UP+RIGHT+DOWN light + LEFT heavy

    // Heavy UP (2) combinations
    '0,2': '╹',   // Pure heavy UP
    '1,2': '┚',   // LEFT light + UP heavy
    '4,2': '┖',   // RIGHT light + UP heavy
    '5,2': '┸',   // LEFT+RIGHT light + UP heavy
    '8,2': '╿',   // DOWN light + UP heavy
    '9,2': '┦',   // LEFT+DOWN light + UP heavy
    '12,2': '┞',  // RIGHT+DOWN light + UP heavy
    '13,2': '╀',  // LEFT+RIGHT+DOWN light + UP heavy

    // Heavy LEFT+UP (3) combinations
    '0,3': '┛',   // Pure heavy LEFT+UP
    '4,3': '┹',   // RIGHT light + LEFT+UP heavy
    '8,3': '┩',   // DOWN light + LEFT+UP heavy
    '12,3': '╃',  // RIGHT+DOWN light + LEFT+UP heavy

    // Heavy RIGHT (4) combinations
    '0,4': '╺',   // Pure heavy RIGHT
    '1,4': '╼',   // LEFT light + RIGHT heavy
    '2,4': '┕',   // UP light + RIGHT heavy
    '3,4': '┶',   // LEFT+UP light + RIGHT heavy
    '8,4': '┍',   // DOWN light + RIGHT heavy
    '9,4': '┮',   // LEFT+DOWN light + RIGHT heavy
    '10,4': '┝',  // UP+DOWN light + RIGHT heavy
    '11,4': '┾',  // LEFT+UP+DOWN light + RIGHT heavy

    // Heavy LEFT+RIGHT (5) combinations
    '0,5': '━',   // Pure heavy HORIZONTAL
    '2,5': '┷',   // UP light + HORIZONTAL heavy
    '8,5': '┯',   // DOWN light + HORIZONTAL heavy
    '10,5': '╪',  // UP+DOWN light + HORIZONTAL heavy (VERY COMMON - light vertical, heavy horizontal)

    // Heavy UP+RIGHT (6) combinations
    '0,6': '┗',   // Pure heavy UP+RIGHT
    '1,6': '┺',   // LEFT light + UP+RIGHT heavy
    '8,6': '┡',   // DOWN light + UP+RIGHT heavy
    '9,6': '╄',   // LEFT+DOWN light + UP+RIGHT heavy

    // Heavy LEFT+UP+RIGHT (7) combinations
    '0,7': '┻',   // Pure heavy LEFT+UP+RIGHT
    '8,7': '╇',   // DOWN light + LEFT+UP+RIGHT heavy

    // Heavy DOWN (8) combinations
    '0,8': '╻',   // Pure heavy DOWN
    '1,8': '┒',   // LEFT light + DOWN heavy
    '2,8': '╽',   // UP light + DOWN heavy
    '3,8': '┧',   // LEFT+UP light + DOWN heavy
    '4,8': '┎',   // RIGHT light + DOWN heavy
    '5,8': '┰',   // LEFT+RIGHT light + DOWN heavy
    '6,8': '┟',   // UP+RIGHT light + DOWN heavy
    '7,8': '╁',   // LEFT+UP+RIGHT light + DOWN heavy

    // Heavy LEFT+DOWN (9) combinations
    '0,9': '┓',   // Pure heavy LEFT+DOWN
    '2,9': '┪',   // UP light + LEFT+DOWN heavy
    '4,9': '┱',   // RIGHT light + LEFT+DOWN heavy
    '6,9': '╅',   // UP+RIGHT light + LEFT+DOWN heavy

    // Heavy UP+DOWN (10) combinations
    '0,10': '┃',  // Pure heavy VERTICAL
    '1,10': '┨',  // LEFT light + VERTICAL heavy
    '4,10': '┠',  // RIGHT light + VERTICAL heavy
    '5,10': '╂',  // LEFT+RIGHT light + VERTICAL heavy (VERY COMMON - light horizontal, heavy vertical)

    // Heavy LEFT+UP+DOWN (11) combinations
    '0,11': '┫',  // Pure heavy LEFT+VERTICAL
    '4,11': '╉',  // RIGHT light + LEFT+VERTICAL heavy

    // Heavy RIGHT+DOWN (12) combinations
    '0,12': '┏',  // Pure heavy RIGHT+DOWN
    '1,12': '┲',  // LEFT light + RIGHT+DOWN heavy
    '2,12': '┢',  // UP light + RIGHT+DOWN heavy
    '3,12': '╆',  // LEFT+UP light + RIGHT+DOWN heavy

    // Heavy LEFT+RIGHT+DOWN (13) combinations
    '0,13': '┳',  // Pure heavy LEFT+RIGHT+DOWN
    '2,13': '╈',  // UP light + LEFT+RIGHT+DOWN heavy

    // Heavy UP+RIGHT+DOWN (14) combinations
    '0,14': '┣',  // Pure heavy UP+RIGHT+DOWN
    '1,14': '╊',  // LEFT light + UP+RIGHT+DOWN heavy

    // Heavy ALL (15)
    '0,15': '╋'   // Pure heavy ALL
};

// Arrow characters
const ARROWS = {
    LEFT: '←',
    UP: '↑',
    RIGHT: '→',
    DOWN: '↓',
    LEFT_RIGHT: '↔',
    UP_DOWN: '↕',
    // Fancy arrows
    LEFT_HEAVY: '⬅',
    UP_HEAVY: '⬆',
    RIGHT_HEAVY: '➡',
    DOWN_HEAVY: '⬇',
    // Triangle arrows (for edge ends)
    LEFT_TRIANGLE: '◀',
    UP_TRIANGLE: '▲',
    RIGHT_TRIANGLE: '▶',
    DOWN_TRIANGLE: '▼'
};

/**
 * Get box drawing character for mixed light and heavy flags
 * Heavy overrides light only for overlapping directional flags
 * @param {number} light_flags - Bitwise OR of light direction flags
 * @param {number} heavy_flags - Bitwise OR of heavy direction flags
 * @returns {string} - Unicode box drawing character (possibly mixed weight)
 */
function getBoxCharacter(light_flags, heavy_flags) {
    // Calculate visible light flags: remove only the directions that have heavy flags
    const visible_light = light_flags & ~heavy_flags;

    // If no flags at all, return space
    if (!visible_light && !heavy_flags) {
        return ' ';
    }

    // Check for mixed character
    const key = `${visible_light},${heavy_flags}`;
    if (MIXED_CHARS[key]) {
        return MIXED_CHARS[key];
    }

    // Fallback to pure heavy
    if (heavy_flags && !visible_light) {
        return HEAVY_CHARS[heavy_flags] || ' ';
    }

    // Fallback to pure light
    if (visible_light && !heavy_flags) {
        return LIGHT_CHARS[visible_light] || ' ';
    }

    // Default to space
    return ' ';
}

/**
 * Get light box drawing character for given flags
 * @param {number} flags - Bitwise OR of direction flags
 * @returns {string} - Unicode box drawing character
 */
function getLightChar(flags) {
    return LIGHT_CHARS[flags] || ' ';
}

/**
 * Get heavy box drawing character for given flags
 * @param {number} flags - Bitwise OR of direction flags
 * @returns {string} - Unicode box drawing character
 */
function getHeavyChar(flags) {
    return HEAVY_CHARS[flags] || ' ';
}

/**
 * Check if position has a specific direction flag
 * @param {number} flags - Combined flags
 * @param {number} direction - Direction to check
 * @returns {boolean}
 */
function hasDirection(flags, direction) {
    return (flags & direction) !== 0;
}

/**
 * Add direction to flags
 * @param {number} flags - Current flags
 * @param {number} direction - Direction to add
 * @returns {number} - Updated flags
 */
function addDirection(flags, direction) {
    return flags | direction;
}

/**
 * Remove direction from flags
 * @param {number} flags - Current flags
 * @param {number} direction - Direction to remove
 * @returns {number} - Updated flags
 */
function removeDirection(flags, direction) {
    return flags & ~direction;
}

module.exports = {
    BoxFlags,
    LIGHT_CHARS,
    HEAVY_CHARS,
    MIXED_CHARS,
    ARROWS,
    getBoxCharacter,
    getLightChar,
    getHeavyChar,
    hasDirection,
    addDirection,
    removeDirection
};
