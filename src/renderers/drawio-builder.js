const fs = require('fs');

/**
 * DrawioBuilder - Helper class for creating draw.io files
 *
 * Wraps the @open-pencil/drawio library with a high-level API
 * for adding nodes and edges from boxesandarrows layout data.
 *
 * Uses dynamic import since @open-pencil/drawio is an ES module.
 */
class DrawioBuilder {
    constructor(options = {}) {
        this.options = options;
        this.cells = [];
        this.cellIdCounter = 2; // 0 and 1 are reserved for root cells
        this.drawioModule = null; // Will be loaded via dynamic import
    }

    /**
     * Initialize the draw.io module (async)
     */
    async init() {
        if (!this.drawioModule) {
            this.drawioModule = await import('@open-pencil/drawio');
        }
    }

    /**
     * Add a node to the diagram
     * @param {Object} node - Node with id, label, x, y, width, height, fillColor, shape
     */
    addNode(node) {
        // Add main node cell
        this._addNodeCell(node);

        // Add label_above if present
        if (node.labelAbove) {
            this._addLabelAbove(node);
        }

        // Add label_below if present
        if (node.labelBelow) {
            this._addLabelBelow(node);
        }
    }

    /**
     * Add the main node cell
     * @private
     */
    _addNodeCell(node) {
        const cellId = `node_${node.id}`;

        // Build style object
        const styleValues = this._buildNodeStyle(node);

        // Create cell structure
        const cell = {
            id: cellId,
            parent: '1', // Default layer
            kind: 'vertex',
            value: node.label !== undefined ? node.label : (node.id || ''),
            style: {
                names: [],
                values: styleValues
            },
            geometry: {
                x: Math.round(node.x),
                y: Math.round(node.y),
                width: Math.round(node.width),
                height: Math.round(node.height),
                relative: false,
                points: [],
                sourcePoint: null,
                targetPoint: null,
                offset: null
            },
            visible: true,
            source: null,
            target: null,
            attributes: {}
        };

        this.cells.push(cell);
    }

    /**
     * Add a label_above text cell
     * @private
     */
    _addLabelAbove(node) {
        const labelId = `label_above_${node.id}`;

        // Calculate position: centered above node
        const labelX = Math.round(node.x);
        const labelY = Math.round(node.y - 15);  // 15 units above
        const labelWidth = Math.round(node.width);
        const labelHeight = 20;  // Fixed height for text

        const cell = {
            id: labelId,
            parent: '1',
            kind: 'vertex',
            value: node.labelAbove,
            style: {
                names: [],
                values: {
                    text: '1',
                    html: '1',
                    align: 'center',
                    verticalAlign: 'bottom',
                    fontSize: '12',
                    fontColor: '#666666'
                }
            },
            geometry: {
                x: labelX,
                y: labelY,
                width: labelWidth,
                height: labelHeight,
                relative: false,
                points: [],
                sourcePoint: null,
                targetPoint: null,
                offset: null
            },
            visible: true,
            source: null,
            target: null,
            attributes: {}
        };

        this.cells.push(cell);
    }

    /**
     * Add a label_below text cell
     * @private
     */
    _addLabelBelow(node) {
        const labelId = `label_below_${node.id}`;

        // Calculate position: centered below node
        const labelX = Math.round(node.x);
        const labelY = Math.round(node.y + node.height + 5);  // 5 units below
        const labelWidth = Math.round(node.width);
        const labelHeight = 20;

        const cell = {
            id: labelId,
            parent: '1',
            kind: 'vertex',
            value: node.labelBelow,
            style: {
                names: [],
                values: {
                    text: '1',
                    html: '1',
                    align: 'center',
                    verticalAlign: 'top',
                    fontSize: '12',
                    fontColor: '#666666'
                }
            },
            geometry: {
                x: labelX,
                y: labelY,
                width: labelWidth,
                height: labelHeight,
                relative: false,
                points: [],
                sourcePoint: null,
                targetPoint: null,
                offset: null
            },
            visible: true,
            source: null,
            target: null,
            attributes: {}
        };

        this.cells.push(cell);
    }

    /**
     * Add an edge to the diagram
     * @param {Object} edge - Edge with id, from, to, label, points
     */
    addEdge(edge) {
        const cellId = `edge_${edge.id || this.cellIdCounter++}`;

        // Build style object
        const styleValues = this._buildEdgeStyle(edge);

        // Create edge cell
        const cell = {
            id: cellId,
            parent: '1',
            kind: 'edge',
            value: edge.label || '',
            style: {
                names: [],
                values: styleValues
            },
            geometry: {
                x: 0,
                y: 0,
                width: 0,
                height: 0,
                relative: true,
                points: edge.points || [],
                sourcePoint: null,
                targetPoint: null,
                offset: null
            },
            visible: true,
            source: `node_${edge.from}`,
            target: `node_${edge.to}`,
            attributes: {}
        };

        this.cells.push(cell);
    }

