const VectorRenderer = require('./vector-renderer');
const DrawioBuilder = require('./drawio-builder');
const DrawioStyleMapper = require('./drawio-style-mapper');
const CustomShapeLoader = require('./custom-shape-loader');

/**
 * Draw.io Renderer
 *
 * Generates .drawio files from nodes and edges that can be opened
 * and edited in draw.io (diagrams.net).
 *
 * Uses the same LayoutEngine as SVGRenderer to ensure consistent
 * positioning across output formats.
 */
class DrawioRenderer extends VectorRenderer {
    constructor(options = {}) {
        super(options);  // VectorRenderer sets up layout, style handler, logging

        this.styleMapper = new DrawioStyleMapper();
        this.customShapeLoader = new CustomShapeLoader(options);

        // Canvas margins for draw.io output
        this.CANVAS_MARGIN_X = 50;
        this.CANVAS_MARGIN_Y = 50;
    }

    /**
     * @returns {string} Format name for style merging
     */
    getFormatName() {
        return 'drawio';
    }

    /**
     * Override to merge both svg and drawio properties for style mapper
     * The style mapper needs access to both format variants
     * @param {Object} style - Style object with vector, svg, and drawio properties
     * @returns {Object} Object with both svg and drawio merged properties
     */
    _mergeVectorStyleForMapper(style) {
        const vector = style.vector || {};
        return {
            svg: { ...vector, ...(style.svg || {}) },
            drawio: { ...vector, ...(style.drawio || {}) }
        };
    }

    /**
     * Render nodes and edges to draw.io format
     * Overrides parent to handle async nature of DrawioBuilder
     *
     * @param {Map<string, Node>|Array<Node>} nodes - Nodes to render
     * @param {Array<Edge>} edges - Edges to render
     * @param {string} outputPath - Output file path (without extension)
     * @returns {Promise<string>} Path to generated file
     */
    async render(nodes, edges, outputPath) {
        // Convert array to Map if needed (for backward compatibility)
        if (Array.isArray(nodes)) {
            const nodesMap = new Map();
            nodes.forEach(node => {
                if (node.name) {
                    nodesMap.set(node.name, node);
                }
            });
            this.nodes = nodesMap;
        } else {
            this.nodes = nodes;
        }

        this.edges = edges;
        this.outputPath = outputPath;

        // Set Y-axis direction for draw.io (uses screen coordinates like SVG)
        this.layoutEngine.yAxisDirection = -1;

        // Phase 1: Calculate layout
        this.log('Calculating layout...');
        this.layoutEngine.calculateLayout(this.nodes, edges);

        // Phase 2: Generate draw.io output (async)
        this.log('Generating draw.io output...');
        await this.generateOutput();

        return this.outputPath;
    }

    /**
     * Generate draw.io output
     * Called after layout is calculated
     *
     * @returns {Promise<void>}
     */
    async generateOutput() {
        const builder = new DrawioBuilder(this.options);

        // Convert nodes Map to array
        const nodesArray = Array.from(this.nodes.values());

        // Load custom shapes used by any nodes
        const customShapes = this.customShapeLoader.loadShapesForNodes(nodesArray);
        if (customShapes.size > 0) {
            this.log(`Loaded ${customShapes.size} custom shapes`);
            // Pass custom shapes to builder
            builder.setCustomShapes(customShapes);
        }

        // Add all nodes
        for (const node of nodesArray) {
            const drawioNode = this._convertNodeToDrawio(node);
            builder.addNode(drawioNode);
        }

        // Add all edges
        for (const edge of this.edges) {
            const drawioEdge = this._convertEdgeToDrawio(edge);
            builder.addEdge(drawioEdge);
        }

        // Save to file
        const drawioFilePath = `${this.outputPath}.drawio`;
        await builder.save(drawioFilePath);
        this.log(`Draw.io file saved to ${drawioFilePath}`);
    }

