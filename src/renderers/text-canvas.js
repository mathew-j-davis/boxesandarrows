/**
 * TextCanvas - Grid-based layered text rendering with directional flags
 *
 * CRITICAL ARCHITECTURE:
 * - Grid coordinates are CENTER POINTS with directional flags (not cells)
 * - Flags are ADDITIVE (OR operation) for merging
 * - Flags can be REMOVED (AND NOT operation) for fill
 * - Text overlay ALWAYS overrides flags
 * - Convert to string ONLY at the END via render()
 * - Extensible style system via StyleRegistry
 *
 * Based on chesh rendering architecture, adapted for JavaScript
 */

const { BoxFlags } = require('./text-box-drawing');
const { defaultRegistry } = require('./style-registry');

/**
 * Grid cell storing directional flags and optional text overlay
 *
 * Architecture: Flexible layer-based flag storage
 * - Each style layer (solid-light, dashed-heavy, etc.) stores flags independently
 * - StyleRegistry handles character selection and blending
 * - Extensible to new styles without modifying GridCell
 */
class GridCell {
    /**
     * @param {StyleRegistry} [registry] - Style registry to use (defaults to global)
     */
    constructor(registry = null) {
        // Direction flags stored per layer
        // Map: layerName -> flags
        this.flagLayers = new Map();

        // Position in grid (needed for pattern calculation)
        this.row = 0;
        this.col = 0;

        // Overlay content (takes priority over flags)
        this.text = null;  // null = use flags, string = use text

        // Style registry for character selection
        this.registry = registry || defaultRegistry;
    }

    /**
     * Add direction flags (OR operation)
     * @param {number} newFlags - Flags to add (bitwise OR)
     * @param {string} style - 'light', 'heavy', 'solid-light', 'solid-heavy', 'dashed-light', 'dashed-heavy'
     */
    addFlags(newFlags, style = 'solid-light') {
        // Normalize style name (backward compatibility)
        const layerName = this.registry.normalizeStyleName(style);

        // Get current flags for this layer
        const currentFlags = this.flagLayers.get(layerName) || BoxFlags.SPACE;

        // Add new flags (bitwise OR)
        this.flagLayers.set(layerName, currentFlags | newFlags);
    }

    /**
     * Remove direction flags (AND NOT operation)
     * Removes from ALL layers
     * @param {number} removeFlags - Flags to remove
     */
    removeFlags(removeFlags) {
        // Remove from all layers
        for (const [layerName, currentFlags] of this.flagLayers.entries()) {
            this.flagLayers.set(layerName, currentFlags & ~removeFlags);
        }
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
     * Uses StyleRegistry to select character based on active layers
     * Priority: text overlay > registry selection
     * @returns {string} - Character to render
     */
    getFinalChar() {
        // Priority 1: Text overlay
        if (this.text !== null) {
            return this.text;
        }

        // Priority 2: Use registry to select character from active layers
        return this.registry.selectCharacter(this.flagLayers, this.row, this.col);
    }

    /**
     * Backward compatibility: get combined light flags
     * @returns {number}
     */
    get light_flags() {
        const solidLight = this.flagLayers.get('solid-light') || BoxFlags.SPACE;
        const dashedLight = this.flagLayers.get('dashed-light') || BoxFlags.SPACE;
        return solidLight | dashedLight;
    }

    /**
     * Backward compatibility: get combined heavy flags
     * @returns {number}
     */
    get heavy_flags() {
        const solidHeavy = this.flagLayers.get('solid-heavy') || BoxFlags.SPACE;
        const dashedHeavy = this.flagLayers.get('dashed-heavy') || BoxFlags.SPACE;
        return solidHeavy | dashedHeavy;
    }

    /**
     * Backward compatibility: get solid light flags
     * @returns {number}
     */
    get solid_light_flags() {
        return this.flagLayers.get('solid-light') || BoxFlags.SPACE;
    }

    /**
     * Backward compatibility: get solid heavy flags
     * @returns {number}
     */
    get solid_heavy_flags() {
        return this.flagLayers.get('solid-heavy') || BoxFlags.SPACE;
    }

    /**
     * Backward compatibility: get dashed light flags
     * @returns {number}
     */
    get dashed_light_flags() {
        return this.flagLayers.get('dashed-light') || BoxFlags.SPACE;
    }

    /**
     * Backward compatibility: get dashed heavy flags
     * @returns {number}
     */
    get dashed_heavy_flags() {
        return this.flagLayers.get('dashed-heavy') || BoxFlags.SPACE;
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
     * Clear text overlay at cell (set to null)
     * @param {number} row - Row position
     * @param {number} col - Column position
     */
    clearText(row, col) {
        const key = `${row},${col}`;
        const cell = this.grid.get(key);
        if (cell) {
            cell.setText(null);
        }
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
