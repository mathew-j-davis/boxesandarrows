const LayoutEngine = require('./layout-engine');
const { Position } = require('../geometry/position');
const Dimensions = require('../geometry/dimensions');
const { Direction } = require('../geometry/direction');
const { parsePadding } = require('../geometry/padding');

/**
 * Vector layout engine for continuous coordinate systems
 * Used by LaTeX, SVG, PDF renderers
 *
 * Characteristics:
 * - Floating point coordinates
 * - Text scales to fit boxes
 * - Respects input dimensions
 */
class VectorLayoutEngine extends LayoutEngine {
    constructor(styleHandler, options = {}) {
        super(styleHandler, options);
        this.scaleConfig = null;
    }

    /**
     * Calculate vector layout for all nodes and edges
     */
    calculateLayout(nodes, edges) {
        this.scaleConfig = this.styleHandler.getPageScale();

        // Add Y-axis direction if set by renderer
        if (this.yAxisDirection !== undefined) {
            this.scaleConfig.yAxisDirection = this.yAxisDirection;
        }

        // Phase 1: Calculate node positions/dimensions/anchors
        this.calculateNodeLayout(nodes);

        // Phase 2: Calculate edge connection points
        this.calculateEdgeLayout(edges, nodes);

        return { nodes, edges };
    }

    /**
     * Extract node name from a reference (handles "nodeName" and "nodeName.anchor")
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
     * Calculate layout for all nodes in dependency order
     */
    calculateNodeLayout(nodes) {
        // Sort nodes by dependencies
        const sortedNodeNames = this.topologicalSort(nodes);

        for (const nodeName of sortedNodeNames) {
            const node = nodes.get(nodeName);
            if (!node) continue;

            // Only use explicit x/y values, don't default to 0 if using relative positioning
            // If x_of or y_of is specified, we should let those calculate the position
            let x = node.x;
            let y = node.y;

            // Only default to 0 if no relative positioning is being used
            if (x === undefined && !node.x_of && !node.position_of && !node.at) {
                x = 0;
            }
            if (y === undefined && !node.y_of && !node.position_of && !node.at) {
                y = 0;
            }

            // Calculate vector position (floating point)
            node.position = Position.calculatePositionAndScale(
                nodes,
                x, y,
                node.at,
                node.position_of,
                node.x_of, node.y_of,
                undefined, undefined,
                node.x_offset, node.y_offset,
                this.scaleConfig
            );

            // Calculate anchor as vector (-1 to 1 range) BEFORE dimensions
            // so dimension calculation knows how to interpret position
            node.anchorVector = this.calculateAnchorVector(node);

            // Parse padding with per-side support
            const paddingSides = parsePadding(node, 'padding');

            // Calculate vector dimensions (respects input, text will scale)
            // Padding expands dimensions based on individual sides
            // Pass x,y and anchor for grid gap calculation based on actual span
            node.dimensions = Dimensions.calculateDimensionsAndScale(
                nodes,
                node.width, node.height,
                node.w_of, node.h_of,
                node.w_from, node.h_from,
                node.w_to, node.h_to,
                node.w_offset, node.h_offset,
                this.scaleConfig,
                paddingSides,  // Pass per-side padding object
                x, y,  // Add position for grid gap calculation
                node.anchorVector  // Add anchor to interpret position correctly
            );

            // Adjust position for padding based on anchor and individual sides
            // When anchor is not center, padding should offset the position
            // so the content stays at the specified position and padding expands outward
            const hasPadding = paddingSides.left !== 0 || paddingSides.top !== 0 ||
                               paddingSides.right !== 0 || paddingSides.bottom !== 0;

            if (hasPadding && node.anchorVector) {
                const scaleX = parseFloat(this.scaleConfig.position.x);
                const scaleY = parseFloat(this.scaleConfig.position.y);

                // Determine which padding side to use based on anchor
                // For X: west (-1) uses left, east (+1) uses right, center (0) uses average
                let paddingX;
                if (node.anchorVector.x < 0) {
                    paddingX = paddingSides.left;  // West anchor
                } else if (node.anchorVector.x > 0) {
                    paddingX = paddingSides.right;  // East anchor
                } else {
                    paddingX = (paddingSides.left + paddingSides.right) / 2;  // Center anchor
                }

                // For Y: north (+1) uses top, south (-1) uses bottom, center (0) uses average
                let paddingY;
                if (node.anchorVector.y > 0) {
                    paddingY = paddingSides.top;  // North anchor (math coords)
                } else if (node.anchorVector.y < 0) {
                    paddingY = paddingSides.bottom;  // South anchor (math coords)
                } else {
                    paddingY = (paddingSides.top + paddingSides.bottom) / 2;  // Center anchor
                }

                // Scale and apply position adjustment
                const paddingScaledX = paddingX * scaleX;
                const paddingScaledY = paddingY * scaleY;

                // X adjustment: west (-1) → shift left (-padding), east (+1) → shift right (+padding)
                node.position.xScaled += node.anchorVector.x * paddingScaledX;

                // Y adjustment: north (+1) → shift up (-padding in screen), south (-1) → shift down (+padding in screen)
                // Since anchorVector.y is in math coordinates and position is in screen coordinates, flip the sign
                node.position.yScaled -= node.anchorVector.y * paddingScaledY;
            }

            // Mark coordinate system type for debugging
            node._coordinateSystem = 'vector';
        }
    }

