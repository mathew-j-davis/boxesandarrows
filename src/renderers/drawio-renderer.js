const RendererBase = require('./renderer-base');
const VectorLayoutEngine = require('../layout/vector-layout-engine');
const SvgStyleHandler = require('../styles/svg-style-handler');
const DrawioBuilder = require('./drawio-builder');

/**
 * Draw.io Renderer
 *
 * Generates .drawio files from nodes and edges that can be opened
 * and edited in draw.io (diagrams.net).
 *
 * Uses the same LayoutEngine as SVGRenderer to ensure consistent
 * positioning across output formats.
 */
class DrawioRenderer extends RendererBase {
    constructor(options = {}) {
        // Use same layout engine and style handler as SVG for consistency
        const styleHandler = new SvgStyleHandler(options);
        const layoutEngine = new VectorLayoutEngine(styleHandler, options);
        super(layoutEngine, styleHandler, options);

        this.verbose = options.verbose || false;
        this.log = this.verbose ? console.log.bind(console) : () => {};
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
        const x = node.position.xScaled - (anchorVector.x + 1) * width / 2;
        const y = node.position.yScaled - (-anchorVector.y + 1) * height / 2;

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

        return {
            id: node.name,
            label: nodeLabel,  // May be empty if hide_label is true
            x: x,
            y: y,
            width: width,
            height: height,
            fillColor: node.fill,  // SVG standard property name
            strokeColor: node.stroke,  // SVG standard property name
            strokeWidth: node['stroke-width'],  // SVG standard property name
            shape: node.shape || 'rectangle',
            rounded: node.rounded,
            cssClass: node.css_class,  // For CSS-based styling
            // Pass through for label generation
            labelAbove: node.label_above,
            labelBelow: node.label_below,
            svgContent: svgContent  // Actual SVG file content for embedding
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
            strokeColor: edge.stroke_color || edge.strokeColor,
            strokeWidth: edge.stroke_width || edge.strokeWidth,
            dashed: edge.dashed
        };
    }
}

module.exports = DrawioRenderer;
