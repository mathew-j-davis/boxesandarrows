/**
 * EdgeRenderer - Renders edges onto TextCanvas
 *
 * Handles:
 * - Straight segments (horizontal, vertical)
 * - Multiple waypoints
 * - Different styles (solid, dashed)
 * - Different weights (light, heavy)
 * - Automatic intersection with nodes and other edges
 */

const { BoxFlags } = require('./text-box-drawing');
const GridCoordinate = require('../coordinates/grid-coordinate');

class EdgeRenderer {
    /**
     * @param {TextCanvas} canvas - Canvas to render onto
     * @param {object} config - Configuration {unitWidth, unitHeight, grid: {padding: {horizontal, vertical}}}
     */
    constructor(canvas, config = {}) {
        this.canvas = canvas;
        this.unitWidth = config.unitWidth || 8;
        this.unitHeight = config.unitHeight || 12;

        // Support new nested config.grid.padding structure
        if (config.grid && config.grid.padding) {
            this.paddingH = config.grid.padding.horizontal || 0;
            this.paddingV = config.grid.padding.vertical || 0;
        } else if (config.padding !== undefined) {
            // Backward compatibility: old flat padding
            this.paddingH = config.padding;
            this.paddingV = config.padding;
        } else {
            this.paddingH = 0;
            this.paddingV = 0;
        }
    }

    /**
     * Render an edge from waypoint list
     * @param {object} edge - Edge with waypoints: [[GridCoordinate, GridCoordinate], ...]
     * @param {string} pattern - 'solid' or 'dashed'
     * @param {string} weight - 'light' or 'heavy'
     */
    renderEdge(edge, pattern = 'solid', weight = 'light') {
        const waypoints = edge.waypoints || [];

        if (waypoints.length < 2) {
            throw new Error('Edge must have at least 2 waypoints');
        }

        // Determine style string for canvas
        const style = `${pattern}-${weight}`;

        // Render each segment between waypoints
        for (let i = 0; i < waypoints.length - 1; i++) {
            const [r1, c1] = waypoints[i];
            const [r2, c2] = waypoints[i + 1];

            const isFirstSegment = (i === 0);
            const isLastSegment = (i === waypoints.length - 2);

            this.renderSegment(r1, c1, r2, c2, style, isFirstSegment, isLastSegment);
        }
    }

    /**
     * Render a single segment between two grid coordinates
     * @param {GridCoordinate} rowStart
     * @param {GridCoordinate} colStart
     * @param {GridCoordinate} rowEnd
     * @param {GridCoordinate} colEnd
     * @param {string} style - e.g., 'solid-light', 'dashed-heavy'
     * @param {boolean} isFirstSegment - True if this is the first segment in the path
     * @param {boolean} isLastSegment - True if this is the last segment in the path
     */
    renderSegment(rowStart, colStart, rowEnd, colEnd, style, isFirstSegment = true, isLastSegment = true) {
        // Convert grid coordinates to absolute positions
        // Use paddingV for rows (vertical spacing), paddingH for columns (horizontal spacing)
        const row1 = Math.round(rowStart.toAbsolute(this.unitHeight, this.paddingV));
        const col1 = Math.round(colStart.toAbsolute(this.unitWidth, this.paddingH));
        const row2 = Math.round(rowEnd.toAbsolute(this.unitHeight, this.paddingV));
        const col2 = Math.round(colEnd.toAbsolute(this.unitWidth, this.paddingH));

        // Determine segment direction
        if (row1 === row2) {
            // Horizontal segment
            this.renderHorizontalSegment(row1, col1, col2, style, isFirstSegment, isLastSegment);
        } else if (col1 === col2) {
            // Vertical segment
            this.renderVerticalSegment(col1, row1, row2, style, isFirstSegment, isLastSegment);
        } else {
            // Diagonal - not yet supported
            throw new Error(`Diagonal segments not yet supported: (${row1},${col1}) to (${row2},${col2})`);
        }
    }

    /**
     * Render horizontal segment
     * Each position adds only the flag(s) for the actual line direction
     * Endpoints and waypoints get single direction, middles get both
     * For dashed style, skips positions to create visual gaps
     * @private
     */
    renderHorizontalSegment(row, col1, col2, style, isFirstSegment = true, isLastSegment = true) {
        const start = Math.min(col1, col2);
        const end = Math.max(col1, col2);

        for (let col = start; col <= end; col++) {
            let flags = BoxFlags.SPACE;

            // At the actual starting position
            if (col === col1) {
                // Add flag pointing toward col2
                flags = (col2 > col1) ? BoxFlags.RIGHT : BoxFlags.LEFT;
            }
            // At the actual ending position
            else if (col === col2) {
                // Add flag pointing back toward col1
                flags = (col2 > col1) ? BoxFlags.LEFT : BoxFlags.RIGHT;
            }
            // Middle positions (not start or end)
            else {
                // Add both horizontal directions
                flags = BoxFlags.LEFT | BoxFlags.RIGHT;
            }

            this.canvas.addFlags(row, col, flags, style);
        }
    }

    /**
     * Render vertical segment
     * Each position adds only the flag(s) for the actual line direction
     * Endpoints and waypoints get single direction, middles get both
     * For dashed style, skips positions to create visual gaps
     * @private
     */
    renderVerticalSegment(col, row1, row2, style, isFirstSegment = true, isLastSegment = true) {
        const start = Math.min(row1, row2);
        const end = Math.max(row1, row2);

        for (let row = start; row <= end; row++) {
            let flags = BoxFlags.SPACE;

            // At the actual starting position
            if (row === row1) {
                // Add flag pointing toward row2
                flags = (row2 > row1) ? BoxFlags.DOWN : BoxFlags.UP;
            }
            // At the actual ending position
            else if (row === row2) {
                // Add flag pointing back toward row1
                flags = (row2 > row1) ? BoxFlags.UP : BoxFlags.DOWN;
            }
            // Middle positions (not start or end)
            else {
                // Add both vertical directions
                flags = BoxFlags.UP | BoxFlags.DOWN;
            }

            this.canvas.addFlags(row, col, flags, style);
        }
    }

    /**
     * Render edge with simple row/col waypoints (no GridCoordinate)
     * Convenience method for testing
     * @param {Array<[number, number]>} waypoints - [[row, col], ...]
     * @param {string} pattern - 'solid' or 'dashed'
     * @param {string} weight - 'light' or 'heavy'
     */
    renderSimpleEdge(waypoints, pattern = 'solid', weight = 'light') {
        const style = `${pattern}-${weight}`;

        for (let i = 0; i < waypoints.length - 1; i++) {
            const [row1, col1] = waypoints[i];
            const [row2, col2] = waypoints[i + 1];

            const isFirstSegment = (i === 0);
            const isLastSegment = (i === waypoints.length - 2);

            if (row1 === row2) {
                // Horizontal
                this.renderHorizontalSegment(row1, col1, col2, style, isFirstSegment, isLastSegment);
            } else if (col1 === col2) {
                // Vertical
                this.renderVerticalSegment(col1, row1, row2, style, isFirstSegment, isLastSegment);
            } else {
                // Diagonal
                throw new Error(`Diagonal segments not yet supported: (${row1},${col1}) to (${row2},${col2})`);
            }
        }
    }
}

module.exports = EdgeRenderer;