    /**
     * Calculate anchor as vector
     */
    calculateAnchorVector(node) {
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
     * Calculate edge connection points
     */
    calculateEdgeLayout(edges, nodes) {
        for (const edge of edges) {
            const fromNode = nodes.get(edge.from);
            const toNode = nodes.get(edge.to);

            if (!fromNode || !toNode) {
                console.warn(`Edge references missing node: ${edge.from} -> ${edge.to}`);
                continue;
            }

            // Auto-detect anchors if not specified
            const anchors = this.autoDetectAnchors(fromNode, toNode, edge);

            // Calculate precise connection points
            // Using edge.start and edge.end to match existing LatexRenderer expectations
            edge.start = this.getConnectionPoint(
                fromNode,
                anchors.start,
                this.scaleConfig
            );

            edge.end = this.getConnectionPoint(
                toNode,
                anchors.end,
                this.scaleConfig
            );

            // Also set startPoint/endPoint for new code that expects these names
            edge.startPoint = edge.start;
            edge.endPoint = edge.end;

            // Calculate waypoints if defined
            if (edge.waypoints && Array.isArray(edge.waypoints)) {
                edge.waypoints = this.calculateWaypoints(edge, nodes);
            }

            edge._coordinateSystem = 'vector';
        }
    }

    /**
     * Calculate waypoint positions for an edge
     */
    calculateWaypoints(edge, nodes) {
        const calculatedWaypoints = [];

        for (const waypoint of edge.waypoints) {
            let x, y;

            // Check if waypoint uses position_of (relative positioning)
            if (waypoint.position_of) {
                const posRef = waypoint.position_of.toLowerCase();

                // Handle special references to edge start/end
                // Offsets are in grid units, need to be scaled to pixels
                const gridPaddingH = parseFloat(this.scaleConfig?.grid?.padding?.horizontal) || 0;
                const gridPaddingV = parseFloat(this.scaleConfig?.grid?.padding?.vertical) || 0;
                const scaleX = parseFloat(this.scaleConfig.position.x) || 1;
                const scaleY = parseFloat(this.scaleConfig.position.y) || 1;
                const xOffsetScaled = (waypoint.x_offset || 0) * scaleX + Math.floor(waypoint.x_offset || 0) * gridPaddingH * scaleX;
                const yOffsetScaled = (waypoint.y_offset || 0) * scaleY + Math.floor(waypoint.y_offset || 0) * gridPaddingV * scaleY;

                if (posRef === 'start' || posRef === 'from') {
                    // Relative to edge start point (which is in pixels)
                    x = edge.start.x + xOffsetScaled;
                    y = edge.start.y + yOffsetScaled;
                } else if (posRef === 'end' || posRef === 'to') {
                    // Relative to edge end point (which is in pixels)
                    x = edge.end.x + xOffsetScaled;
                    y = edge.end.y + yOffsetScaled;
                } else {
                    // Relative to a node anchor (e.g., "vault.west")
                    const parts = waypoint.position_of.split('.');
                    const nodeName = parts[0];
                    const anchor = parts[1] || 'center';
                    const refNode = nodes.get(nodeName);

                    if (refNode) {
                        const point = this.getConnectionPoint(refNode, anchor, this.scaleConfig);
                        x = point.x + xOffsetScaled;
                        y = point.y + yOffsetScaled;
                    } else {
                        console.warn(`Waypoint references unknown node: ${nodeName}`);
                        continue;
                    }
                }
            } else if (waypoint.x !== undefined && waypoint.y !== undefined) {
                // Absolute coordinates
                x = waypoint.x;
                y = waypoint.y;
            } else {
                console.warn('Waypoint missing position information:', waypoint);
                continue;
            }

            calculatedWaypoints.push({
                x: x,
                y: y,
                isControl: waypoint.isControl || false
            });
        }

        return calculatedWaypoints;
    }

    /**
     * Auto-detect edge anchors based on node positions
     */
    autoDetectAnchors(fromNode, toNode, edge) {
        let startAnchor = edge.start_anchor;
        let endAnchor = edge.end_anchor;

        // Get Y-axis direction for coordinate system conversion
        const yDir = this.scaleConfig?.yAxisDirection || 1;

        // Auto-detect start anchor if not specified
        if (!startAnchor || startAnchor === 'null' || startAnchor === '') {
            if (fromNode.position && toNode.position) {
                let dx = toNode.position.xScaled - fromNode.position.xScaled;
                // Apply yDir to convert screen Y (SVG) to mathematical Y (for Direction.getDirectionName)
                let dy = (toNode.position.yScaled - fromNode.position.yScaled) * yDir;

                // Check for Y overlap - if nodes overlap in Y, use only horizontal direction
                const fromTop = fromNode.position.yScaled - (-fromNode.anchorVector.y + 1) * fromNode.dimensions.heightScaled / 2;
                const fromBottom = fromTop + fromNode.dimensions.heightScaled;
                const toTop = toNode.position.yScaled - (-toNode.anchorVector.y + 1) * toNode.dimensions.heightScaled / 2;
                const toBottom = toTop + toNode.dimensions.heightScaled;

                const yOverlap = !(toBottom < fromTop || toTop > fromBottom);
                if (yOverlap) {
                    dy = 0;  // Force horizontal direction
                }

                // Check for X overlap - if nodes overlap in X, use only vertical direction
                const fromLeft = fromNode.position.xScaled - (fromNode.anchorVector.x + 1) * fromNode.dimensions.widthScaled / 2;
                const fromRight = fromLeft + fromNode.dimensions.widthScaled;
                const toLeft = toNode.position.xScaled - (toNode.anchorVector.x + 1) * toNode.dimensions.widthScaled / 2;
                const toRight = toLeft + toNode.dimensions.widthScaled;

                const xOverlap = !(toRight < fromLeft || toLeft > fromRight);
                if (xOverlap) {
                    dx = 0;  // Force vertical direction
                }

                startAnchor = Direction.getDirectionName(dx, dy);
            } else {
                // No positions yet - default to center
                startAnchor = 'center';
            }
        }

        // Auto-detect end anchor if not specified
        if (!endAnchor || endAnchor === 'null' || endAnchor === '') {
            if (fromNode.position && toNode.position) {
                let dx = fromNode.position.xScaled - toNode.position.xScaled;
                // Apply yDir to convert screen Y (SVG) to mathematical Y (for Direction.getDirectionName)
                let dy = (fromNode.position.yScaled - toNode.position.yScaled) * yDir;

                // Check for Y overlap - if nodes overlap in Y, use only horizontal direction
                const fromTop = fromNode.position.yScaled - (-fromNode.anchorVector.y + 1) * fromNode.dimensions.heightScaled / 2;
                const fromBottom = fromTop + fromNode.dimensions.heightScaled;
                const toTop = toNode.position.yScaled - (-toNode.anchorVector.y + 1) * toNode.dimensions.heightScaled / 2;
                const toBottom = toTop + toNode.dimensions.heightScaled;

                const yOverlap = !(toBottom < fromTop || toTop > fromBottom);
                if (yOverlap) {
                    dy = 0;  // Force horizontal direction
                }

                // Check for X overlap - if nodes overlap in X, use only vertical direction
                const fromLeft = fromNode.position.xScaled - (fromNode.anchorVector.x + 1) * fromNode.dimensions.widthScaled / 2;
                const fromRight = fromLeft + fromNode.dimensions.widthScaled;
                const toLeft = toNode.position.xScaled - (toNode.anchorVector.x + 1) * toNode.dimensions.widthScaled / 2;
                const toRight = toLeft + toNode.dimensions.widthScaled;

                const xOverlap = !(toRight < fromLeft || toLeft > fromRight);
                if (xOverlap) {
                    dx = 0;  // Force vertical direction
                }

                endAnchor = Direction.getDirectionName(dx, dy);
            } else {
                // No positions yet - default to center
                endAnchor = 'center';
            }
        }

        return { start: startAnchor, end: endAnchor };
    }

    /**
     * Get connection point on node perimeter
     */
    getConnectionPoint(node, anchor, scale) {
        const directionVector = Direction.getVector(anchor);
        const anchorVector = node.anchorVector;

        // Apply Y-axis direction for coordinate system (SVG vs LaTeX)
        const yDir = scale.yAxisDirection || 1;

        // Return scaled pixel coordinates (not grid coordinates)
        // This accounts for grid padding and node padding already applied to position
        return {
            x: node.position.xScaled +
               ((directionVector.x - anchorVector.x) * node.dimensions.widthScaled / 2),

            y: node.position.yScaled +
               ((directionVector.y * yDir - anchorVector.y * yDir) * node.dimensions.heightScaled / 2)
        };
    }
}

module.exports = VectorLayoutEngine;
