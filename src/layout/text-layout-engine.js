const LayoutEngine = require('./layout-engine');
const { parseSpacing } = require('../geometry/spacing-notation');
const { parsePadding } = require('../geometry/padding');

/**
 * Text layout engine for discrete character-based coordinate systems
 * Used by text/ASCII renderers
 *
 * Characteristics:
 * - Integer character positions
 * - Grid padding in characters
 * - Node padding using spacing notation (grid units or explicit chars)
 * - Boxes sized to fit text content
 */
class TextLayoutEngine extends LayoutEngine {
    constructor(styleHandler, options = {}) {
        super(styleHandler, options);
        this.textConfig = null;
    }

    /**
     * Calculate text layout for all nodes and edges
     */
    calculateLayout(nodes, edges) {
        // Get text-specific configuration
        this.textConfig = this.styleHandler.getTextConfig();

        // Phase 1: Calculate node positions/dimensions
        this.calculateNodeLayout(nodes);

        // Phase 2: Calculate edge connection points (if edges exist)
        if (edges && edges.length > 0) {
            this.calculateEdgeLayout(edges, nodes);
        }

        return { nodes, edges };
    }

    /**
     * Extract node name from a reference
     */
    extractNodeName(reference) {
        if (!reference || typeof reference !== 'string') return null;
        return reference.split('.')[0];
    }

    /**
     * Get all dependencies for a node
     */
    getNodeDependencies(node) {
        const deps = new Set();

        // Position dependencies
        if (node.at) deps.add(this.extractNodeName(node.at));
        if (node.position_of) deps.add(this.extractNodeName(node.position_of));
        if (node.x_of) deps.add(this.extractNodeName(node.x_of));
        if (node.y_of) deps.add(this.extractNodeName(node.y_of));

        // Dimension dependencies
        if (node.w_of) deps.add(this.extractNodeName(node.w_of));
        if (node.h_of) deps.add(this.extractNodeName(node.h_of));
        if (node.w_from) deps.add(this.extractNodeName(node.w_from));
        if (node.w_to) deps.add(this.extractNodeName(node.w_to));
        if (node.h_from) deps.add(this.extractNodeName(node.h_from));
        if (node.h_to) deps.add(this.extractNodeName(node.h_to));

        deps.delete(null);
        return Array.from(deps);
    }

    /**
     * Topologically sort nodes by dependencies
     */
    topologicalSort(nodes) {
        const sorted = [];
        const visited = new Set();
        const visiting = new Set();

        const visit = (nodeName) => {
            if (visited.has(nodeName)) return;
            if (visiting.has(nodeName)) {
                console.warn(`Circular dependency detected involving node "${nodeName}"`);
                return;
            }

            visiting.add(nodeName);
            const node = nodes.get(nodeName);
            if (node) {
                const deps = this.getNodeDependencies(node);
                for (const dep of deps) {
                    if (nodes.has(dep)) {
                        visit(dep);
                    }
                }
            }
            visiting.delete(nodeName);
            visited.add(nodeName);
            sorted.push(nodeName);
        };

        for (const nodeName of nodes.keys()) {
            visit(nodeName);
        }

        return sorted;
    }

    /**
     * Calculate layout for all nodes
     */
    calculateNodeLayout(nodes) {
        const sortedNames = this.topologicalSort(nodes);

        for (const nodeName of sortedNames) {
            const node = nodes.get(nodeName);
            this.calculateNodePositionAndDimensions(node, nodes);
        }
    }

    /**
     * Calculate anchor vector for a node
     */
    calculateAnchorVector(node) {
        const { Direction } = require('../geometry/direction');

        // Check explicit anchor on node
        if (node.anchor && typeof node.anchor === 'string') {
            return Direction.getVector(node.anchor);
        }

        // Get from style system
        const anchor = this.styleHandler.getStyleValueWithNamesStringAndModifyWithDefault(
            node.style,
            'node.object.anchor',
            [],
            false,
            'center'
        );

        return Direction.getVector(anchor);
    }

