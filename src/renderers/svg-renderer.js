const VectorRenderer = require('./vector-renderer');
const { BoundingBox } = require('../geometry/bounding-box');
const fs = require('fs');

/**
 * SVG Renderer - generates SVG diagrams from nodes and edges
 */
class SvgRenderer extends VectorRenderer {
    constructor(options = {}) {
        super(options);  // VectorRenderer sets up layout, style handler, logging

        this.useColor = options.useColor !== false;
        this.outputPath = null;
        this.renderOptions = {};
    }

    /**
     * @returns {string} Format name for style merging
     */
    getFormatName() {
        return 'svg';
    }

    /**
     * Render nodes and edges to SVG
     */
    render(nodes, edges, outputPath, options = {}) {
        this.renderOptions = options || {};

        // Set Y-axis direction for SVG BEFORE layout calculation
        // SVG uses screen coordinates (down=+), unlike LaTeX which uses math coordinates (up=+)
        this.layoutEngine.yAxisDirection = -1;

        // Call parent render() which will:
        // 1. Call layoutEngine.calculateLayout(nodes, edges)
        // 2. Call this.generateOutput()
        super.render(nodes, edges, outputPath);

        return this.outputPath;
    }

    /**
     * Generate SVG output
     * Called by RendererBase after layout is calculated
     */
    generateOutput() {
        // Generate SVG content (keep nodes as Map for edge drawing)
        const svgContent = this.generateSvg(this.nodes, this.edges, this.renderOptions);

        // Save SVG to file
        const svgFilePath = `${this.outputPath}.svg`;
        fs.writeFileSync(svgFilePath, svgContent, 'utf8');
        this.log(`SVG saved to ${svgFilePath}`);
    }

