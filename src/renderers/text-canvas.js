/**
 * TextCanvas - Grid-based layered text rendering with directional flags
 *
 * CRITICAL ARCHITECTURE:
 * - Grid coordinates are CENTER POINTS with directional flags (not cells)
 * - Flags are ADDITIVE (OR operation) for merging
 * - Flags can be REMOVED (AND NOT operation) for fill
 * - Text overlay ALWAYS overrides flags
 * - Convert to string ONLY at the END via render()
 *
 * Based on chesh rendering architecture, adapted for JavaScript
 */

const { BoxFlags, getBoxCharacter } = require('./text-box-drawing');

/**
 * Grid cell storing directional flags (separate for each style/pattern) and optional text overlay
 *
 * Architecture: Separate stores for each style×pattern combination
 * - solid_light_flags, solid_heavy_flags (nodes, solid edges)
 * - dashed_light_flags, dashed_heavy_flags (dashed edges)
 * - Pattern rendering applied at getFinalChar() time
 */
class GridCell {
    constructor() {
        // Direction flags: which directions have lines FROM this center point
        // Tracked separately for each style×pattern combination
        this.solid_light_flags = BoxFlags.SPACE;   // 0 = no solid light lines
        this.solid_heavy_flags = BoxFlags.SPACE;   // 0 = no solid heavy lines
        this.dashed_light_flags = BoxFlags.SPACE;  // 0 = no dashed light lines
        this.dashed_heavy_flags = BoxFlags.SPACE;  // 0 = no dashed heavy lines

        // Position in grid (needed for dash pattern calculation)
        this.row = 0;
        this.col = 0;

        // Overlay content (takes priority over flags)
        this.text = null;  // null = use flags, string = use text
    }

    /**
     * Add direction flags (OR operation)
     * @param {number} newFlags - Flags to add (bitwise OR)
     * @param {string} style - 'light', 'heavy', 'solid-light', 'solid-heavy', 'dashed-light', 'dashed-heavy'
     */
    addFlags(newFlags, style = 'solid-light') {
        // Normalize style name (backward compatibility)
        if (style === 'light') style = 'solid-light';
        if (style === 'heavy') style = 'solid-heavy';

        switch (style) {
            case 'solid-light':
                this.solid_light_flags |= newFlags;
                break;
            case 'solid-heavy':
                this.solid_heavy_flags |= newFlags;
                break;
            case 'dashed-light':
                this.dashed_light_flags |= newFlags;
                break;
            case 'dashed-heavy':
                this.dashed_heavy_flags |= newFlags;
                break;
            default:
                this.solid_light_flags |= newFlags;
        }
    }

    /**
     * Remove direction flags (AND NOT operation)
     * Removes from ALL style stores (solid and dashed, light and heavy)
     * @param {number} removeFlags - Flags to remove
     */
    removeFlags(removeFlags) {
        this.solid_light_flags &= ~removeFlags;
        this.solid_heavy_flags &= ~removeFlags;
        this.dashed_light_flags &= ~removeFlags;
        this.dashed_heavy_flags &= ~removeFlags;
    }

    /**
     * Set overlay text (overrides flags)
     * @param {string} text - Single character or null to clear
     */
    setText(text) {
        this.text = text;
    }

    /**
     * Get final character for rendering
     * Priority: text overlay > solid > dashed > space
     * Special: Pure dashed segments use special characters (╴ for horizontal, ╎ for vertical)
     * Intersections/corners always use normal junction characters
     * @returns {string} - Character to render
     */
    getFinalChar() {
        // Priority 1: Text overlay
        if (this.text !== null) {
            return this.text;
        }

        // Priority 2: Merge solid and dashed (solid takes priority)
        const final_light = this.solid_light_flags | this.dashed_light_flags;
        const final_heavy = this.solid_heavy_flags | this.dashed_heavy_flags;

        // If nothing, return space
        if (final_light === BoxFlags.SPACE && final_heavy === BoxFlags.SPACE) {
            return ' ';
        }

        // Priority 3: Check for PURE dashed segments (no solid, no intersections)
        // These get special dashed characters instead of normal lines
        if (this.solid_light_flags === BoxFlags.SPACE &&
            this.solid_heavy_flags === BoxFlags.SPACE) {

            // Pure horizontal light dashed (LEFT|RIGHT only, no other flags)
            if (this.dashed_light_flags === BoxFlags.HORIZONTAL &&
                this.dashed_heavy_flags === BoxFlags.SPACE) {
                return '╴';  // Left-only stub creates dashed appearance
            }

            // Pure vertical light dashed (UP|DOWN only, no other flags)
            if (this.dashed_light_flags === BoxFlags.VERTICAL &&
                this.dashed_heavy_flags === BoxFlags.SPACE) {
                return '╎';  // U+254E Box Drawings Light Dashed Vertical
            }

            // Pure horizontal heavy dashed
            if (this.dashed_heavy_flags === BoxFlags.HORIZONTAL &&
                this.dashed_light_flags === BoxFlags.SPACE) {
                return '╸';  // Heavy left-only stub
            }

            // Pure vertical heavy dashed
            if (this.dashed_heavy_flags === BoxFlags.VERTICAL &&
                this.dashed_light_flags === BoxFlags.SPACE) {
                return '╏';  // U+254F Box Drawings Heavy Dashed Vertical
            }
        }

        // Priority 4: Everything else (corners, intersections, solid lines)
        // Use normal box-drawing character lookup
        return getBoxCharacter(final_light, final_heavy);
    }

