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

        // LAYER 1: Node boundaries (flags only)
        this.log(`Rendering ${layoutNodes.size} node boundaries...`);
        for (const node of layoutNodes.values()) {
            this.renderNodeBoundary(node);
        }

        // LAYER 2: Edge lines (flags only)
        if (layoutEdges && layoutEdges.length > 0) {
            this.log(`Rendering ${layoutEdges.length} edge lines...`);
            for (const edge of layoutEdges) {
                this.renderEdgeLines(edge, layoutNodes);
            }
        }

        // LAYER 3: Symbols (setText - arrowheads, markers)
        if (layoutEdges && layoutEdges.length > 0) {
            this.log(`Rendering edge symbols...`);
            for (const edge of layoutEdges) {
                this.renderEdgeSymbols(edge);
            }
        }

        // LAYER 4: Text labels (setText - node labels, edge labels)
        this.log(`Rendering node labels...`);
        for (const node of layoutNodes.values()) {
            this.renderNodeLabels(node);
        }
        if (layoutEdges && layoutEdges.length > 0) {
            this.log(`Rendering edge labels...`);
            for (const edge of layoutEdges) {
                this.renderEdgeLabel(edge);
            }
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
     * LAYER 1: Render node boundary (flags only)
     * @param {Object} node - Node to render
     */
    renderNodeBoundary(node) {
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
    }

    /**
     * LAYER 4: Render node labels (setText)
     * @param {Object} node - Node to render
     */
    renderNodeLabels(node) {
        // Render icon first (if present)
        this.renderNodeIcon(node);

        // Then render labels
        this.nodeRenderer.renderLabels(node);
    }

    /**
     * Render icon text for node
     * Uses icon_text, icon_text_x_offset, icon_text_y_offset fields
     * Supports single characters (■) or multi-character strings ([ICON])
     * @param {Object} node - Node to render
     */
    renderNodeIcon(node) {
        // Check for icon_text field
        if (!node.icon_text) {
            return;
        }

        const iconText = String(node.icon_text);
        const iconLength = iconText.length;

        // Calculate position (adjusted for multi-character strings)
        const iconRow = this.calculateIconRow(node);
        const iconCol = this.calculateIconCol(node, iconLength);

        // Place icon text character by character
        for (let i = 0; i < iconLength; i++) {
            this.canvas.setText(iconRow, iconCol + i, iconText[i]);
        }
    }

    /**
     * Calculate row position for icon
     * Uses icon_text_y_offset or defaults to center
     * @param {Object} node - Node object
     * @returns {number} Row position
     */
    calculateIconRow(node) {
        const offset = node.icon_text_y_offset;

        // If offset provided, use it (relative to node.row)
        if (offset !== undefined && offset !== null) {
            // Parse offset: could be number, or string like "3c" for center
            if (typeof offset === 'string' && offset.endsWith('c')) {
                // Center position
                return node.row + Math.floor(node.height / 2);
            }
            // Numeric offset from top
            return node.row + Number(offset);
        }

        // Default to center
        return node.row + Math.floor(node.height / 2);
    }

    /**
     * Calculate column position for icon
     * Uses icon_text_x_offset or defaults to center
     * For multi-character strings, centers the entire string
     * @param {Object} node - Node object
     * @param {number} iconLength - Length of icon text in characters
     * @returns {number} Column position
     */
    calculateIconCol(node, iconLength = 1) {
        const offset = node.icon_text_x_offset;

        // If offset provided, use it (relative to node.col)
        if (offset !== undefined && offset !== null) {
            // Parse offset: could be number, or string like "3c" for center
            if (typeof offset === 'string' && offset.endsWith('c')) {
                // Center position - center the entire string
                return node.col + Math.floor((node.width - iconLength) / 2);
            }
            // Numeric offset from left
            return node.col + Number(offset);
        }

        // Default to center - center the entire string
        return node.col + Math.floor((node.width - iconLength) / 2);
    }

    /**
     * LAYER 2: Render edge lines (flags only)
     * @param {Object} edge - Edge to render
     * @param {Map} nodes - Map of all nodes
     */
    renderEdgeLines(edge, nodes) {
        if (edge.startRow !== undefined && edge.startCol !== undefined &&
            edge.endRow !== undefined && edge.endCol !== undefined) {

            // Build complete waypoint path
            let waypoints;

            if (edge.calculatedWaypoints && edge.calculatedWaypoints.length > 0) {
                // Filter out invalid waypoints (0,0) that shouldn't be there
                const validWaypoints = edge.calculatedWaypoints.filter(wp =>
                    wp && wp.length === 2 && (wp[0] !== 0 || wp[1] !== 0)
                );

                if (validWaypoints.length > 0) {
                    // Use calculated waypoints from layout engine
                    // Create orthogonal path through all waypoints
                    waypoints = this.createOrthogonalPathThroughWaypoints(
                        [edge.startRow, edge.startCol],
                        validWaypoints,
                        [edge.endRow, edge.endCol],
                        edge.path_type
                    );
                } else {
                    // All waypoints were invalid, use simple path
                    waypoints = this.createOrthogonalPath(
                        edge.startRow, edge.startCol,
                        edge.endRow, edge.endCol,
                        edge.path_type
                    );
                }
            } else {
                // Create simple orthogonal path
                waypoints = this.createOrthogonalPath(
                    edge.startRow, edge.startCol,
                    edge.endRow, edge.endCol,
                    edge.path_type
                );
            }

            // Store waypoints on edge for use in later layers
            edge.renderedWaypoints = waypoints;

            // Determine pattern and weight from edge style
            const pattern = this.getEdgePattern(edge);
            const weight = this.getEdgeWeight(edge);

            this.edgeRenderer.renderSimpleEdge(waypoints, pattern, weight);
        }
    }

    /**
     * LAYER 3: Render edge symbols (setText - arrowheads, markers)
     * @param {Object} edge - Edge to render
     */
    renderEdgeSymbols(edge) {
        if (!edge.renderedWaypoints || edge.renderedWaypoints.length < 2) {
            return;
        }

        if (this.verbose && edge.label === 'Query') {
            console.log(`Query edge renderedWaypoints:`, edge.renderedWaypoints);
        }

        const { getArrowSymbolForEdge } = require('./text-arrow-symbols');

        // Render start arrow/marker if specified
        if (edge.start_arrow && edge.start_arrow !== 'none' && edge.start_arrow !== '') {
            const { ArrowSymbols } = require('./text-arrow-symbols');
            let startChar;

            // Check if it's a dot/marker instead of arrow
            if (edge.start_arrow === 'dot' || edge.start_arrow === 'circle') {
                startChar = ArrowSymbols.FILLED_DOT;  // ●
            } else if (edge.start_arrow === 'hollow' || edge.start_arrow === 'open') {
                startChar = ArrowSymbols.HOLLOW_DOT;  // ○
            } else {
                startChar = getArrowSymbolForEdge(edge.renderedWaypoints, true);
            }

            if (startChar) {
                // If there are offset waypoints, place symbol at waypoint[1] instead of waypoint[0]
                // This avoids overlapping when edges share endpoints but have offsets
                let startIdx = 0;
                if (edge.renderedWaypoints.length > 2) {
                    const [r0, c0] = edge.renderedWaypoints[0];
                    const [r1, c1] = edge.renderedWaypoints[1];
                    const dist = Math.abs(r1 - r0) + Math.abs(c1 - c0);
                    // If first segment is very short (< 3 chars), it's likely an offset adjustment
                    if (dist < 3) {
                        startIdx = 1;
                    }
                }

                const [row, col] = edge.renderedWaypoints[startIdx];
                if (this.verbose) {
                    console.log(`Rendering start marker for ${edge.from}->${edge.to}: ${startChar} at [${row}, ${col}]`);
                }
                this.canvas.setText(row, col, startChar);

                // For VERTICAL arrows and DOTS intersecting horizontal edges, remove horizontal flags from adjacent cells
                const { ArrowSymbols } = require('./text-arrow-symbols');
                const { BoxFlags } = require('./text-box-drawing');

                if (startChar === ArrowSymbols.UP || startChar === ArrowSymbols.DOWN ||
                    startChar === ArrowSymbols.FILLED_DOT || startChar === ArrowSymbols.HOLLOW_DOT) {
                    // Vertical arrow or dot - remove RIGHT flag from cell to the left, LEFT flag from cell to the right
                    this.canvas.removeFlags(row, col - 1, BoxFlags.RIGHT);
                    this.canvas.removeFlags(row, col + 1, BoxFlags.LEFT);
                }
            }
        }

        // Render end arrow/marker if specified
        if (edge.end_arrow && edge.end_arrow !== 'none' && edge.end_arrow !== '') {
            const { ArrowSymbols } = require('./text-arrow-symbols');
            let endChar;

            // Check if it's a dot/marker instead of arrow
            if (edge.end_arrow === 'dot' || edge.end_arrow === 'circle') {
                endChar = ArrowSymbols.FILLED_DOT;  // ●
            } else if (edge.end_arrow === 'hollow' || edge.end_arrow === 'open') {
                endChar = ArrowSymbols.HOLLOW_DOT;  // ○
            } else {
                endChar = getArrowSymbolForEdge(edge.renderedWaypoints, false);
            }

            if (endChar) {
                // If there are offset waypoints, place symbol at waypoint[length-2] instead of waypoint[length-1]
                // This avoids overlapping when edges share endpoints but have offsets
                let endIdx = edge.renderedWaypoints.length - 1;
                if (edge.renderedWaypoints.length > 2) {
                    const [r1, c1] = edge.renderedWaypoints[endIdx - 1];
                    const [r2, c2] = edge.renderedWaypoints[endIdx];
                    const dist = Math.abs(r2 - r1) + Math.abs(c2 - c1);
                    // If last segment is very short (< 3 chars), it's likely an offset adjustment
                    if (dist < 3) {
                        endIdx = edge.renderedWaypoints.length - 2;
                    }
                }

                const [row, col] = edge.renderedWaypoints[endIdx];
                if (this.verbose) {
                    console.log(`Rendering end marker for ${edge.from}->${edge.to}: ${endChar} at [${row}, ${col}]`);
                }
                this.canvas.setText(row, col, endChar);

                // For VERTICAL arrows and DOTS intersecting horizontal edges, remove horizontal flags from adjacent cells
                // This creates gaps: ━━━╸▲╺━━━ instead of ━━━━▲━━━━ or ───╴●╶─── instead of ─────●─────
                const { BoxFlags } = require('./text-box-drawing');

                if (endChar === ArrowSymbols.UP || endChar === ArrowSymbols.DOWN ||
                    endChar === ArrowSymbols.FILLED_DOT || endChar === ArrowSymbols.HOLLOW_DOT) {
                    // Vertical arrow or dot - remove RIGHT flag from cell to the left, LEFT flag from cell to the right
                    this.canvas.removeFlags(row, col - 1, BoxFlags.RIGHT);
                    this.canvas.removeFlags(row, col + 1, BoxFlags.LEFT);
                }
                // Note: Horizontal arrows (◀▶) do NOT get this treatment
            }
        }
    }

    /**
     * LAYER 4: Render edge label (setText)
     * @param {Object} edge - Edge to render
     */
    renderEdgeLabel(edge) {
        // Render edge label if present
        if (edge.label && edge.renderedWaypoints && edge.renderedWaypoints.length >= 2) {
            // Calculate geometric center of the path
            // For now, use middle of the path based on distance, not waypoint index

            // Find total path length in characters
            let totalLength = 0;
            for (let i = 0; i < edge.renderedWaypoints.length - 1; i++) {
                const [r1, c1] = edge.renderedWaypoints[i];
                const [r2, c2] = edge.renderedWaypoints[i + 1];
                totalLength += Math.abs(r2 - r1) + Math.abs(c2 - c1);
            }

            // Find the waypoint segment that contains the midpoint
            const targetLength = totalLength / 2;
            let accumulatedLength = 0;
            let labelRow = edge.renderedWaypoints[0][0];
            let labelCol = edge.renderedWaypoints[0][1];

            for (let i = 0; i < edge.renderedWaypoints.length - 1; i++) {
                const [r1, c1] = edge.renderedWaypoints[i];
                const [r2, c2] = edge.renderedWaypoints[i + 1];
                const segmentLength = Math.abs(r2 - r1) + Math.abs(c2 - c1);

                if (accumulatedLength + segmentLength >= targetLength) {
                    // Midpoint is in this segment
                    const offset = targetLength - accumulatedLength;

                    if (r1 === r2) {
                        // Horizontal segment
                        labelRow = r1;
                        labelCol = c1 < c2 ? c1 + offset : c1 - offset;
                    } else {
                        // Vertical segment
                        labelCol = c1;
                        labelRow = r1 < r2 ? r1 + offset : r1 - offset;
                    }
                    break;
                }

                accumulatedLength += segmentLength;
            }

            // Center label around midpoint
            const labelStartCol = Math.round(labelCol - edge.label.length / 2);

            // Place text character by character
            for (let i = 0; i < edge.label.length; i++) {
                this.canvas.setText(labelRow, labelStartCol + i, edge.label[i]);
            }
        }
    }

    /**
     * Create orthogonal path through multiple waypoints
     * @param {Array} start - [row, col]
     * @param {Array} intermediateWaypoints - Array of [row, col] waypoints
     * @param {Array} end - [row, col]
     * @param {string} pathType - Routing preference
     * @returns {Array<[number, number]>} - Complete orthogonal path
     */
    createOrthogonalPathThroughWaypoints(start, intermediateWaypoints, end, pathType) {
        const allPoints = [start, ...intermediateWaypoints, end];
        const result = [];

        // Connect each consecutive pair of points with orthogonal segments
        for (let i = 0; i < allPoints.length - 1; i++) {
            const [row1, col1] = allPoints[i];
            const [row2, col2] = allPoints[i + 1];

            const segment = this.createOrthogonalPath(row1, col1, row2, col2, pathType);

            // Add segment, avoiding duplicate points at junctions
            if (result.length === 0) {
                result.push(...segment);
            } else {
                // Skip first point of segment if it equals last point of result
                const lastPoint = result[result.length - 1];
                const firstSegmentPoint = segment[0];
                if (lastPoint[0] === firstSegmentPoint[0] && lastPoint[1] === firstSegmentPoint[1]) {
                    result.push(...segment.slice(1));
                } else {
                    result.push(...segment);
                }
            }
        }

        return result;
    }

    /**
     * Create orthogonal path between two points
     * @param {number} startRow
     * @param {number} startCol
     * @param {number} endRow
     * @param {number} endCol
     * @param {string} pathType - '--' (horizontal first), '|-' (vertical first), '-|' (horizontal first)
     * @returns {Array<[number, number]>} - Waypoints
     */
    createOrthogonalPath(startRow, startCol, endRow, endCol, pathType) {
        // If already aligned (horizontal or vertical), just use direct path
        if (startRow === endRow || startCol === endCol) {
            return [[startRow, startCol], [endRow, endCol]];
        }

        // Determine routing based on path_type
        if (pathType === '|-') {
            // Vertical first, then horizontal
            return [
                [startRow, startCol],
                [endRow, startCol],
                [endRow, endCol]
            ];
        } else {
            // Horizontal first, then vertical (default, includes '--' and '-|')
            // Note: '-|' in the original context means "auto", which we default to horizontal-first
            return [
                [startRow, startCol],
                [startRow, endCol],
                [endRow, endCol]
            ];
        }
    }

    /**
     * Get edge pattern from edge properties
     * Uses named style (edge.style) which is looked up in style definitions
     * @param {Object} edge - Edge object
     * @returns {string} - 'solid', 'dashed', or 'dotted'
     */
    getEdgePattern(edge) {
        // Check named style (e.g., style: "dashed", "dotted")
        if (edge.style) {
            if (edge.style.includes('dotted')) {
                return 'dotted';
            }
            if (edge.style.includes('dashed')) {
                return 'dashed';
            }
        }

        // Check explicit pattern property
        if (edge.pattern === 'dotted') {
            return 'dotted';
        }
        if (edge.pattern === 'dashed') {
            return 'dashed';
        }

        // Check stroke-dasharray (for compatibility)
        if (edge['stroke-dasharray'] && edge['stroke-dasharray'] !== 'none' && edge['stroke-dasharray'] !== '') {
            return 'dashed';
        }

        return 'solid';
    }

    /**
     * Get edge weight from edge properties
     * Uses named style (edge.style) and stroke-width
     * @param {Object} edge - Edge object
     * @returns {string} - 'light' or 'heavy'
     */
    getEdgeWeight(edge) {
        // Check named style (e.g., style: "thick")
        if (edge.style && (edge.style.includes('thick') || edge.style.includes('heavy'))) {
            return 'heavy';
        }

        // Check explicit weight property
        if (edge.weight === 'heavy' || edge.weight === 'bold') {
            return 'heavy';
        }

        // Check stroke-width (>= 3 is heavy)
        const strokeWidth = edge['stroke-width'] || edge.strokeWidth || 1;
        if (strokeWidth >= 3) {
            return 'heavy';
        }

        return 'light';
    }

    /**
     * Determine box drawing style for a node
     * @param {Object} node - Node object
     * @returns {string} Style name ('light' or 'heavy')
     */
    getBoxStyle(node) {
        // Determine pattern
        let pattern = 'solid';
        if (node.style) {
            if (node.style.includes('dotted')) {
                pattern = 'dotted';
            } else if (node.style.includes('dashed')) {
                pattern = 'dashed';
            }
        } else if (node['stroke-dasharray'] && node['stroke-dasharray'] !== 'none' && node['stroke-dasharray'] !== '') {
            pattern = 'dashed';
        }

        // Determine weight
        let weight = 'light';
        if (node.style && (node.style.includes('thick') || node.style.includes('heavy'))) {
            weight = 'heavy';
        } else {
            const strokeWidth = node['stroke-width'] || node.strokeWidth || 1;
            if (strokeWidth >= 3) {
                weight = 'heavy';
            }
        }

        return `${pattern}-${weight}`;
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