    /**
     * Calculate position and dimensions for a single node
     */
    calculateNodePositionAndDimensions(node, allNodes) {
        // Get text scale config
        const scaleX = this.textConfig.scale.position.x;  // chars per grid unit
        const scaleY = this.textConfig.scale.position.y;  // lines per grid unit
        const sizeScaleW = this.textConfig.scale.size.w;
        const sizeScaleH = this.textConfig.scale.size.h;

        // Get grid padding in characters
        const gridPaddingH = this.textConfig.grid.padding.horizontal;
        const gridPaddingV = this.textConfig.grid.padding.vertical;

        // Calculate base position (in grid units from CSV)
        let x = node.x || 0;
        let y = node.y || 0;

        // Calculate anchor vector BEFORE dimensions
        const anchorVector = this.calculateAnchorVector(node);
        node.anchorVector = anchorVector;

        // Convert position to characters using grid padding formula
        const xGridCellsPassed = Math.floor(x);
        const yGridCellsPassed = Math.floor(y);

        const col = Math.round(x * scaleX + xGridCellsPassed * gridPaddingH);
        const row = Math.round(y * scaleY + yGridCellsPassed * gridPaddingV);

        // Calculate base dimensions (in grid units from CSV)
        let width = node.width || 1;
        let height = node.height || 1;

        // Calculate which gridlines the BASE node (without padding) crosses
        let gapsH = 0;
        let gapsV = 0;

        if (gridPaddingH > 0) {
            let leftEdge, rightEdge;
            if (anchorVector.x === 0) {
                // Center anchor
                leftEdge = x - width / 2;
                rightEdge = x + width / 2;
            } else {
                // NW/NE anchor
                leftEdge = x;
                rightEdge = x + width;
            }
            const firstGridline = Math.floor(leftEdge) + 1;
            const lastGridline = Math.ceil(rightEdge) - 1;
            gapsH = Math.max(0, lastGridline - firstGridline + 1);
        }

        if (gridPaddingV > 0) {
            let topEdge, bottomEdge;
            if (anchorVector.y === 0) {
                // Center anchor
                topEdge = y - height / 2;
                bottomEdge = y + height / 2;
            } else {
                // NW/SW anchor
                topEdge = y;
                bottomEdge = y + height;
            }
            const firstGridline = Math.floor(topEdge) + 1;
            const lastGridline = Math.ceil(bottomEdge) - 1;
            gapsV = Math.max(0, lastGridline - firstGridline + 1);
        }

        // Calculate dimensions in characters
        const baseW = Math.round(width * sizeScaleW);
        const baseH = Math.round(height * sizeScaleH);
        const gridPaddingAddedW = gapsH * gridPaddingH;
        const gridPaddingAddedH = gapsV * gridPaddingV;

        // Parse geometric padding (affects position and size)
        // For text output: text_padding_* OVERRIDES padding_* (not additive)
        // Each can have per-side values (padding_left, padding_top, etc.)

        // Helper to get padding value with override logic (preserves string for spacing notation)
        // text_padding_* overrides padding_* for text rendering
        const getPaddingValue = (node, side) => {
            // Check text_padding_* first (override)
            const textSideKey = `text_padding_${side}`;
            if (node[textSideKey] !== undefined && node[textSideKey] !== '') {
                return node[textSideKey];
            }

            // Check text_padding uniform
            if (node.text_padding !== undefined && node.text_padding !== '') {
                return node.text_padding;
            }

            // Fall back to padding_* (base)
            const baseSideKey = `padding_${side}`;
            if (node[baseSideKey] !== undefined && node[baseSideKey] !== '') {
                return node[baseSideKey];
            }

            // Fall back to padding uniform
            return node.padding || 0;
        };

        // Helper to safely parse spacing (handles 0, empty, or string values with units)
        const safeParseSpacing = (value, scale) => {
            if (!value || value === 0 || value === '' || value === '0') return 0;
            return parseSpacing(value).toCharacters(scale);
        };

        // Get final padding values for each side (text_padding overrides padding)
        const paddingLeft = getPaddingValue(node, 'left');
        const paddingTop = getPaddingValue(node, 'top');
        const paddingRight = getPaddingValue(node, 'right');
        const paddingBottom = getPaddingValue(node, 'bottom');

        // Convert padding to characters
        const paddingCharsLeft = Math.round(safeParseSpacing(paddingLeft, sizeScaleW));
        const paddingCharsRight = Math.round(safeParseSpacing(paddingRight, sizeScaleW));
        const paddingCharsTop = Math.round(safeParseSpacing(paddingTop, sizeScaleH));
        const paddingCharsBottom = Math.round(safeParseSpacing(paddingBottom, sizeScaleH));

        // Total padding for dimensions
        const nodePaddingW = paddingCharsLeft + paddingCharsRight;
        const nodePaddingH = paddingCharsTop + paddingCharsBottom;

        const finalWidth = baseW + gridPaddingAddedW + nodePaddingW;
        const finalHeight = baseH + gridPaddingAddedH + nodePaddingH;

        // Adjust ANCHOR position for GEOMETRIC padding (same logic as SVG, just quantized)
        // Use appropriate side based on anchor direction
        let anchorCol = col;
        let anchorRow = row;

        const hasPadding = nodePaddingW > 0 || nodePaddingH > 0;

        if (hasPadding) {
            // Determine which padding side to use based on anchor
            // For X: west (-1) uses left, east (+1) uses right, center (0) uses average
            let paddingX;
            if (anchorVector.x < 0) {
                paddingX = paddingCharsLeft;  // West anchor
            } else if (anchorVector.x > 0) {
                paddingX = paddingCharsRight;  // East anchor
            } else {
                paddingX = (paddingCharsLeft + paddingCharsRight) / 2;  // Center anchor
            }

            // For Y: north (+1) uses top, south (-1) uses bottom, center (0) uses average
            let paddingY;
            if (anchorVector.y > 0) {
                paddingY = paddingCharsTop;  // North anchor (math coords)
            } else if (anchorVector.y < 0) {
                paddingY = paddingCharsBottom;  // South anchor (math coords)
            } else {
                paddingY = (paddingCharsTop + paddingCharsBottom) / 2;  // Center anchor
            }

            // Apply position adjustment
            anchorCol = col + anchorVector.x * Math.round(paddingX);
            anchorRow = row - anchorVector.y * Math.round(paddingY);  // Flip y for screen coordinates
        }

        // Convert anchor position to top-left position (for text rendering)
        // The anchor can be at any point (NW, center, SE, etc), but we need top-left for rendering
        // With asymmetric padding, we must account for how padding is distributed

        // Calculate how far the anchor is from the top-left corner
        // This depends on the anchor position and the padding on each side
        let anchorOffsetCol, anchorOffsetRow;

        if (anchorVector.x === -1) {
            // West anchor: anchor is at left edge (no offset)
            anchorOffsetCol = 0;
        } else if (anchorVector.x === 1) {
            // East anchor: anchor is at right edge (full width offset)
            anchorOffsetCol = finalWidth;
        } else {
            // Center anchor: anchor is at center of base content + left padding
            anchorOffsetCol = paddingCharsLeft + (baseW + gridPaddingAddedW) / 2;
        }

        if (anchorVector.y === 1) {
            // North anchor: anchor is at top edge (no offset)
            anchorOffsetRow = 0;
        } else if (anchorVector.y === -1) {
            // South anchor: anchor is at bottom edge (full height offset)
            anchorOffsetRow = finalHeight;
        } else {
            // Center anchor: anchor is at center of base content + top padding
            anchorOffsetRow = paddingCharsTop + (baseH + gridPaddingAddedH) / 2;
        }

        const topLeftCol = anchorCol - anchorOffsetCol;
        const topLeftRow = anchorRow - anchorOffsetRow;

        // Store calculated values (top-left position for rendering)
        node.row = Math.round(topLeftRow);
        node.col = Math.round(topLeftCol);
        node.width = finalWidth;
        node.height = finalHeight;

        // Store the per-side padding amounts (for label rendering awareness)
        node.paddingChars = {
            left: paddingCharsLeft,
            top: paddingCharsTop,
            right: paddingCharsRight,
            bottom: paddingCharsBottom,
            // Keep horizontal/vertical for backward compatibility
            horizontal: Math.round((paddingCharsLeft + paddingCharsRight) / 2),
            vertical: Math.round((paddingCharsTop + paddingCharsBottom) / 2)
        };
    }

