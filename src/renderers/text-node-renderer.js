/**
 * NodeRenderer - Renders nodes onto TextCanvas
 *
 * Handles:
 * - Node boundaries (box drawing characters via flags)
 * - Node fill (clearing interior flags)
 * - Labels (above, inside, below with alignment)
 * - Heavy/light styles for nested boxes
 */

const { BoxFlags } = require('./text-box-drawing');

class NodeRenderer {
    /**
     * @param {TextCanvas} canvas - Canvas to render onto
     */
    constructor(canvas) {
        this.canvas = canvas;
    }

    /**
     * Get effective dimensions accounting for node padding
     * Padding expands the node symmetrically around its center
     * @private
     * @param {object} node - Node with { row, col, width, height, padding }
     * @returns {{row: number, col: number, width: number, height: number}}
     */
    _getEffectiveDimensions(node) {
        const padding = node.padding || 0;

        return {
            row: node.row - padding,
            col: node.col - padding,
            width: node.width + (2 * padding),
            height: node.height + (2 * padding)
        };
    }

    /**
     * Render node boundary (adds flags to boundary positions)
     * Accounts for node.padding - border renders at expanded size
     * @param {object} node - Node with { row, col, width, height, shape, boxStyle, padding }
     */
    renderNodeBoundary(node) {
        const { row, col, width, height } = this._getEffectiveDimensions(node);

        // Skip if no shape (borderless label)
        if (node.shape === 'none') {
            return;
        }

        const style = node.boxStyle || 'light';

        // Top-left corner: lines go RIGHT and DOWN
        this.canvas.addFlags(row, col, BoxFlags.RIGHT | BoxFlags.DOWN, style);

        // Top-right corner: lines go LEFT and DOWN
        this.canvas.addFlags(row, col + width - 1, BoxFlags.LEFT | BoxFlags.DOWN, style);

        // Bottom-left corner: lines go RIGHT and UP
        this.canvas.addFlags(row + height - 1, col, BoxFlags.RIGHT | BoxFlags.UP, style);

        // Bottom-right corner: lines go LEFT and UP
        this.canvas.addFlags(row + height - 1, col + width - 1, BoxFlags.LEFT | BoxFlags.UP, style);

        // Top edge (horizontal = LEFT + RIGHT)
        for (let c = col + 1; c < col + width - 1; c++) {
            this.canvas.addFlags(row, c, BoxFlags.LEFT | BoxFlags.RIGHT, style);
        }

        // Bottom edge (horizontal = LEFT + RIGHT)
        for (let c = col + 1; c < col + width - 1; c++) {
            this.canvas.addFlags(row + height - 1, c, BoxFlags.LEFT | BoxFlags.RIGHT, style);
        }

        // Left edge (vertical = UP + DOWN)
        for (let r = row + 1; r < row + height - 1; r++) {
            this.canvas.addFlags(r, col, BoxFlags.UP | BoxFlags.DOWN, style);
        }

        // Right edge (vertical = UP + DOWN)
        for (let r = row + 1; r < row + height - 1; r++) {
            this.canvas.addFlags(r, col + width - 1, BoxFlags.UP | BoxFlags.DOWN, style);
        }
    }

    /**
     * Clear node interior (removes all flags from interior if hasFill)
     * Also removes inward-pointing flags at boundaries from BOTH light and heavy
     * This prevents any edges (light or heavy) from visually "entering" the filled node
     * Accounts for node.padding - clears entire padded area
     * @param {object} node - Node with { row, col, width, height, hasFill, padding }
     */
    clearNodeInterior(node) {
        // Only clear if node has fill
        if (!node.hasFill) {
            return;
        }

        const { row, col, width, height } = this._getEffectiveDimensions(node);

        // Step 1: Remove ALL flags from interior cells
        for (let r = row + 1; r < row + height - 1; r++) {
            for (let c = col + 1; c < col + width - 1; c++) {
                this.canvas.removeFlags(r, c, BoxFlags.ALL);
            }
        }

        // Step 2: Remove inward-pointing flags at boundaries
        // This happens for BOTH light_flags and heavy_flags (removeFlags clears both)
        // Fill is fill - no "light fill" vs "heavy fill"

        // Left edge: remove RIGHT flag (points into interior)
        for (let r = row + 1; r < row + height - 1; r++) {
            this.canvas.removeFlags(r, col, BoxFlags.RIGHT);
        }

        // Right edge: remove LEFT flag (points into interior)
        for (let r = row + 1; r < row + height - 1; r++) {
            this.canvas.removeFlags(r, col + width - 1, BoxFlags.LEFT);
        }

        // Top edge: remove DOWN flag (points into interior)
        for (let c = col + 1; c < col + width - 1; c++) {
            this.canvas.removeFlags(row, c, BoxFlags.DOWN);
        }

        // Bottom edge: remove UP flag (points into interior)
        for (let c = col + 1; c < col + width - 1; c++) {
            this.canvas.removeFlags(row + height - 1, c, BoxFlags.UP);
        }
    }