    /**
     * Generate complete SVG document
     */
    generateSvg(nodes, edges, options = {}) {
        const grid = options.grid || null;

        // Convert nodes to array if it's a Map
        const nodesArray = nodes instanceof Map ? Array.from(nodes.values()) : nodes;

        // Get scale config early (needed for edge bounds calculation)
        const scale = this.layoutEngine.scaleConfig || { position: { x: 1, y: 1 } };
        const gridPaddingH = parseFloat(scale?.grid?.padding?.horizontal) || 0;
        const gridPaddingV = parseFloat(scale?.grid?.padding?.vertical) || 0;

        // Calculate bounding box manually for SVG (accounting for screen Y-axis)
        // Can't use BoundingBox.fromNodes() because it assumes mathematical Y-axis (LaTeX)
        let left = Infinity;
        let bottom = Infinity;  // smallest Y (topmost visually)
        let right = -Infinity;
        let top = -Infinity;    // largest Y (bottommost visually)

        for (const node of nodesArray) {
            const width = node.dimensions.widthScaled;
            const height = node.dimensions.heightScaled;
            const anchorVector = node.anchorVector || { x: 0, y: 0 };
            const paddingSides = node.dimensions.paddingSides || { left: 0, top: 0, right: 0, bottom: 0 };

            // Calculate node bounds using SVG coordinate system (flipped Y)
            // With asymmetric padding, must account for padding distribution
            const basePaddingW = paddingSides.left + paddingSides.right;
            const basePaddingH = paddingSides.top + paddingSides.bottom;
            const baseWidth = width - basePaddingW;
            const baseHeight = height - basePaddingH;

            let anchorOffsetX, anchorOffsetY;

            if (anchorVector.x === -1) {
                anchorOffsetX = 0;
            } else if (anchorVector.x === 1) {
                anchorOffsetX = width;
            } else {
                anchorOffsetX = paddingSides.left + baseWidth / 2;
            }

            if (anchorVector.y === 1) {
                anchorOffsetY = 0;
            } else if (anchorVector.y === -1) {
                anchorOffsetY = height;
            } else {
                anchorOffsetY = paddingSides.top + baseHeight / 2;
            }

            const nodeLeft = node.position.xScaled - anchorOffsetX;
            const nodeTop = node.position.yScaled - anchorOffsetY;
            const nodeRight = nodeLeft + width;
            const nodeBottom = nodeTop + height;

            left = Math.min(left, nodeLeft);
            right = Math.max(right, nodeRight);
            bottom = Math.min(bottom, nodeTop);  // top edge is minimum Y
            top = Math.max(top, nodeBottom);     // bottom edge is maximum Y

            // Account for external labels
            if (node.label_above) {
                // Get actual font size and gap from style system
                const nodeProperties = node._dynamicProperties || [];
                const styleBranch = this._resolveStyleBranch(node);
                const labelAboveStyle = this.styleHandler.getStyleBranchAndModify(styleBranch, 'node.label_above', nodeProperties);
                const labelAboveSvg = this._mergeVectorStyle(labelAboveStyle);
                const fontSize = labelAboveSvg['font-size'] || 14;
                const lineHeight = labelAboveSvg['line-height'] || 1.2;
                const yOffset = labelAboveSvg['y_offset'] !== undefined ? labelAboveSvg['y_offset'] : 9;
                // y_offset is gap from node top to text bottom
                // With dominant-baseline: middle, center = nodeTop - yOffset - fontSize/2
                // Text top = center - fontSize/2
                const centerY = Number(nodeTop) - Number(yOffset) - (Number(fontSize) / 2);
                const textTop = centerY - (Number(fontSize) / 2);
                bottom = Math.min(bottom, textTop);
            }
            if (node.label_below) {
                // Get actual font size and gap from style system
                const nodeProperties = node._dynamicProperties || [];
                const styleBranch = this._resolveStyleBranch(node);
                const labelBelowStyle = this.styleHandler.getStyleBranchAndModify(styleBranch, 'node.label_below', nodeProperties);
                const labelBelowSvg = this._mergeVectorStyle(labelBelowStyle);
                const fontSize = labelBelowSvg['font-size'] || 14;
                const lineHeight = labelBelowSvg['line-height'] || 1.2;
                const yOffset = labelBelowSvg['y_offset'] !== undefined ? labelBelowSvg['y_offset'] : 7;
                // y_offset is gap from node bottom to text top
                // With dominant-baseline: middle, center = nodeBottom + yOffset + fontSize/2
                // Text bottom = center + fontSize/2 (for single line)
                const centerY = Number(nodeBottom) + Number(yOffset) + (Number(fontSize) / 2);
                const textBottom = centerY + (Number(fontSize) * lineHeight);
                top = Math.max(top, textBottom);
            }

            // Account for custom shapes (embedded SVG icons) which may have content outside their bounds
            if (node.shape === 'custom' && node.svg_shape) {
                // Add extra margin for icon overhangs (icons may have paths that extend beyond viewBox)
                const iconMargin = Math.max(width, height) * 0.2; // 20% of icon size
                left = Math.min(left, nodeLeft - iconMargin);
                right = Math.max(right, nodeRight + iconMargin);
                bottom = Math.min(bottom, nodeTop - iconMargin);
                top = Math.max(top, nodeBottom + iconMargin);
            }
        }

        // Include edges in bounding box
        for (const edge of edges) {
            if (edge.start && edge.end) {
                // Edge start/end are now in scaled pixel coordinates
                const x1 = edge.start.x;
                const y1 = edge.start.y;
                const x2 = edge.end.x;
                const y2 = edge.end.y;

                left = Math.min(left, x1, x2);
                right = Math.max(right, x1, x2);
                bottom = Math.min(bottom, y1, y2);
                top = Math.max(top, y1, y2);
            }
        }

        const bbox = new BoundingBox(left, bottom, right, top);

        // Get page properties
        const page = this.styleHandler.getPage();

        // Get margins from page config (default 1 unit)
        const marginW = parseFloat(page.margin?.w) || 1;
        const marginH = parseFloat(page.margin?.h) || 1;

        // Scale margins to pixels
        const marginXPx = marginW * parseFloat(scale.position.x);
        const marginYPx = marginH * parseFloat(scale.position.y);

        // Add margin to bounding box
        // viewBox x,y = minimum coordinate - margin (provides padding around all content)
        let viewBoxX = bbox.left - marginXPx;
        let viewBoxY = bbox.bottom - marginYPx;
        const width = bbox.right - bbox.left + (2 * marginXPx);
        const height = bbox.top - bbox.bottom + (2 * marginYPx);

        // Check if we should normalize to positive space (default: false)
        // Only normalize when explicitly requested to avoid unwanted whitespace
        const normalizeViewBox = page.normalize_viewbox === true;
        let offsetX = 0;
        let offsetY = 0;

        if (normalizeViewBox && (viewBoxX < 0 || viewBoxY < 0)) {
            // Calculate offsets to shift everything to positive space
            offsetX = viewBoxX < 0 ? -viewBoxX : 0;
            offsetY = viewBoxY < 0 ? -viewBoxY : 0;
            viewBoxX = 0;
            viewBoxY = 0;
        }

        // Calculate font size based on scale
        const baseFontSize = Math.max(8, scale.position.x * 0.4);
        const svgDefs = page.svg_definitions || page['svg-definitions'] || '';
        const customStyles = page.svg_styles || page['svg-styles'] || page.css_styles || page['css-styles'] || '';
        const backgroundColor = options.backgroundColor || page.background;

        // SVG header
        let svg = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<svg xmlns="http://www.w3.org/2000/svg"
     xmlns:xlink="http://www.w3.org/1999/xlink"
     width="${width}"
     height="${height}"
     viewBox="${viewBoxX} ${viewBoxY} ${width} ${height}">
  <defs>
    <style type="text/css">
      text { font-family: sans-serif; font-size: ${baseFontSize}px; }
      .node-text { text-anchor: middle; dominant-baseline: middle; }
${customStyles}
    </style>
${svgDefs}
  </defs>
  <g id="diagram">
`;

        // Add background if specified
        if (backgroundColor) {
            const bgX = normalizeViewBox ? offsetX + (bbox.left - marginXPx) : viewBoxX;
            const bgY = normalizeViewBox ? offsetY + (bbox.bottom - marginYPx) : viewBoxY;
            svg += `    <!-- Background -->
    <rect x="${bgX}" y="${bgY}" width="${width}" height="${height}" fill="${backgroundColor}" />
`;
        }

        // Add transform group if normalizing to positive space
        if (normalizeViewBox && (offsetX !== 0 || offsetY !== 0)) {
            svg += `    <g transform="translate(${offsetX}, ${offsetY})">
`;
        }


        // Draw nodes first (so edges appear on top)
        nodesArray.forEach(node => {
            svg += this.drawNode(node);
        });

        // Draw edges (so they appear in front of nodes)
        edges.forEach(edge => {
            svg += this.drawEdge(edge, nodes);
        });

        // Add custom SVG overlays (e.g., group titles)
        const svgOverlays = page.svg_overlays || page['svg-overlays'] || '';
        if (svgOverlays) {
            svg += svgOverlays;
        }

        // Close transform group if it was opened
        if (normalizeViewBox && (offsetX !== 0 || offsetY !== 0)) {
            svg += `    </g>
`;
        }

        // SVG footer
        svg += `  </g>
</svg>`;

        return svg;
    }

    /**
     * Draw a single node as SVG
     */
    drawNode(node) {
        const x = node.position.xScaled;
        const y = node.position.yScaled;
        const width = node.dimensions.widthScaled;
        const height = node.dimensions.heightScaled;

        // Calculate top-left corner (node position is at anchor point)
        // Note: anchorVector uses math Y-axis (north=+1), but SVG uses screen Y (down=+1)
        // So we need to flip the Y component: use -anchorVector.y for SVG
        // With asymmetric padding, must account for padding distribution
        const anchorVector = node.anchorVector || { x: 0, y: 0 };
        const paddingSides = node.dimensions.paddingSides || { left: 0, top: 0, right: 0, bottom: 0 };

        // Get base dimensions without padding for anchor offset calculation
        const basePaddingW = paddingSides.left + paddingSides.right;
        const basePaddingH = paddingSides.top + paddingSides.bottom;
        const baseWidth = width - basePaddingW;
        const baseHeight = height - basePaddingH;

        // Calculate offset from anchor to top-left based on anchor position and asymmetric padding
        let anchorOffsetX, anchorOffsetY;

        if (anchorVector.x === -1) {
            // West: anchor at left edge
            anchorOffsetX = 0;
        } else if (anchorVector.x === 1) {
            // East: anchor at right edge
            anchorOffsetX = width;
        } else {
            // Center: anchor at horizontal center of base content + left padding
            anchorOffsetX = paddingSides.left + baseWidth / 2;
        }

        if (anchorVector.y === 1) {
            // North: anchor at top edge (flip Y: math +1 = screen top)
            anchorOffsetY = 0;
        } else if (anchorVector.y === -1) {
            // South: anchor at bottom edge (flip Y: math -1 = screen bottom)
            anchorOffsetY = height;
        } else {
            // Middle: anchor at vertical center of base content + top padding
            anchorOffsetY = paddingSides.top + baseHeight / 2;
        }

        const left = x - anchorOffsetX;
        const top = y - anchorOffsetY;

        // Initialize SVG attributes object - this will hold all the styling
        const node_svg = {};
        const nodeProperties = node._dynamicProperties || [];

        // 1. Start with base style from style handler (if it exists)
        let style = this.styleHandler.getStyleBranchAndModify(node.style, 'node.object', nodeProperties);

        if (style && style.svg) {
            // Copy base style attributes
            Object.assign(node_svg, style.svg);
        }

        // 2. Apply node-specific attributes from CSV (these override style)
        // Generic: copy any SVG properties from node
        const SVG_PROPERTIES = ['shape', 'rx', 'ry', 'fill', 'stroke', 'stroke-width'];
        SVG_PROPERTIES.forEach(prop => {
            if (node[prop] !== undefined) {
                node_svg[prop] = node[prop];
            }
        });

        // 3. Extract final values with defaults
        const useCssClass = node.css_class || node['class'];
        const shape = node_svg.shape || 'rectangle';
        const fill = useCssClass ? 'none' : (node_svg.fill || '#ffffff');
        const stroke = useCssClass ? 'none' : (node_svg.stroke || '#000000');
        const strokeWidth = useCssClass ? 0 : (node_svg['stroke-width'] || 1);
        const cornerRx = node_svg.rx || 0;
        const cornerRy = node_svg.ry || 0;

        let shapeSvg = '';

        switch (shape) {
            case 'circle':
            case 'ellipse':
                const cx = x;
                const cy = y;
                const rx = width / 2;
                const ry = height / 2;
                shapeSvg = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"
                    fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" />`;
                break;

            case 'diamond':
                // Diamond as a rotated square
                const points = [
                    `${x},${y - height / 2}`,           // top
                    `${x + width / 2},${y}`,            // right
                    `${x},${y + height / 2}`,           // bottom
                    `${x - width / 2},${y}`             // left
                ].join(' ');
                shapeSvg = `<polygon points="${points}"
                    fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" />`;
                break;

            case 'custom':
                // Custom shape with embedded SVG
                if (node.svg_shape) {
                    // Extract href from svg_shape (e.g., <image href="./icons/icon.svg" ... />)
                    const hrefMatch = node.svg_shape.match(/href=["']([^"']+)["']/);
                    if (hrefMatch) {
                        const href = hrefMatch[1];

                        // Read and embed the SVG file content
                        try {
                            // Resolve path relative to current working directory
                            const path = require('path');
                            const svgPath = path.resolve(process.cwd(), href);
                            const svgContent = fs.readFileSync(svgPath, 'utf8');

                            // Extract content between <svg> tags and attributes
                            const svgMatch = svgContent.match(/<svg[^>]*>(.*?)<\/svg>/s);
                            const viewBoxMatch = svgContent.match(/viewBox=["']([^"']+)["']/);

                            if (svgMatch) {
                                const innerSvg = svgMatch[1];
                                const viewBox = viewBoxMatch ? viewBoxMatch[1] : '0 0 24 24';

                                // Parse viewBox to calculate transform
                                const [vbX, vbY, vbWidth, vbHeight] = viewBox.split(/\s+/).map(Number);

                                // Calculate scale to fit icon into target dimensions
                                const scaleX = width / vbWidth;
                                const scaleY = height / vbHeight;
                                const scale = Math.min(scaleX, scaleY);

                                // Calculate translation accounting for viewBox offset
                                const translateX = left - (vbX * scale);
                                const translateY = top - (vbY * scale);

                                // Use <g> with transform instead of nested <svg> (works in <img> tags)
                                shapeSvg = `<g transform="translate(${translateX},${translateY}) scale(${scale})">${innerSvg}</g>`;
                            } else {
                                // Fallback to rectangle if SVG parse fails
                                console.warn(`Failed to parse SVG content from ${href}`);
                                shapeSvg = `<rect x="${left}" y="${top}" width="${width}" height="${height}"
                                    fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" rx="${cornerRx}" ry="${cornerRy}" />`;
                            }
                        } catch (err) {
                            console.warn(`Failed to read SVG file ${href}: ${err.message}`);
                            // Fallback to rectangle
                            shapeSvg = `<rect x="${left}" y="${top}" width="${width}" height="${height}"
                                fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" rx="${cornerRx}" ry="${cornerRy}" />`;
                        }
                    } else {
                        // No href found, use svg_shape as-is but position it
                        shapeSvg = `<g transform="translate(${left},${top})">${node.svg_shape}</g>`;
                    }
                } else {
                    // No svg_shape defined, fall back to rectangle
                    shapeSvg = `<rect x="${left}" y="${top}" width="${width}" height="${height}"
                        fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" rx="${cornerRx}" ry="${cornerRy}" />`;
                }
                break;

            case 'rectangle':
            default:
                shapeSvg = `<rect x="${left}" y="${top}" width="${width}" height="${height}"
                    fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" rx="${cornerRx}" ry="${cornerRy}" />`;
                break;
        }

