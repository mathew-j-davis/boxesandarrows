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
        this.customShapes = null; // Will be set if custom shapes are used

        // Store custom shape connection points for anchor resolution
        // Map: nodeName -> { anchorName -> {x, y}, anchorIndex -> {x, y} }
        this.customAnchors = new Map();

        // Label positioning uses consistent behavior across renderers:
        // y_offset is the gap in pixels (not a ratio)
        // For label_above: gap from baseline to node top
        // For label_below: gap from node bottom to text top
        // Uses existing y_offset attribute name for consistency with other positioning
    }

    /**
     * Set custom shapes to embed in the diagram
     * @param {Map} customShapes - Map of shapeName -> shapeData from CustomShapeLoader
     */
    setCustomShapes(customShapes) {
        this.customShapes = customShapes;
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
     * Convert text with newlines to HTML format for draw.io
     * Since draw.io uses html='1', newlines need to be <br/> tags
     * @private
     */
    _formatTextForDrawio(text) {
        if (!text) return '';
        // Simply convert newlines to <br/> tags
        // The draw.io library will handle XML escaping
        return String(text).replace(/\n/g, '<br/>');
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
            value: this._formatTextForDrawio(node.label !== undefined ? node.label : (node.id || '')),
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

        // Calculate label height and gap based on actual font size from styles
        const fontSize = node.labelAboveStyles?.fontSize ? parseInt(node.labelAboveStyles.fontSize) : 12;
        const lineHeight = node.labelAboveStyles?.spacing ? parseFloat(node.labelAboveStyles.spacing) : 1.2;
        const labelHeight = Math.ceil(fontSize * lineHeight) + 4;  // Add small padding
        const yOffset = node.labelAboveStyles?.yOffset !== undefined ? Number(node.labelAboveStyles.yOffset) : 9;  // Gap in pixels from style config

        // Position cell above the node
        // y_offset is gap in pixels from baseline to node top edge
        // Use verticalAlign=bottom so text baseline aligns to cell bottom
        // Cell bottom = nodeTop - yOffset
        // Cell top = cell bottom - labelHeight
        const labelX = Math.round(node.x);
        const labelY = Math.round(node.y - yOffset - labelHeight);
        const labelWidth = Math.round(node.width);

        const cell = {
            id: labelId,
            parent: '1',
            kind: 'vertex',
            value: this._formatTextForDrawio(node.labelAbove),
            style: {
                names: [],
                values: {
                    text: '1',
                    html: '1',
                    fillColor: 'none',
                    strokeColor: 'none',
                    // Apply mapped styles with defaults
                    align: node.labelAboveStyles?.align || 'center',
                    verticalAlign: node.labelAboveStyles?.verticalAlign || 'bottom',  // Bottom aligns baseline to cell bottom
                    fontSize: node.labelAboveStyles?.fontSize || '12',
                    fontColor: node.labelAboveStyles?.fontColor || '#666666',
                    spacingTop: '0',
                    spacingBottom: '0',
                    ...(node.labelAboveStyles?.fontStyle && { fontStyle: node.labelAboveStyles.fontStyle }),
                    ...(node.labelAboveStyles?.fontFamily && { fontFamily: node.labelAboveStyles.fontFamily }),
                    ...(node.labelAboveStyles?.spacing && { spacing: node.labelAboveStyles.spacing })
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

        // Calculate label height and gap based on actual font size from styles
        const fontSize = node.labelBelowStyles?.fontSize ? parseInt(node.labelBelowStyles.fontSize) : 12;
        const lineHeight = node.labelBelowStyles?.spacing ? parseFloat(node.labelBelowStyles.spacing) : 1.2;
        const labelHeight = Math.ceil(fontSize * lineHeight) + 4;  // Add small padding
        const yOffset = node.labelBelowStyles?.yOffset !== undefined ? Number(node.labelBelowStyles.yOffset) : 7;  // Gap in pixels from style config

        // Position cell below node
        // y_offset is gap in pixels from node bottom to text top
        // With verticalAlign=top, text renders at cell top
        // So: cell top = nodeBottom + yOffset
        const labelX = Math.round(node.x);
        const labelY = Math.round(node.y + node.height + yOffset);
        const labelWidth = Math.round(node.width);

        const cell = {
            id: labelId,
            parent: '1',
            kind: 'vertex',
            value: this._formatTextForDrawio(node.labelBelow),
            style: {
                names: [],
                values: {
                    text: '1',
                    html: '1',
                    fillColor: 'none',
                    strokeColor: 'none',
                    // Apply mapped styles with defaults
                    align: node.labelBelowStyles?.align || 'center',
                    verticalAlign: node.labelBelowStyles?.verticalAlign || 'top',
                    fontSize: node.labelBelowStyles?.fontSize || '12',
                    fontColor: node.labelBelowStyles?.fontColor || '#666666',
                    spacingTop: '0',
                    spacingBottom: '0',
                    ...(node.labelBelowStyles?.fontStyle && { fontStyle: node.labelBelowStyles.fontStyle }),
                    ...(node.labelBelowStyles?.fontFamily && { fontFamily: node.labelBelowStyles.fontFamily }),
                    ...(node.labelBelowStyles?.spacing && { spacing: node.labelBelowStyles.spacing })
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
     * @param {Object} edge - Edge with id, from, to, label, waypoints
     */
    addEdge(edge) {
        const cellId = `edge_${edge.id || this.cellIdCounter++}`;

        // Build style object
        const styleValues = this._buildEdgeStyle(edge);

        // Convert waypoints to draw.io point format
        // Filter out control points, keep only regular waypoints
        const points = (edge.waypoints || [])
            .filter(wp => !wp.isControl)
            .map(wp => ({ x: Math.round(wp.x), y: Math.round(wp.y) }));

        // Create edge cell
        const cell = {
            id: cellId,
            parent: '1',
            kind: 'edge',
            value: this._formatTextForDrawio(edge.label || ''),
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
                points: points,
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

        // Check if this node has drawio.shape specification (file-path based)
        if (node.drawioShape && node.drawioShape.path) {
            const { path, type, params } = node.drawioShape;
            const fs = require('fs');
            const pathModule = require('path');

            // Resolve path relative to working directory
            const resolvedPath = pathModule.resolve(path);

            if (!fs.existsSync(resolvedPath)) {
                console.warn(`Draw.io shape file not found: ${path}, using rectangle`);
                style.shape = 'rectangle';
            } else {
                try {
                    if (type === 'static') {
                        // Phase 1: Load XML, encode, embed
                        const shapeXml = fs.readFileSync(resolvedPath, 'utf-8');
                        const { encodeStencil } = require('../../scripts/encode-shape');
                        const stencilEncoded = encodeStencil(shapeXml);
                        style.shape = `stencil(${stencilEncoded})`;

                        // Extract and store connection points for custom anchor resolution
                        this._extractConnectionPoints(node.id, shapeXml);

                        // Apply colors
                        if (node.fillColor !== undefined) {
                            style.fillColor = node.fillColor;
                        }
                        if (node.strokeColor !== undefined) {
                            style.strokeColor = node.strokeColor;
                        }
                        if (node.strokeWidth !== undefined) {
                            if (node.strokeWidth === 0 || node.strokeWidth === '0') {
                                style.strokeColor = 'none';
                            } else {
                                style.strokeWidth = node.strokeWidth;
                            }
                        }
                    } else if (type === 'dynamic') {
                        // Phase 2: Execute JS, capture geometry, encode
                        const ShapeExecutor = require('./shape-executor');

                        // Execute JavaScript shape with parameters
                        const shapeXml = ShapeExecutor.execute(
                            resolvedPath,
                            100,  // width
                            100,  // height
                            params || {}  // custom.* parameters
                        );

                        // Encode and embed
                        const { encodeStencil } = require('../../scripts/encode-shape');
                        const stencilEncoded = encodeStencil(shapeXml);
                        style.shape = `stencil(${stencilEncoded})`;

                        // Extract and store connection points for custom anchor resolution
                        this._extractConnectionPoints(node.id, shapeXml);

                        // Apply colors
                        if (node.fillColor !== undefined) {
                            style.fillColor = node.fillColor;
                        }
                        if (node.strokeColor !== undefined) {
                            style.strokeColor = node.strokeColor;
                        }
                        if (node.strokeWidth !== undefined) {
                            if (node.strokeWidth === 0 || node.strokeWidth === '0') {
                                style.strokeColor = 'none';
                            } else {
                                style.strokeWidth = node.strokeWidth;
                            }
                        }
                    } else if (type === 'svg') {
                        // Phase 3: Embed SVG (Future)
                        console.warn(`SVG shapes not yet implemented: ${path}, using rectangle`);
                        style.shape = 'rectangle';
                    } else {
                        console.warn(`Unknown draw.io shape type: ${type}, using rectangle`);
                        style.shape = 'rectangle';
                    }
                } catch (error) {
                    console.error(`Error loading draw.io shape from ${path}:`, error.message);
                    style.shape = 'rectangle';
                }
            }
        }
        // Handle custom parameterized shapes (custom.shape-name) - Phase 2
        else if (node.isCustomShape && node.customParams) {
            // Set the shape to the draw.io shape ID
            // e.g., custom.rounded-cross -> mxgraph.custom.rounded_cross
            const CustomShapeLoader = require('./custom-shape-loader');
            const loader = new CustomShapeLoader();
            style.shape = loader.toDrawioShapeId(node.shape);

            // Add custom parameters to the style
            // These will be read by the shape's paintVertexShape method
            for (const [paramName, paramValue] of Object.entries(node.customParams)) {
                // Convert kebab-case to camelCase for parameter names
                // delivery-team -> deliveryTeam (but most are already camelCase like thickness)
                const camelParamName = paramName.includes('-')
                    ? paramName.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())
                    : paramName;

                style[camelParamName] = String(paramValue);
            }

            // Still allow fill and stroke overrides
            if (node.fillColor !== undefined) {
                style.fillColor = node.fillColor;
            }
            if (node.strokeColor !== undefined) {
                style.strokeColor = node.strokeColor;
            }
        }
        // Handle custom shapes with embedded SVG
        else if (node.shape === 'custom' && node.svgContent) {
            // Draw.io requires URL-encoded SVG (not base64!)
            // Remove XML declaration and clean the SVG
            let cleanSvg = node.svgContent
                .replace(/<\?xml[^>]*\?>\s*/g, '')
                .trim();

            // URL encode for draw.io
            const encodedSvg = encodeURIComponent(cleanSvg);

            style.shape = 'image';
            style.image = `data:image/svg+xml,${encodedSvg}`;
            style.imageAspect = '1';  // Preserve aspect ratio of image (1=preserve, 0=stretch)
            style.aspect = 'fixed';    // Keep aspect ratio fixed

            // For images, we still want transparent background if specified
            if (node.fillColor) {
                style.fillColor = node.fillColor;
            }
            if (node.strokeColor) {
                style.strokeColor = node.strokeColor;
            }
        } else {
            // Handle shape="none" (text-only labels with no fill/stroke)
            if (node.shape === 'none') {
                style.shape = 'rectangle';  // Draw.io needs a shape, use rectangle
                style.fillColor = 'none';
                style.strokeColor = 'none';
            } else {
                // Regular shapes
                const shape = this._mapShape(node.shape);
                if (shape) {
                    style.shape = shape;
                }

                // Priority: CSV properties → CSS class → mapped styles → defaults
                // 1. Apply mapped styles from style system first (lowest priority)
                if (node.mappedStyles) {
                    Object.assign(style, node.mappedStyles);
                }

                // 2. CSS class overrides (medium priority)
                const cssClassFill = this._mapCssClassToColor(node.cssClass);
                if (cssClassFill) {
                    style.fillColor = cssClassFill;
                }

                const cssClassStroke = this._mapCssClassToStroke(node.cssClass);
                if (cssClassStroke) {
                    style.strokeColor = cssClassStroke;
                }

                // 3. CSV explicit properties override everything (highest priority)
                if (node.fillColor !== undefined) {
                    style.fillColor = node.fillColor;
                }

                if (node.strokeColor !== undefined) {
                    style.strokeColor = node.strokeColor;
                }

                if (node.strokeWidth !== undefined) {
                    // Handle stroke-width: 0 as "hide stroke"
                    if (node.strokeWidth === 0 || node.strokeWidth === '0') {
                        style.strokeColor = 'none';
                        style.strokeWidth = '0';
                    } else {
                        style.strokeWidth = String(node.strokeWidth);
                    }
                }

                // Ensure rounded is set
                if (!style.rounded) {
                    style.rounded = '0';
                }
            }
        }

        // Apply label text styles (font properties for the node's label)
        if (node.mappedLabelStyles) {
            // Only apply non-empty font properties
            if (node.mappedLabelStyles.fontSize) {
                style.fontSize = node.mappedLabelStyles.fontSize;
            }
            if (node.mappedLabelStyles.fontColor) {
                style.fontColor = node.mappedLabelStyles.fontColor;
            }
            if (node.mappedLabelStyles.fontStyle) {
                style.fontStyle = node.mappedLabelStyles.fontStyle;
            }
            if (node.mappedLabelStyles.fontFamily) {
                style.fontFamily = node.mappedLabelStyles.fontFamily;
            }
            if (node.mappedLabelStyles.spacing) {
                style.spacing = node.mappedLabelStyles.spacing;
            }
            if (node.mappedLabelStyles.align) {
                style.align = node.mappedLabelStyles.align;
            }
            if (node.mappedLabelStyles.verticalAlign) {
                style.verticalAlign = node.mappedLabelStyles.verticalAlign;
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

        // Enable curves if edge has control points
        if (edge.curved) {
            style.curved = '1';
            style.rounded = '1';
        }

        // Add stroke color (always set for edges)
        style.strokeColor = edge.strokeColor || '#ccc';

        // Add stroke width (always set for edges)
        style.strokeWidth = String(edge.strokeWidth || 1.5);

        // Dashed lines
        if (edge.dashed) {
            style.dashed = '1';
        }

        // Set exit/entry points based on custom anchors (priority) or standard anchors
        // Custom anchors: for custom shapes with named/indexed connection points
        let exitPoint = null;
        let entryPoint = null;

        // Try custom anchor first (from custom shapes)
        if (edge.start_anchor_custom || edge.start_anchor_index !== undefined) {
            exitPoint = this._resolveCustomAnchor(edge.from, edge.start_anchor_custom, edge.start_anchor_index);
        }
        // Fall back to standard anchor
        if (!exitPoint) {
            exitPoint = this._anchorToExitPoint(edge.startAnchor);
        }

        if (exitPoint) {
            style.exitX = String(exitPoint.x);
            style.exitY = String(exitPoint.y);
            style.exitDx = '0';
            style.exitDy = '0';
            style.exitPerimeter = '0';
        }

        // Try custom anchor first (from custom shapes)
        if (edge.end_anchor_custom || edge.end_anchor_index !== undefined) {
            entryPoint = this._resolveCustomAnchor(edge.to, edge.end_anchor_custom, edge.end_anchor_index);
        }
        // Fall back to standard anchor
        if (!entryPoint) {
            entryPoint = this._anchorToExitPoint(edge.endAnchor);
        }

        if (entryPoint) {
            style.entryX = String(entryPoint.x);
            style.entryY = String(entryPoint.y);
            style.entryDx = '0';
            style.entryDy = '0';
            style.entryPerimeter = '0';
        }

        return style;
    }

    /**
     * Extract connection points from shape XML and store for anchor resolution
     * @private
     * @param {string} nodeId - Node ID
     * @param {string} shapeXml - Shape XML content
     */
    _extractConnectionPoints(nodeId, shapeXml) {
        const anchors = {
            byName: {},
            byIndex: []
        };

        // Extract all <constraint> tags
        const constraintRegex = /<constraint([^>]*)>/g;
        let match;
        let index = 0;

        while ((match = constraintRegex.exec(shapeXml)) !== null) {
            const constraintAttrs = match[1];

            // Extract x, y, and name attributes
            const xMatch = constraintAttrs.match(/x="([^"]+)"/);
            const yMatch = constraintAttrs.match(/y="([^"]+)"/);
            const nameMatch = constraintAttrs.match(/name="([^"]+)"/);

            if (xMatch && yMatch) {
                const point = {
                    x: parseFloat(xMatch[1]),
                    y: parseFloat(yMatch[1])
                };

                // Store by index
                anchors.byIndex[index] = point;

                // Store by name if present
                if (nameMatch) {
                    anchors.byName[nameMatch[1]] = point;
                }

                index++;
            }
        }

        // Store in map
        this.customAnchors.set(nodeId, anchors);
    }

    /**
     * Resolve custom anchor point from stored connection points
     * @private
     * @param {string} nodeName - Node name to find shape for
     * @param {string} anchorName - Anchor name (e.g., "N", "E", "S", "W")
     * @param {number} anchorIndex - Anchor index (0-based)
     * @returns {object|null} - {x, y} coordinates (0-1 normalized) or null
     */
    _resolveCustomAnchor(nodeName, anchorName, anchorIndex) {
        // Look up stored anchors for this node
        const anchors = this.customAnchors.get(nodeName);
        if (!anchors) {
            return null;
        }

        // Try by name first (priority)
        if (anchorName && anchors.byName[anchorName]) {
            return anchors.byName[anchorName];
        }

        // Try by index
        if (anchorIndex !== undefined && anchors.byIndex[anchorIndex]) {
            return anchors.byIndex[anchorIndex];
        }

        return null;
    }

    /**
     * Convert anchor name to draw.io exit/entry point (0-1 normalized)
     * @private
     */
    _anchorToExitPoint(anchor) {
        if (!anchor) return null;

        const anchorMap = {
            'center': { x: 0.5, y: 0.5 },
            'north': { x: 0.5, y: 0 },
            'south': { x: 0.5, y: 1 },
            'east': { x: 1, y: 0.5 },
            'west': { x: 0, y: 0.5 },
            'northeast': { x: 1, y: 0 },
            'northwest': { x: 0, y: 0 },
            'southeast': { x: 1, y: 1 },
            'southwest': { x: 0, y: 1 }
        };

        return anchorMap[anchor.toLowerCase()] || { x: 0.5, y: 0.5 };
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
        let xml = this.drawioModule.writeDrawIOFile(file);

        // If custom shapes are used, embed their JavaScript
        if (this.customShapes && this.customShapes.size > 0) {
            xml = this._embedCustomShapes(xml);
        }

        fs.writeFileSync(outputPath, xml, 'utf8');
    }

    /**
     * Embed custom shape JavaScript definitions into the XML
     * @private
     * @param {string} xml - Original XML content
     * @returns {string} - XML with embedded JavaScript
     */
    _embedCustomShapes(xml) {
        // Collect all JavaScript from custom shapes
        const jsBlocks = [];

        for (const [shapeName, shapeData] of this.customShapes) {
            jsBlocks.push(`// Custom shape: ${shapeName}`);
            jsBlocks.push(shapeData.js);
            jsBlocks.push(''); // Blank line separator
        }

        const combinedJS = jsBlocks.join('\n');

        // Wrap JavaScript in CDATA section for XML
        const scriptBlock = `<script type="text/javascript"><![CDATA[
${combinedJS}
]]></script>`;

        // Insert the script block before the closing </mxfile> tag
        // The @open-pencil/drawio library writes <mxfile ...>...</mxfile>
        const insertionPoint = xml.lastIndexOf('</mxfile>');
        if (insertionPoint !== -1) {
            xml = xml.slice(0, insertionPoint) + scriptBlock + '\n' + xml.slice(insertionPoint);
        } else {
            console.warn('Could not find </mxfile> tag to embed custom shapes');
        }

        return xml;
    }
}

module.exports = DrawioBuilder;
