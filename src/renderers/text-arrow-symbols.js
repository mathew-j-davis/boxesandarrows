/**
 * Arrow and marker symbols for text/ASCII rendering
 *
 * These symbols were chosen for monospace font compatibility:
 * - Exactly 1 character wide
 * - Clear visual direction
 * - Integrate well with box-drawing characters
 *
 * Based on chesh rendering system
 */

const ArrowSymbols = {
    // Directional arrows (triangles)
    UP: '▲',      // U+25B2
    DOWN: '▼',    // U+25BC
    LEFT: '◀',    // U+25C0
    RIGHT: '▶',   // U+25B6

    // Waypoint markers
    HOLLOW_DOT: '○',  // U+25CB
    FILLED_DOT: '●',  // U+25CF

    // Light connectors (for dashed lines or connection points)
    LIGHT_HORIZONTAL: '╺',  // U+257A
    LIGHT_VERTICAL: '╏',    // U+254F
};

/**
 * Get arrow symbol based on edge direction at endpoint
 * @param {number} fromRow - Starting row
 * @param {number} fromCol - Starting column
 * @param {number} toRow - Ending row
 * @param {number} toCol - Ending column
 * @returns {string} - Arrow character
 */
function getArrowForDirection(fromRow, fromCol, toRow, toCol) {
    const dx = toCol - fromCol;
    const dy = toRow - fromRow;

    // Determine primary direction (prefer horizontal over vertical for diagonals)
    if (Math.abs(dx) > Math.abs(dy)) {
        // Primarily horizontal
        return dx > 0 ? ArrowSymbols.RIGHT : ArrowSymbols.LEFT;
    } else {
        // Primarily vertical or equal
        return dy > 0 ? ArrowSymbols.DOWN : ArrowSymbols.UP;
    }
}

/**
 * Get arrow symbol for edge end based on the longest segment near the endpoint
 * This shows the main flow direction rather than small adjustment segments
 * @param {Array<[number, number]>} waypoints - Edge waypoints
 * @param {boolean} isStart - true for start arrow, false for end arrow
 * @returns {string|null} - Arrow character or null
 */
function getArrowSymbolForEdge(waypoints, isStart = false) {
    if (!waypoints || waypoints.length < 2) {
        return null;
    }

    if (isStart) {
        // Start arrow: find longest segment in first few segments
        let maxLen = 0;
        let bestIdx = 0;
        const checkCount = Math.min(3, waypoints.length - 1); // Check first 3 segments

        for (let i = 0; i < checkCount; i++) {
            const [r1, c1] = waypoints[i];
            const [r2, c2] = waypoints[i + 1];
            const len = Math.abs(r2 - r1) + Math.abs(c2 - c1);
            if (len > maxLen) {
                maxLen = len;
                bestIdx = i;
            }
        }

        const [r1, c1] = waypoints[bestIdx];
        const [r2, c2] = waypoints[bestIdx + 1];
        return getArrowForDirection(r1, c1, r2, c2);
    } else {
        // End arrow: find longest segment in last few segments
        let maxLen = 0;
        let bestIdx = waypoints.length - 2;
        const startIdx = Math.max(0, waypoints.length - 4); // Check last 3 segments

        for (let i = startIdx; i < waypoints.length - 1; i++) {
            const [r1, c1] = waypoints[i];
            const [r2, c2] = waypoints[i + 1];
            const len = Math.abs(r2 - r1) + Math.abs(c2 - c1);
            if (len > maxLen) {
                maxLen = len;
                bestIdx = i;
            }
        }

        const [r1, c1] = waypoints[bestIdx];
        const [r2, c2] = waypoints[bestIdx + 1];
        const result = getArrowForDirection(r1, c1, r2, c2);

        // Debug for Query edge
        if (waypoints.length === 2 && r1 === 2 && c1 === 20) {
            console.log(`getArrowSymbolForEdge END: waypoints=[[${r1},${c1}],[${r2},${c2}]], arrow=${result}`);
        }

        return result;
    }
}

module.exports = {
    ArrowSymbols,
    getArrowForDirection,
    getArrowSymbolForEdge
};