        // Calculate center of shape (for labels, always use center regardless of anchor)
        const centerX = left + width / 2;
        const centerY = top + height / 2;

        // Extract all label styles using base class method
        const labelStyles = this._extractNodeLabelStyles(node);

        // Calculate label positions using base class method
        const labelPositions = this._calculateLabelPositions(node, top, height, labelStyles);

        // Build label SVGs
        let labelsSvg = '';

        // Main label (unless hidden)
        if (node.hide_label !== true) {
            const label = node.label || node.name || '';
            const labelSvg = labelStyles.label;

            // Priority: node CSV -> style system -> default
            const textColor = node.textcolor || node.text_color || labelSvg.fill || '#000000';
            const fontSize = this._getStyleProperty(node, labelSvg, 'font-size', 'font_size', null);
            const fontWeight = this._getStyleProperty(node, labelSvg, 'font-weight', 'font_weight', null);
            const fontFamily = this._getStyleProperty(node, labelSvg, 'font-family', 'font_family', null);
            const lineHeight = labelSvg['line-height'];

            let styleAttr = `class="node-text node-label" fill="${textColor}"`;
            if (fontSize) styleAttr += ` font-size="${fontSize}"`;
            if (fontWeight) styleAttr += ` font-weight="${fontWeight}"`;
            if (fontFamily) styleAttr += ` font-family="${fontFamily}"`;

            const textContent = this.renderMultiLineText(label, centerX, centerY, fontSize || 14, lineHeight);
            labelsSvg += `<text x="${centerX}" y="${centerY}" ${styleAttr}>${textContent}</text>`;
        }

