const RendererBase = require('./renderer-base');
const VectorLayoutEngine = require('../layout/vector-layout-engine');
const SvgStyleHandler = require('../styles/svg-style-handler');

/**
 * Base class for vector-based renderers (SVG, Draw.io)
 * Provides shared style resolution and node processing logic
 */
class VectorRenderer extends RendererBase {
    constructor(options = {}) {
        const styleHandler = new SvgStyleHandler(options);
        const layoutEngine = new VectorLayoutEngine(styleHandler, options);
        super(layoutEngine, styleHandler, options);

        this.verbose = options.verbose || false;
        this.log = this.verbose ? console.log.bind(console) : () => {};

        // Screen coordinates (Y increases downward)
        this.layoutEngine.yAxisDirection = -1;
    }

    /**
     * Get the format name for this renderer (override in subclass)
     * @returns {string} Format name: 'svg', 'drawio', etc.
     */
    getFormatName() {
        throw new Error('getFormatName() must be implemented by subclass');
    }

    /**
     * Merge vector properties with format-specific overrides
     * @param {Object} style - Style object with vector, svg, drawio properties
     * @returns {Object} Merged style properties for this renderer's format
     */
    _mergeVectorStyle(style) {
        const format = this.getFormatName();
        const vector = style.vector || {};
        const formatOverrides = style[format] || {};
        return { ...vector, ...formatOverrides };
    }

    /**
     * Resolve the style branch to use for a node
     * @param {Object} node - Node object
     * @returns {string} Style branch name
     */
    _resolveStyleBranch(node) {
        return node.style || node.css_class || 'base';
    }

    /**
     * Convert anchor position to top-left corner position
     * Handles asymmetric per-side padding correctly
     *
     * @param {Object} node - Node with position, dimensions, anchorVector
     * @returns {{x: number, y: number}} - Top-left position
     */
    _anchorToTopLeft(node) {
        const anchorX = node.position.xScaled;
        const anchorY = node.position.yScaled;
        const width = node.dimensions.widthScaled;
        const height = node.dimensions.heightScaled;
        const anchorVector = node.anchorVector || { x: 0, y: 0 };
        const paddingSides = node.dimensions.paddingSides || { left: 0, top: 0, right: 0, bottom: 0 };

        // Calculate base dimensions (without padding)
        const basePaddingW = paddingSides.left + paddingSides.right;
        const basePaddingH = paddingSides.top + paddingSides.bottom;
        const baseWidth = width - basePaddingW;
        const baseHeight = height - basePaddingH;

        // Calculate offset from anchor to top-left
        let anchorOffsetX, anchorOffsetY;

        // X direction
        if (anchorVector.x === -1) {
            // West: anchor at left edge
            anchorOffsetX = 0;
        } else if (anchorVector.x === 1) {
            // East: anchor at right edge
            anchorOffsetX = width;
        } else {
            // Center: anchor at horizontal center of base + left padding
            anchorOffsetX = paddingSides.left + baseWidth / 2;
        }

        // Y direction
        if (anchorVector.y === 1) {
            // North: anchor at top edge (math coords: +1 = top)
            anchorOffsetY = 0;
        } else if (anchorVector.y === -1) {
            // South: anchor at bottom edge (math coords: -1 = bottom)
            anchorOffsetY = height;
        } else {
            // Middle: anchor at vertical center of base + top padding
            anchorOffsetY = paddingSides.top + baseHeight / 2;
        }

        return {
            x: anchorX - anchorOffsetX,
            y: anchorY - anchorOffsetY
        };
    }

    /**
     * Extract a style property with fallback chain
     * Priority: node CSV property -> style system -> default
     *
     * @param {Object} node - Node object
     * @param {Object} style - Merged style object
     * @param {string} propName - Style property name (e.g., 'font-size')
     * @param {string} csvAlias - Alternative CSV column name (e.g., 'font_size')
     * @param {*} defaultValue - Default value if not found
     * @returns {*} Property value
     */
    _getStyleProperty(node, style, propName, csvAlias, defaultValue) {
        // Try CSV columns first (both naming conventions)
        if (csvAlias && node[csvAlias] !== undefined) {
            return node[csvAlias];
        }
        if (node[propName] !== undefined) {
            return node[propName];
        }
        // Try style system
        if (style[propName] !== undefined) {
            return style[propName];
        }
        // Use default
        return defaultValue;
    }

    /**
     * Extract all label-related styles for a node
     * @param {Object} node - Node object
     * @returns {Object} Styles for label, label_above, label_below (merged with vector properties)
     */
    _extractNodeLabelStyles(node) {
        const nodeProperties = node._dynamicProperties || [];
        const styleBranch = this._resolveStyleBranch(node);

        // Get main label style
        const labelStyle = this.styleHandler.getStyleBranchAndModify(
            styleBranch,
            'node.label',
            nodeProperties
        );
        const label = this._mergeVectorStyle(labelStyle);

        // Get label_above style
        let labelAbove = {};
        if (node.label_above) {
            const labelAboveStyle = this.styleHandler.getStyleBranchAndModify(
                styleBranch,
                'node.label_above',
                nodeProperties
            );
            labelAbove = this._mergeVectorStyle(labelAboveStyle);
        }

        // Get label_below style
        let labelBelow = {};
        if (node.label_below) {
            const labelBelowStyle = this.styleHandler.getStyleBranchAndModify(
                styleBranch,
                'node.label_below',
                nodeProperties
            );
            labelBelow = this._mergeVectorStyle(labelBelowStyle);
        }

        return { label, labelAbove, labelBelow };
    }

    /**
     * Calculate label positioning values
     * @param {Object} node - Node object
     * @param {number} top - Node top y-coordinate
     * @param {number} height - Node height
     * @param {Object} styles - Label styles with y_offset (from _extractNodeLabelStyles)
     * @returns {Object} Positioning data for label_above and label_below
     */
    _calculateLabelPositions(node, top, height, styles) {
        const result = {};

        // Label above positioning
        if (node.label_above && styles.labelAbove) {
            const fontSize = Number(styles.labelAbove['font-size']) || 14;
            const yOffset = styles.labelAbove['y_offset'] !== undefined
                ? Number(styles.labelAbove['y_offset'])
                : 9;

            result.labelAbove = {
                fontSize,
                yOffset,
                // Gap from node top to text
                // Subclasses adjust for their coordinate system
                baseY: Number(top) - yOffset
            };
        }

        // Label below positioning
        if (node.label_below && styles.labelBelow) {
            const fontSize = Number(styles.labelBelow['font-size']) || 14;
            const yOffset = styles.labelBelow['y_offset'] !== undefined
                ? Number(styles.labelBelow['y_offset'])
                : 7;
            const nodeBottom = Number(top) + Number(height);

            result.labelBelow = {
                fontSize,
                yOffset,
                // Gap from node bottom to text
                // Subclasses adjust for their coordinate system
                baseY: nodeBottom + yOffset
            };
        }

        return result;
    }
}

module.exports = VectorRenderer;