    /**
     * Get position of named anchor on node's padded boundary
     * @param {Object} node - Node with row, col, width, height (padded dimensions in characters)
     * @param {string} anchorName - Named anchor: "e", "w", "nw", "center", etc.
     * @returns {{row: number, col: number}} - Position in character coordinates
     */
    getTextAnchorPosition(node, anchorName) {
        const { Direction } = require('../geometry/direction');
        const directionVector = Direction.getVector(anchorName);

        // Direction vector in math coords: x ∈ [-1, +1], y ∈ [-1, +1]
        // Convert to position on padded boundary:
        // - West (x=-1) → left edge (col=node.col)
        // - East (x=1) → right edge (col=node.col+width-1)  [last column, zero-indexed]
        // - Center (x=0) → middle (col=node.col+(width-1)/2)
        // - North (y=1) → top edge (row=node.row)
        // - South (y=-1) → bottom edge (row=node.row+height-1)  [last row, zero-indexed]
        // - Middle (y=0) → center (row=node.row+(height-1)/2)

        const col = node.col + (directionVector.x + 1) / 2 * (node.width - 1);
        const row = node.row + (1 - directionVector.y) / 2 * (node.height - 1);

        return { row: Math.round(row), col: Math.round(col) };
    }

    /**
     * Auto-detect anchor based on node positions
     * Prefers orthogonal directions (w,n,e,s) over diagonal (nw,ne,sw,se) for cleaner routing
     * @param {Object} fromNode - Source node
     * @param {Object} toNode - Target node
     * @returns {string} - Anchor name like "e", "w", "n", "s"
     */
    autoDetectAnchor(fromNode, toNode) {
        const { Direction } = require('../geometry/direction');

        // Calculate direction from fromNode to toNode
        let dx = toNode.col - fromNode.col;
        let dy = toNode.row - fromNode.row;

        // Check for Y overlap - if nodes overlap vertically, use only horizontal direction
        const fromTop = fromNode.row;
        const fromBottom = fromNode.row + fromNode.height;
        const toTop = toNode.row;
        const toBottom = toNode.row + toNode.height;

        const yOverlap = !(toBottom < fromTop || toTop > fromBottom);
        if (yOverlap) {
            dy = 0;  // Force horizontal direction
        }

        // Check for X overlap - if nodes overlap horizontally, use only vertical direction
        const fromLeft = fromNode.col;
        const fromRight = fromNode.col + fromNode.width;
        const toLeft = toNode.col;
        const toRight = toNode.col + toNode.width;

        const xOverlap = !(toRight < fromLeft || toLeft > fromRight);
        if (xOverlap) {
            dx = 0;  // Force vertical direction
        }

        // Prefer orthogonal over diagonal: use whichever axis has larger difference
        // This creates cleaner routing with horizontal/vertical anchors only
        if (dx !== 0 && dy !== 0) {
            if (Math.abs(dx) > Math.abs(dy)) {
                dy = 0;  // Go purely horizontal
            } else {
                dx = 0;  // Go purely vertical
            }
        }

        // Note: dy is positive going down (screen coords), so flip for math coords
        return Direction.getDirectionName(dx, -dy);
    }

