/**
 * DrawioStyleMapper - Maps SVG style properties to draw.io style properties
 *
 * Supports automatic translation of common properties and merges with
 * optional draw.io-specific overrides from style definitions.
 */
class DrawioStyleMapper {
    /**
     * Map SVG styles to draw.io styles for text elements
     * @param {Object} svgStyles - SVG style properties
     * @param {Object} drawioOverrides - Optional draw.io-specific properties
     * @returns {Object} Draw.io style properties
     */
    mapTextStyles(svgStyles, drawioOverrides = {}) {
        const result = {};

        // Font size
        if (svgStyles['font-size'] !== undefined) {
            result.fontSize = String(svgStyles['font-size']);
        }

        // Font family
        if (svgStyles['font-family']) {
            result.fontFamily = svgStyles['font-family'];
        }

        // Font weight → fontStyle
        // fontStyle: 0=normal, 1=bold, 2=italic, 4=underline (combine with +)
        let fontStyle = 0;
        if (svgStyles['font-weight'] === 'bold' || svgStyles['font-weight'] >= 600) {
            fontStyle += 1;
        }
        if (svgStyles['font-style'] === 'italic') {
            fontStyle += 2;
        }
        if (svgStyles['text-decoration'] === 'underline') {
            fontStyle += 4;
        }
        if (fontStyle > 0) {
            result.fontStyle = String(fontStyle);
        }

        // Text color (fill for text elements)
        if (svgStyles.fill) {
            result.fontColor = this._normalizeColor(svgStyles.fill);
        }

        // Text anchor → align
        if (svgStyles['text-anchor']) {
            const alignMap = {
                'start': 'left',
                'middle': 'center',
                'end': 'right'
            };
            result.align = alignMap[svgStyles['text-anchor']] || 'center';
        }

        // Vertical align
        if (svgStyles['dominant-baseline'] || svgStyles['vertical-align']) {
            const vAlign = svgStyles['dominant-baseline'] || svgStyles['vertical-align'];
            const vAlignMap = {
                'hanging': 'top',
                'middle': 'middle',
                'baseline': 'bottom',
                'top': 'top',
                'bottom': 'bottom'
            };
            result.verticalAlign = vAlignMap[vAlign] || 'middle';
        }

        // Line height
        if (svgStyles['line-height']) {
            result.spacing = String(svgStyles['line-height']);
        }

        // Merge with draw.io-specific overrides
        return { ...result, ...drawioOverrides };
    }

    /**
     * Map SVG styles to draw.io styles for shape elements
     * @param {Object} svgStyles - SVG style properties
     * @param {Object} drawioOverrides - Optional draw.io-specific properties
     * @param {Object} dimensions - Shape dimensions (width, height) for arcSize calculation
     * @returns {Object} Draw.io style properties
     */
    mapShapeStyles(svgStyles, drawioOverrides = {}, dimensions = {}) {
        const result = {};

        // Fill color
        if (svgStyles.fill) {
            if (svgStyles.fill === 'none') {
                result.fillColor = 'none';
            } else {
                result.fillColor = this._normalizeColor(svgStyles.fill);
            }
        }

        // Stroke color
        if (svgStyles.stroke) {
            if (svgStyles.stroke === 'none') {
                result.strokeColor = 'none';
            } else {
                result.strokeColor = this._normalizeColor(svgStyles.stroke);
            }
        }

        // Stroke width
        if (svgStyles['stroke-width'] !== undefined) {
            const strokeWidth = svgStyles['stroke-width'];
            // Handle stroke-width: 0 as "hide stroke"
            if (strokeWidth === 0 || strokeWidth === '0') {
                result.strokeColor = 'none';
                result.strokeWidth = '0';
            } else {
                result.strokeWidth = String(strokeWidth);
            }
        }

        // Rounded corners (rx, ry → rounded + arcSize + absoluteArcSize)
        if (svgStyles.rx !== undefined || svgStyles.ry !== undefined) {
            result.rounded = '1';

            const rx = svgStyles.rx !== undefined ? svgStyles.rx : svgStyles.ry;
            if (rx) {
                // Use absoluteArcSize=1 to interpret arcSize as absolute pixels
                // This makes arcSize work like SVG rx/ry (absolute pixel values)
                result.absoluteArcSize = '1';
                result.arcSize = String(rx);
            }
        }

        // Opacity (SVG: 0-1, draw.io: 0-100)
        if (svgStyles.opacity !== undefined) {
            const opacity = parseFloat(svgStyles.opacity);
            result.opacity = String(Math.round(opacity * 100));
        }

        // Merge with draw.io-specific overrides
        return { ...result, ...drawioOverrides };
    }

    /**
     * Map SVG styles to draw.io styles for edge/connector elements
     * @param {Object} svgStyles - SVG style properties
     * @param {Object} drawioOverrides - Optional draw.io-specific properties
     * @returns {Object} Draw.io style properties
     */
    mapEdgeStyles(svgStyles, drawioOverrides = {}) {
        const result = {};

        // Stroke color
        if (svgStyles.stroke) {
            result.strokeColor = this._normalizeColor(svgStyles.stroke);
        }

        // Stroke width
        if (svgStyles['stroke-width'] !== undefined) {
            result.strokeWidth = String(svgStyles['stroke-width']);
        }

        // Dashed line (SVG: stroke-dasharray)
        if (svgStyles['stroke-dasharray'] && svgStyles['stroke-dasharray'] !== 'none') {
            result.dashed = '1';
        }

        // Opacity
        if (svgStyles.opacity !== undefined) {
            const opacity = parseFloat(svgStyles.opacity);
            result.opacity = String(Math.round(opacity * 100));
        }

        // Merge with draw.io-specific overrides
        return { ...result, ...drawioOverrides };
    }

    /**
     * Normalize color values to hex format
     * @private
     */
    _normalizeColor(color) {
        if (!color || color === 'none') {
            return color;
        }

        // Already hex
        if (color.startsWith('#')) {
            return color;
        }

        // RGB/RGBA to hex (basic conversion)
        if (color.startsWith('rgb')) {
            // This is simplified - could be enhanced with full color parsing
            return color;
        }

        return color;
    }

    /**
     * Convert style object to draw.io style string
     * @param {Object} styles - Key-value style properties
     * @returns {string} Semicolon-separated style string
     */
    toStyleString(styles) {
        return Object.entries(styles)
            .map(([key, value]) => `${key}=${value}`)
            .join(';');
    }
}

module.exports = DrawioStyleMapper;