    /**
     * Render all labels for node (above, inside, below)
     * label_above/below use padded dimensions (outside padded border)
     * label (inside) uses content dimensions (inside padding, centered in content area)
     * @param {object} node - Node with label properties and optional padding
     */
    renderLabels(node) {
        const effective = this._getEffectiveDimensions(node);
        const { row, col, width, height } = node;  // Content dimensions (without padding)

        // Label above node (outside padded border, uses padded width)
        if (node.label_above) {
            const labelRow = effective.row - 1;
            const labelCol = this._getLabelCol(effective.col, effective.width, node.label_above, node.label_above_align, false);
            this._placeText(labelRow, labelCol, node.label_above);
        }

        // Label inside node (inside content area, centered in original dimensions)
        if (node.label && node.shape !== 'none') {
            const labelRow = row + Math.floor(height / 2);
            const labelCol = this._getLabelCol(col, width, node.label, node.label_align, true);
            this._placeText(labelRow, labelCol, node.label);
        }

        // Label below node (outside padded border, uses padded width)
        if (node.label_below) {
            const labelRow = effective.row + effective.height;
            const labelCol = this._getLabelCol(effective.col, effective.width, node.label_below, node.label_below_align, false);
            this._placeText(labelRow, labelCol, node.label_below);
        }

        // If shape is 'none', just render label at position (no padding applies)
        if (node.shape === 'none' && node.label) {
            const labelCol = this._getLabelCol(col, width, node.label, node.label_align, false);
            this._placeText(row, labelCol, node.label);
        }
    }

    /**
     * Calculate column for label based on alignment
     * @private
     * @param {number} nodeCol - Node's column
     * @param {number} nodeWidth - Node's width
     * @param {string} text - Text to place
     * @param {string} align - 'left', 'center', 'right'
     * @param {boolean} interior - true if inside box boundary (accounts for border)
     * @returns {number} - Column to start text
     */
    _getLabelCol(nodeCol, nodeWidth, text, align = 'center', interior = false) {
        const textLen = text.length;

        // For interior labels, account for 1 character border on each side
        const availableWidth = interior ? nodeWidth - 2 : nodeWidth;
        const startCol = interior ? nodeCol + 1 : nodeCol;

        switch (align) {
            case 'left':
                return startCol;
            case 'right':
                return startCol + availableWidth - textLen;
            case 'center':
            default:
                return startCol + Math.floor((availableWidth - textLen) / 2);
        }
    }

    /**
     * Place text string onto canvas (each character as text overlay)
     * @private
     * @param {number} row - Row position
     * @param {number} col - Starting column
     * @param {string} text - Text to place
     */
    _placeText(row, col, text) {
        for (let i = 0; i < text.length; i++) {
            this.canvas.setText(row, col + i, text[i]);
        }
    }

    /**
     * Render complete node (all layers)
     * @param {object} node - Node to render
     */
    renderNode(node) {
        // Layer 1: Boundary
        this.renderNodeBoundary(node);

        // Layer 2: Fill (clears interior)
        this.clearNodeInterior(node);

        // Layer 3: Labels (last so they overlay everything)
        this.renderLabels(node);
    }
}

module.exports = NodeRenderer;