    /**
     * Apply offset to position in grid units or explicit characters
     * @param {number} baseValue - Base position (row or col)
     * @param {number|string} offset - Offset in grid units or "Nc" format
     * @param {number} scale - Characters per grid unit
     * @returns {number} - Offset position
     */
    applyOffset(baseValue, offset, scale) {
        if (!offset) return baseValue;

        const offsetValue = parseSpacing(offset);
        const chars = offsetValue.toCharacters(scale);

        return baseValue + chars;
    }

    /**
     * Calculate waypoints for edge
     * @param {Object} edge - Edge with waypoints array
     * @param {Object} startPos - Start position {row, col}
     * @param {Object} endPos - End position {row, col}
     * @param {Map} nodes - All nodes for position_of references
     * @returns {Array<[number, number]>} - Calculated waypoints as [row, col] pairs
     */
    calculateWaypoints(edge, startPos, endPos, nodes) {
        if (!edge.waypoints || edge.waypoints.length === 0) {
            return null;
        }

        // Debug: check if waypoints is actually an array of objects
        if (typeof edge.waypoints === 'string') {
            console.warn('Waypoints is a string, should be parsed array:', edge.waypoints);
            try {
                edge.waypoints = JSON.parse(edge.waypoints);
            } catch (e) {
                console.warn('Failed to parse waypoints string');
                return null;
            }
        }

        const scaleX = this.textConfig.scale.position.x;  // chars per grid unit
        const scaleY = this.textConfig.scale.position.y;  // lines per grid unit

        const calculatedWaypoints = [];

        for (const waypoint of edge.waypoints) {
            let row, col;

            // Check if this is actually a waypoint object
            if (typeof waypoint !== 'object' || waypoint === null) {
                console.warn(`Invalid waypoint (not an object): ${JSON.stringify(waypoint)}`);
                continue;
            }

            // Check if waypoint uses position_of (relative positioning)
            if (waypoint.position_of) {
                const posRef = waypoint.position_of.toLowerCase();

                if (posRef === 'start' || posRef === 'from') {
                    // Relative to edge start point
                    col = this.applyOffset(startPos.col, waypoint.x_offset, scaleX);
                    row = this.applyOffset(startPos.row, waypoint.y_offset, scaleY);
                } else if (posRef === 'end' || posRef === 'to') {
                    // Relative to edge end point
                    col = this.applyOffset(endPos.col, waypoint.x_offset, scaleX);
                    row = this.applyOffset(endPos.row, waypoint.y_offset, scaleY);
                } else {
                    // Relative to a node anchor (e.g., "nodeA.west")
                    const parts = waypoint.position_of.split('.');
                    const nodeName = parts[0];
                    const anchor = parts[1] || 'center';
                    const refNode = nodes.get(nodeName);

                    if (refNode) {
                        const point = this.getTextAnchorPosition(refNode, anchor);
                        col = this.applyOffset(point.col, waypoint.x_offset, scaleX);
                        row = this.applyOffset(point.row, waypoint.y_offset, scaleY);
                    } else {
                        console.warn(`Waypoint references unknown node: ${nodeName}`);
                        continue;
                    }
                }
            } else {
                // Absolute position in grid coordinates
                col = Math.round((waypoint.x || 0) * scaleX);
                row = Math.round((waypoint.y || 0) * scaleY);
            }

            // Don't add control points (used for curves, not orthogonal routing)
            if (!waypoint.isControl) {
                calculatedWaypoints.push([Math.round(row), Math.round(col)]);
            }
        }

        return calculatedWaypoints.length > 0 ? calculatedWaypoints : null;
    }