    /**
     * Backward compatibility: get combined light flags
     * @returns {number}
     */
    get light_flags() {
        return this.solid_light_flags | this.dashed_light_flags;
    }

    /**
     * Backward compatibility: get combined heavy flags
     * @returns {number}
     */
    get heavy_flags() {
        return this.solid_heavy_flags | this.dashed_heavy_flags;
    }
}


/**
 * TextCanvas - Sparse grid for layered text rendering
 *
 * Key operations:
 * - addFlags(row, col, flags, style) - Add directional flags (merges via OR)
 * - removeFlags(row, col, flags) - Remove directional flags (clears via AND NOT)
 * - setText(row, col, text) - Set text overlay (overrides flags)
 * - render() - Convert entire grid to string (call ONCE at the end)
 */
class TextCanvas {
    constructor() {
        // Map: "row,col" -> GridCell
        this.grid = new Map();

        // Bounds tracking for efficient rendering
        this.minRow = Infinity;
        this.maxRow = -Infinity;
        this.minCol = Infinity;
        this.maxCol = -Infinity;
    }

    /**
     * Get or create cell at position
     * @private
     * @param {number} row - Row position
     * @param {number} col - Column position
     * @returns {GridCell} - Cell at position
     */
    _getCell(row, col) {
        const key = `${row},${col}`;
        if (!this.grid.has(key)) {
            const cell = new GridCell();
            cell.row = row;
            cell.col = col;
            this.grid.set(key, cell);
            this._updateBounds(row, col);
        }
        return this.grid.get(key);
    }

    /**
     * Add direction flags to cell (additive - merges with existing)
     * @param {number} row - Row position
     * @param {number} col - Column position
     * @param {number} flags - Direction flags to add
     * @param {string} [style='light'] - 'light' or 'heavy' style
     */
    addFlags(row, col, flags, style = 'light') {
        const cell = this._getCell(row, col);
        cell.addFlags(flags, style);  // Pass style to GridCell
    }

    /**
     * Remove direction flags from cell (subtractive - clears via AND NOT)
     * @param {number} row - Row position
     * @param {number} col - Column position
     * @param {number} flags - Direction flags to remove
     */
    removeFlags(row, col, flags) {
        const cell = this._getCell(row, col);
        cell.removeFlags(flags);
    }

    /**
     * Set text overlay at cell (overrides flags)
     * @param {number} row - Row position
     * @param {number} col - Column position
     * @param {string} text - Single character to place
     */
    setText(row, col, text) {
        const cell = this._getCell(row, col);
        cell.setText(text);
    }

    /**
     * Get cell at position (without creating)
     * @param {number} row - Row position
     * @param {number} col - Column position
     * @returns {GridCell|null} - Cell or null if doesn't exist
     */
    getCell(row, col) {
        const key = `${row},${col}`;
        return this.grid.get(key) || null;
    }

    /**
     * Check if cell exists at position
     * @param {number} row - Row position
     * @param {number} col - Column position
     * @returns {boolean}
     */
    hasCell(row, col) {
        return this.grid.has(`${row},${col}`);
    }

    /**
     * Get bounds of canvas
     * @returns {{minRow: number, maxRow: number, minCol: number, maxCol: number}}
     */
    getBounds() {
        if (this.grid.size === 0) {
            return { minRow: 0, maxRow: 0, minCol: 0, maxCol: 0 };
        }
        return {
            minRow: this.minRow,
            maxRow: this.maxRow,
            minCol: this.minCol,
            maxCol: this.maxCol
        };
    }

    /**
     * FINAL RENDER: Convert entire grid to string
     * Call this ONCE at the end after all layers are built
     * @param {{minRow: number, maxRow: number, minCol: number, maxCol: number}} [bounds] - Optional custom bounds
     * @returns {string} - Text representation with newlines
     */
    render(bounds = null) {
        const { minRow, maxRow, minCol, maxCol } = bounds || this.getBounds();

        if (this.grid.size === 0) {
            return '';
        }

        const lines = [];

        // Render ALL rows (including empty)
        for (let row = minRow; row <= maxRow; row++) {
            let line = '';

            // Render ALL columns (including empty)
            for (let col = minCol; col <= maxCol; col++) {
                const cell = this.getCell(row, col);

                if (cell) {
                    // Cell exists - get its final character
                    line += cell.getFinalChar();
                } else {
                    // No cell - use space (preserves layout!)
                    line += ' ';
                }
            }

            // Trim trailing spaces per line
            lines.push(line.trimEnd());
        }

        // Remove trailing empty lines
        while (lines.length > 0 && lines[lines.length - 1] === '') {
            lines.pop();
        }

        return lines.join('\n');
    }

    /**
     * Clear all cells
     */
    clear() {
        this.grid.clear();
        this.minRow = Infinity;
        this.maxRow = -Infinity;
        this.minCol = Infinity;
        this.maxCol = -Infinity;
    }

    /**
     * Update bounds for new cell position
     * @private
     */
    _updateBounds(row, col) {
        this.minRow = Math.min(this.minRow, row);
        this.maxRow = Math.max(this.maxRow, row);
        this.minCol = Math.min(this.minCol, col);
        this.maxCol = Math.max(this.maxCol, col);
    }
}

module.exports = { TextCanvas, GridCell };