    /**
     * Build draw.io style values for a node
     * @private
     */
    _buildNodeStyle(node) {
        const style = {
            html: '1',
            whiteSpace: 'wrap'
        };

        // Handle custom shapes with embedded SVG
        if (node.shape === 'custom' && node.svgContent) {
            // Draw.io requires URL-encoded SVG (not base64!)
            // Remove XML declaration and clean the SVG
            let cleanSvg = node.svgContent
                .replace(/<\?xml[^>]*\?>\s*/g, '')
                .trim();

            // URL encode for draw.io
            const encodedSvg = encodeURIComponent(cleanSvg);

            style.shape = 'image';
            style.image = `data:image/svg+xml,${encodedSvg}`;
            style.imageAspect = '0';  // Don't maintain aspect ratio of container
            style.aspect = 'fixed';    // Maintain aspect ratio of image

            // For images, we still want transparent background if specified
            if (node.fillColor) {
                style.fillColor = node.fillColor;
            }
            if (node.strokeColor) {
                style.strokeColor = node.strokeColor;
            }
        } else {
            // Regular shapes
            const shape = this._mapShape(node.shape);
            if (shape) {
                style.shape = shape;
            }

            // Add fill color (explicit or from CSS class)
            const fillColor = node.fillColor || this._mapCssClassToColor(node.cssClass);
            if (fillColor) {
                style.fillColor = fillColor;
            }

            // Add stroke color if specified
            const strokeColor = node.strokeColor || this._mapCssClassToStroke(node.cssClass);
            if (strokeColor) {
                style.strokeColor = strokeColor;
            }

            // Add stroke width if specified
            if (node.strokeWidth !== undefined) {
                style.strokeWidth = String(node.strokeWidth);  // Draw.io wants string
            }

            // Rounded corners
            if (node.rounded) {
                style.rounded = '1';
            } else {
                style.rounded = '0';
            }
        }

        return style;
    }

    /**
     * Map CSS class to fill color
     * Based on colors-style.json definitions
     * @private
     */
    _mapCssClassToColor(cssClass) {
        if (!cssClass) return null;

        const colorMap = {
            'node-current': '#29B6CC',
            'node-new': '#FFCB56',
            'group-current': '#B9E4E8',
            'group-new': '#FFfdF0',
            'super-group': '#f5f5f5'
        };

        return colorMap[cssClass] || null;
    }

    /**
     * Map CSS class to stroke color
     * Based on colors-style.json definitions
     * @private
     */
    _mapCssClassToStroke(cssClass) {
        if (!cssClass) return null;

        const strokeMap = {
            'node-current': '#29B6CC',
            'node-new': '#FFCB56',
            'group-current': '#B9E4E8',
            'group-new': '#FFEDd0',
            'super-group': '#e0e0e0'
        };

        return strokeMap[cssClass] || null;
    }

    /**
     * Build draw.io style values for an edge
     * @private
     */
    _buildEdgeStyle(edge) {
        const style = {
            edgeStyle: 'orthogonalEdgeStyle',
            rounded: '0',
            orthogonalLoop: '1',
            jettySize: 'auto',
            html: '1',
            endArrow: 'classic'
        };

        // Add stroke color if specified
        if (edge.strokeColor) {
            style.strokeColor = edge.strokeColor;
        }

        // Add stroke width if specified
        if (edge.strokeWidth) {
            style.strokeWidth = String(edge.strokeWidth);
        }

        // Dashed lines
        if (edge.dashed) {
            style.dashed = '1';
        }

        return style;
    }

    /**
     * Map boxesandarrows shape names to draw.io shapes
     * @private
     */
    _mapShape(shapeName) {
        if (!shapeName) {
            return 'rectangle';
        }

        const shapeMap = {
            'rectangle': 'rectangle',
            'ellipse': 'ellipse',
            'circle': 'ellipse',
            'cylinder': 'cylinder',
            'diamond': 'rhombus',
            'parallelogram': 'parallelogram',
            'hexagon': 'hexagon',
            'triangle': 'triangle',
            'cloud': 'cloud'
        };

        return shapeMap[shapeName.toLowerCase()] || 'rectangle';
    }

    /**
     * Save the diagram to a .drawio file
     * @param {string} outputPath - Path to save the .drawio file
     */
    async save(outputPath) {
        // Ensure module is loaded
        await this.init();

        // Build the draw.io file structure
        const file = {
            pages: [{
                id: 'page1',
                name: 'Page-1',
                attributes: {
                    grid: '1',
                    gridSize: '10',
                    guides: '1',
                    tooltips: '1',
                    connect: '1',
                    arrows: '1',
                    fold: '1',
                    page: '1',
                    pageScale: '1',
                    pageWidth: '850',
                    pageHeight: '1100',
                    math: '0',
                    shadow: '0'
                },
                rootId: '0',
                layers: [{
                    id: '1',
                    name: 'Default',
                    visible: true,
                    locked: false
                }],
                cells: this.cells
            }],
            unreadable: []
        };

        // Write the file
        const xml = this.drawioModule.writeDrawIOFile(file);
        fs.writeFileSync(outputPath, xml, 'utf8');
    }
}

module.exports = DrawioBuilder;