    /**
     * Calculate edge layout
     */
    calculateEdgeLayout(edges, nodes) {
        for (const edge of edges) {
            const fromNode = nodes.get(edge.from);
            const toNode = nodes.get(edge.to);

            if (!fromNode || !toNode) {
                console.warn(`Edge references missing node: ${edge.from} -> ${edge.to}`);
                continue;
            }

            // Auto-detect or use specified anchors
            const startAnchor = edge.start_anchor || this.autoDetectAnchor(fromNode, toNode);
            const endAnchor = edge.end_anchor || this.autoDetectAnchor(toNode, fromNode);

            // Calculate connection points on padded boundaries
            const start = this.getTextAnchorPosition(fromNode, startAnchor);
            const end = this.getTextAnchorPosition(toNode, endAnchor);

            edge.startRow = start.row;
            edge.startCol = start.col;
            edge.endRow = end.row;
            edge.endCol = end.col;

            // Store for waypoint calculations
            edge.start_anchor = startAnchor;
            edge.end_anchor = endAnchor;

            // Calculate intermediate waypoints if specified
            const waypoints = this.calculateWaypoints(edge, start, end, nodes);
            if (waypoints) {
                edge.calculatedWaypoints = waypoints;
            }
        }
    }
}

module.exports = TextLayoutEngine;
