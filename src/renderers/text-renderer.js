const { TextCanvas } = require('./text-canvas');
const NodeRenderer = require('./text-node-renderer');
const EdgeRenderer = require('./text-edge-renderer');
const TextLayoutEngine = require('../layout/text-layout-engine');
const StyleHandler = require('../styles/style-handler');
const fs = require('fs').promises;

/**
 * Text/ASCII renderer for diagrams
 * Renders boxes and arrows using box-drawing characters
 */
class TextRenderer {
    constructor(options = {}) {
        this.options = options;
        this.verbose = options.verbose || false;
        this.log = this.verbose ? console.log.bind(console) : () => {};

        // Create style handler
        this.styleHandler = new StyleHandler(options);

        // Create layout engine
        this.layoutEngine = new TextLayoutEngine(this.styleHandler, options);

        // Canvas will be created during render
        this.canvas = null;
        this.nodeRenderer = null;
        this.edgeRenderer = null;
    }

    /**
     * Render diagram to text/ASCII format
     * @param {Array} nodes - Array of nodes to render
     * @param {Array} edges - Array of edges to render
     * @param {string} outputPath - Path to output file
     * @param {Object} options - Rendering options
     * @returns {Promise<string>} Path to generated file
     */
    async render(nodes, edges, outputPath, options = {}) {
        this.log('Starting text rendering...');

        // Convert nodes array to Map
        const nodesMap = new Map();
        for (const node of nodes) {
            nodesMap.set(node.name, node);
        }

        // Calculate layout
        this.log('Calculating layout...');
        const { nodes: layoutNodes, edges: layoutEdges } = this.layoutEngine.calculateLayout(nodesMap, edges);

        // Create canvas and renderers
        this.canvas = new TextCanvas();
        this.nodeRenderer = new NodeRenderer(this.canvas);
        this.edgeRenderer = new EdgeRenderer(this.canvas);

        // Render edges first (so they go behind nodes)
        if (layoutEdges && layoutEdges.length > 0) {
            this.log(`Rendering ${layoutEdges.length} edges...`);
            for (const edge of layoutEdges) {
                this.renderEdge(edge, layoutNodes);
            }
        }

        // Render nodes
        this.log(`Rendering ${layoutNodes.size} nodes...`);
        for (const node of layoutNodes.values()) {
            this.renderNode(node);
        }

        // Convert canvas to string
        const output = this.canvas.render();

        // Write to file
        const outputFile = `${outputPath}.txt`;
        await fs.writeFile(outputFile, output, 'utf8');

        this.log(`Text diagram written to ${outputFile}`);
        return outputFile;
    }

    /**
     * Render a single node
     * @param {Object} node - Node to render
     */
    renderNode(node) {
        // Determine box style based on node properties
        const boxStyle = this.getBoxStyle(node);
        node.boxStyle = boxStyle;

        // Determine if node should have fill
        node.hasFill = this.shouldHaveFill(node);

        // Render node boundary
        this.nodeRenderer.renderNodeBoundary(node);

        // Clear interior if filled
        if (node.hasFill) {
            this.nodeRenderer.clearNodeInterior(node);
        }

        // Render labels
        this.nodeRenderer.renderLabels(node);
    }

    /**
     * Render a single edge
     * @param {Object} edge - Edge to render
     * @param {Map} nodes - Map of all nodes
     */
    renderEdge(edge, nodes) {
        // Simple straight line rendering for now
        if (edge.startRow !== undefined && edge.startCol !== undefined &&
            edge.endRow !== undefined && edge.endCol !== undefined) {

            const style = this.getEdgeStyle(edge);
            this.edgeRenderer.renderEdge(
                edge.startRow,
                edge.startCol,
                edge.endRow,
                edge.endCol,
                style
            );

            // Render edge label if present
            if (edge.label) {
                const midRow = Math.floor((edge.startRow + edge.endRow) / 2);
                const midCol = Math.floor((edge.startCol + edge.endCol) / 2);
                this.canvas.setText(midRow, midCol, edge.label);
            }
        }
    }

    /**
     * Determine box drawing style for a node
     * @param {Object} node - Node object
     * @returns {string} Style name ('light' or 'heavy')
     */
    getBoxStyle(node) {
        // Use stroke-width to determine style
        const strokeWidth = node['stroke-width'] || node.strokeWidth || 1;

        if (strokeWidth >= 3) {
            return 'heavy';
        }
        return 'light';
    }

    /**
     * Determine if node should have filled interior
     * @param {Object} node - Node object
     * @returns {boolean} true if node should be filled
     */
    shouldHaveFill(node) {
        // Nodes with fill color (not 'none') should have filled interior
        const fill = node.fill || '';
        return fill !== 'none' && fill !== '';
    }

    /**
     * Determine edge style
     * @param {Object} edge - Edge object
     * @returns {string} Style name ('light' or 'heavy')
     */
    getEdgeStyle(edge) {
        // Could be expanded to read from edge properties
        return 'light';
    }
}

module.exports = TextRenderer;