        // External labels (label_above and label_below)
        if (node.label_above) {
            const labelAboveSvg = labelStyles.labelAbove;

            // Extract styles from JSON (like main label does)
            const textColor = node.textcolor || node.text_color || labelAboveSvg.fill || '#000000';
            const fontSize = this._getStyleProperty(node, labelAboveSvg, 'font-size', 'font_size', null);
            const fontWeight = this._getStyleProperty(node, labelAboveSvg, 'font-weight', 'font_weight', null);
            const fontFamily = this._getStyleProperty(node, labelAboveSvg, 'font-family', 'font_family', null);
            const textAnchor = labelAboveSvg['text-anchor'] || 'middle';
            const lineHeight = labelAboveSvg['line-height'];

            let styleAttr = `class="node-text label-above" text-anchor="${textAnchor}" fill="${textColor}"`;
            if (fontSize) styleAttr += ` font-size="${fontSize}"`;
            if (fontWeight) styleAttr += ` font-weight="${fontWeight}"`;
            if (fontFamily) styleAttr += ` font-family="${fontFamily}"`;

            // Position above node using base class calculation
            // With dominant-baseline: middle, y is the vertical center of text
            // So: center = baseY - fontSize/2
            const effectiveFontSize = labelPositions.labelAbove.fontSize;
            const labelY = labelPositions.labelAbove.baseY - (effectiveFontSize / 2);
            const textContent = this.renderMultiLineText(node.label_above, centerX, labelY, effectiveFontSize, lineHeight);
            labelsSvg += `\n      <text x="${centerX}" y="${labelY}" ${styleAttr}>${textContent}</text>`;
        }