    /**
     * Convert a boxesandarrows node to draw.io format
     * @private
     */
    _convertNodeToDrawio(node) {
        // Extract scaled dimensions and positions from layout engine
        const width = node.dimensions.widthScaled;
        const height = node.dimensions.heightScaled;
        const anchorVector = node.anchorVector || { x: 0, y: 0 };

        // Calculate top-left position (draw.io uses top-left anchor)
        // boxesandarrows uses center anchor by default
        // Add canvas margins to position nodes away from edges
        const x = node.position.xScaled - (anchorVector.x + 1) * width / 2 + this.CANVAS_MARGIN_X;
        const y = node.position.yScaled - (-anchorVector.y + 1) * height / 2 + this.CANVAS_MARGIN_Y;

        // Handle hide_label: if true, use empty string for label
        let nodeLabel = node.label || node.name;
        if (node.hide_label === true || node.hide_label === 'true') {
            nodeLabel = '';
        }

        // Handle custom shapes (SVG icons)
        let svgContent = null;
        if (node.shape === 'custom' && node.svg_shape) {
            // Extract href from svg_shape
            const hrefMatch = node.svg_shape.match(/href=["']([^"']+)["']/);
            if (hrefMatch) {
                try {
                    const path = require('path');
                    const fs = require('fs');
                    const href = hrefMatch[1];
                    const svgPath = path.resolve(process.cwd(), href);
                    svgContent = fs.readFileSync(svgPath, 'utf8');
                } catch (err) {
                    console.warn(`Failed to read SVG icon ${hrefMatch[1]}: ${err.message}`);
                }
            }
        }

        // Get styles from style system and map to draw.io format
        // Use node.style (which is the style stack/branch) like SVG renderer does
        // Fallback to css_class if style is not set
        const nodeProperties = node._dynamicProperties || [];
        const styleBranch = this._resolveStyleBranch(node);

        // Get node object style
        const nodeStyle = this.styleHandler.getStyleBranchAndModify(styleBranch, 'node.object', nodeProperties);
        const { svg: nodeSvg, drawio: nodeDrawio } = this._mergeVectorStyleForMapper(nodeStyle);

        // Map shape styles
        const dimensions = { width: width, height: height };
        const mappedShapeStyles = this.styleMapper.mapShapeStyles(nodeSvg, nodeDrawio, dimensions);

        // Extract label styles using base class method (returns raw style objects before merging)
        // We need raw styles to pass to _mergeVectorStyleForMapper which needs both svg and drawio
        const labelStyleRaw = this.styleHandler.getStyleBranchAndModify(styleBranch, 'node.label', nodeProperties);
        const labelAboveStyleRaw = node.label_above ?
            this.styleHandler.getStyleBranchAndModify(styleBranch, 'node.label_above', nodeProperties) : null;
        const labelBelowStyleRaw = node.label_below ?
            this.styleHandler.getStyleBranchAndModify(styleBranch, 'node.label_below', nodeProperties) : null;

        // Get main label styles (for the node's label text)
        const { svg: labelSvg, drawio: labelDrawio } = this._mergeVectorStyleForMapper(labelStyleRaw);
        const mappedLabelStyles = this.styleMapper.mapTextStyles(labelSvg, labelDrawio);

        // Get label_above styles
        let labelAboveStyles = {};
        if (node.label_above && labelAboveStyleRaw) {
            const { svg: labelAboveSvg, drawio: labelAboveDrawio } = this._mergeVectorStyleForMapper(labelAboveStyleRaw);
            labelAboveStyles = this.styleMapper.mapTextStyles(labelAboveSvg, labelAboveDrawio);
            // Pass through y_offset for positioning calculation (prefer drawio-specific, fallback to svg)
            if (labelAboveDrawio['y_offset'] !== undefined) {
                labelAboveStyles.yOffset = labelAboveDrawio['y_offset'];
            } else if (labelAboveSvg['y_offset'] !== undefined) {
                labelAboveStyles.yOffset = labelAboveSvg['y_offset'];
            }
        }

        // Get label_below styles
        let labelBelowStyles = {};
        if (node.label_below && labelBelowStyleRaw) {
            const { svg: labelBelowSvg, drawio: labelBelowDrawio } = this._mergeVectorStyleForMapper(labelBelowStyleRaw);
            labelBelowStyles = this.styleMapper.mapTextStyles(labelBelowSvg, labelBelowDrawio);
            // Pass through y_offset for positioning calculation (prefer drawio-specific, fallback to svg)
            if (labelBelowDrawio['y_offset'] !== undefined) {
                labelBelowStyles.yOffset = labelBelowDrawio['y_offset'];
            } else if (labelBelowSvg['y_offset'] !== undefined) {
                labelBelowStyles.yOffset = labelBelowSvg['y_offset'];
            }
        }

        // Handle custom shape parameters
        let customParams = node.custom || undefined;
        let isCustomShape = this.customShapeLoader.isCustomShape(node.shape);

        return {
            id: node.name,
            label: nodeLabel,  // May be empty if hide_label is true
            x: x,
            y: y,
            width: width,
            height: height,
            // Only pass through CSV properties if they exist - otherwise let CSS classes and mapped styles apply
            fillColor: node.fill || undefined,
            strokeColor: node.stroke || undefined,
            strokeWidth: node['stroke-width'] || undefined,
            shape: node.shape || 'rectangle',
            rounded: node.rounded,
            mappedStyles: mappedShapeStyles,  // Pass all mapped styles
            mappedLabelStyles: mappedLabelStyles,  // Mapped main label text styles
            cssClass: node.css_class,  // For CSS-based styling
            // Pass through for label generation
            labelAbove: node.label_above,
            labelBelow: node.label_below,
            labelAboveStyles: labelAboveStyles,  // Mapped label_above styles
            labelBelowStyles: labelBelowStyles,  // Mapped label_below styles
            svgContent: svgContent,  // Actual SVG file content for embedding
            // Custom shape parameters
            customParams: customParams,  // Parameters from custom.* columns
            isCustomShape: isCustomShape,  // Flag for DrawioBuilder
            // Draw.io shape file specification (from drawio.shape columns)
            drawioShape: node.drawioShape  // { path, type, params }
        };
    }

    /**
     * Convert a boxesandarrows edge to draw.io format
     * @private
     */
    _convertEdgeToDrawio(edge) {
        return {
            id: edge.id,
            from: edge.from,
            to: edge.to,
            label: edge.label || '',
            strokeColor: edge.stroke_color || edge.strokeColor || '#ccc',  // Default from base-style.json
            strokeWidth: edge.stroke_width || edge.strokeWidth || 1.5,     // Default from base-style.json
            dashed: edge.dashed,
            waypoints: edge.waypoints || [],  // Pass through calculated waypoints
            curved: edge.waypoints && edge.waypoints.some(wp => wp.isControl),  // Curved if has control points
            startAnchor: edge.start_anchor,  // Pass through anchor information
            endAnchor: edge.end_anchor,
            // Custom shape anchor points (name and index-based)
            start_anchor_custom: edge.start_anchor_custom,
            end_anchor_custom: edge.end_anchor_custom,
            start_anchor_index: edge.start_anchor_index,
            end_anchor_index: edge.end_anchor_index
        };
    }
}

module.exports = DrawioRenderer;
