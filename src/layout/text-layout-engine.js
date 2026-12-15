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
     * Calculate edge layout (simple implementation for text)
     */
    calculateEdgeLayout(edges, nodes) {
        // For text rendering, edges are typically straight lines
        // This is a placeholder - can be expanded for ASCII art edges
        for (const edge of edges) {
            const fromNode = nodes.get(edge.from);
            const toNode = nodes.get(edge.to);

            if (fromNode && toNode) {
                // Simple connection points (center of edges)
                edge.startRow = fromNode.row + Math.floor(fromNode.height / 2);
                edge.startCol = fromNode.col + fromNode.width;
                edge.endRow = toNode.row + Math.floor(toNode.height / 2);
                edge.endCol = toNode.col;
            }
        }
    }
}

module.exports = TextLayoutEngine;