        if (node.label_below) {
            const labelBelowSvg = labelStyles.labelBelow;

            // Extract styles from JSON (like main label does)
            const textColor = node.textcolor || node.text_color || labelBelowSvg.fill || '#000000';
            const fontSize = this._getStyleProperty(node, labelBelowSvg, 'font-size', 'font_size', null);
            const fontWeight = this._getStyleProperty(node, labelBelowSvg, 'font-weight', 'font_weight', null);
            const fontFamily = this._getStyleProperty(node, labelBelowSvg, 'font-family', 'font_family', null);
            const textAnchor = labelBelowSvg['text-anchor'] || 'middle';
            const lineHeight = labelBelowSvg['line-height'];

            let styleAttr = `class="node-text label-below" text-anchor="${textAnchor}" fill="${textColor}"`;
            if (fontSize) styleAttr += ` font-size="${fontSize}"`;
            if (fontWeight) styleAttr += ` font-weight="${fontWeight}"`;
            if (fontFamily) styleAttr += ` font-family="${fontFamily}"`;

            // Position below node using base class calculation
            // With dominant-baseline: middle, y is the vertical center of text
            // So: center = baseY + fontSize/2
            const effectiveFontSize = labelPositions.labelBelow.fontSize;
            const labelY = labelPositions.labelBelow.baseY + (effectiveFontSize / 2);
            const textContent = this.renderMultiLineText(node.label_below, centerX, labelY, effectiveFontSize, lineHeight);
            labelsSvg += `\n      <text x="${centerX}" y="${labelY}" ${styleAttr}>${textContent}</text>`;
        }

        const cssClass = useCssClass ? ` class="${useCssClass}"` : '';
        return `    <!-- Node: ${node.name} -->
    <g id="node-${node.name}"${cssClass}>
      ${shapeSvg}
      ${labelsSvg}
    </g>
`;
    }

    /**
     * Draw a single edge as SVG
     */
    drawEdge(edge, nodes) {
        const fromNode = nodes.get(edge.from);
        const toNode = nodes.get(edge.to);

        if (!fromNode || !toNode || !edge.start || !edge.end) {
            return '';
        }

        // Get scale for proper coordinate scaling
        const scale = this.layoutEngine.scaleConfig || { position: { x: 1, y: 1 } };
        const gridPaddingH = parseFloat(scale?.grid?.padding?.horizontal) || 0;
        const gridPaddingV = parseFloat(scale?.grid?.padding?.vertical) || 0;

        // Edge start/end are now in scaled pixel coordinates (from getConnectionPoint)
        // No additional scaling needed
        const x1 = edge.start.x;
        const y1 = edge.start.y;
        const x2 = edge.end.x;
        const y2 = edge.end.y;

        // Initialize SVG attributes object - this will hold all the styling
        const edge_svg = {};
        const edgeProperties = edge._dynamicProperties || [];

        // 1. Start with base style from style handler (if it exists)
        let style = this.styleHandler.getStyleBranchAndModify(edge.style, 'edge.object', edgeProperties);

        if (style && style.svg) {
            // Copy base style attributes
            Object.assign(edge_svg, style.svg);
        }

        // 2. Apply edge-specific attributes from CSV (these override style)
        if (edge.color) {
            edge_svg.stroke = edge.color;
        }
        if (edge.stroke_width !== undefined || edge['stroke-width'] !== undefined) {
            edge_svg['stroke-width'] = edge.stroke_width || edge['stroke-width'];
        }

        // 3. Extract final values with defaults
        const stroke = edge_svg.stroke || '#000000';
        const strokeWidth = edge_svg['stroke-width'] || 1;

        // Add arrowhead by default (can be disabled with arrow: false)
        const hasArrow = edge.arrow !== false;
        const markerEnd = hasArrow ? ' marker-end="url(#arrowhead)"' : '';

        let pathSvg;

        // Check if edge has waypoints for bezier curves
        if (edge.waypoints && edge.waypoints.length > 0) {
            // Build SVG path with bezier curves
            let pathData = `M ${x1},${y1}`;
            let reachedEnd = false;

            let i = 0;
            while (i < edge.waypoints.length) {
                const wp = edge.waypoints[i];
                // Waypoints are now in scaled pixel coordinates (from calculateWaypoints)
                // No additional scaling needed
                const wpX = wp.x;
                const wpY = wp.y;

                if (wp.isControl) {
                    // This is a control point - look for next point
                    if (i + 1 < edge.waypoints.length) {
                        const nextWp = edge.waypoints[i + 1];
                        const nextX = nextWp.x;
                        const nextY = nextWp.y;

                        if (nextWp.isControl) {
                            // Two control points: cubic bezier
                            if (i + 2 < edge.waypoints.length) {
                                // More waypoints after these control points
                                const destWp = edge.waypoints[i + 2];
                                const destX = destWp.x;
                                const destY = destWp.y;
                                pathData += ` C ${wpX},${wpY} ${nextX},${nextY} ${destX},${destY}`;
                                i += 3;
                            } else {
                                // No more waypoints - curve to end
                                pathData += ` C ${wpX},${wpY} ${nextX},${nextY} ${x2},${y2}`;
                                i += 2;
                                reachedEnd = true;
                            }
                        } else {
                            // One control point: quadratic bezier to next waypoint
                            pathData += ` Q ${wpX},${wpY} ${nextX},${nextY}`;
                            i += 2;
                        }
                    } else {
                        // Single control point to end
                        pathData += ` Q ${wpX},${wpY} ${x2},${y2}`;
                        i++;
                        reachedEnd = true;
                    }
                } else {
                    // Regular waypoint: straight line
                    pathData += ` L ${wpX},${wpY}`;
                    i++;
                }
            }

            // If we haven't reached the end yet, draw line to end
            if (!reachedEnd) {
                pathData += ` L ${x2},${y2}`;
            }

            pathSvg = `<path d="${pathData}" class="edge-path"
                stroke="${stroke}" stroke-width="${strokeWidth}" fill="none"${markerEnd} />`;
        } else {
            // Straight line (no waypoints)
            pathSvg = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="edge-path"
                stroke="${stroke}" stroke-width="${strokeWidth}"${markerEnd} />`;
        }

        // Add label if present
        let labelSvg = '';
        if (edge.label) {
            const labelX = (x1 + x2) / 2;
            const labelY = (y1 + y2) / 2;
            labelSvg = `<text x="${labelX}" y="${labelY}" class="edge-label" fill="${stroke}">${this.escapeXml(edge.label)}</text>`;
        }

        return `    <!-- Edge: ${edge.from} -> ${edge.to} -->
    <g id="edge-${edge.from}-${edge.to}">
      ${pathSvg}
      ${labelSvg}
    </g>
`;
    }


    /**
     * Escape XML special characters
     */
    /**
     * Render text with potential newlines as tspan elements
     * @param {string} text - Text that may contain newlines
     * @param {number} x - X coordinate
     * @param {number} baselineY - Y coordinate for first line baseline
     * @param {number} fontSize - Font size for line height calculation
     * @param {number} lineHeightMultiplier - Line height multiplier (default 1.2)
     * @returns {string} SVG text element with tspan children if multi-line
     */
    renderMultiLineText(text, x, baselineY, fontSize = 14, lineHeightMultiplier = 1.2) {
        if (!text) return '';

        const lines = String(text).split('\n');

        // Single line - return simple content
        if (lines.length === 1) {
            return this.escapeXml(text);
        }

        // Multi-line - use tspan elements
        const lineHeight = fontSize * lineHeightMultiplier;

        return lines.map((line, index) => {
            if (index === 0) {
                // First line stays at baseline
                return `<tspan x="${x}" dy="0">${this.escapeXml(line)}</tspan>`;
            } else {
                // Subsequent lines offset by line height
                return `<tspan x="${x}" dy="${lineHeight}">${this.escapeXml(line)}</tspan>`;
            }
        }).join('');
    }

    escapeXml(text) {
        if (!text) return '';
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }
}

module.exports = SvgRenderer;
