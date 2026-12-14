const fs = require('fs');
const CsvReader = require('./csv-reader');
const { getNodeConnectionPoint } = require('../../geometry/node-connection-point');
const { parseWaypoints } = require('../../geometry/waypoint-parser');
const { Direction } = require('../../geometry/direction');
const { BoundingBox } = require('../../geometry/bounding-box');
const YamlReader = require('./yaml-reader');

const PATH_TYPES = {
    TO: 'to',
    LINE: '--',
    BAR_END: '-|',
    BAR_START: '|-',
    CURVE: '..'
};

class EdgeReader {

    static scalePoint(point, scale) {
        return {
            x: point.x * scale.position.x,
            y: point.y * scale.position.y
        };
    }

    static scaleWaypoint(waypoint, scale) {
        return {
            x: waypoint.x * scale.position.x,
            y: waypoint.y * scale.position.y,
            isControl: waypoint.isControl
        };
    }

    static shouldAutoSetAnchor(anchor){

        if (anchor == '.' || anchor == 'auto'){
            return true;
        }
        return false;
    }

    /**
     * Set connection directions based on node positions or explicit directions
     * @param {Object} startNode - Starting node
     * @param {Object} endNode - Ending node
     * @param {string|null} startAnchor - Explicit start anchor
     * @param {string|null} endAnchor - Explicit end anchor
     * @returns {Object} - Object with startAnchor and endAnchor
     */
    static setConnectionDirections(startNode, endNode, startAnchor, endAnchor) {
        // Normalize anchor strings if they are basic directions we recognize
        startAnchor = Direction.standardiseBasicDirectionName(startAnchor);
        endAnchor = Direction.standardiseBasicDirectionName(endAnchor);
        
        let autoSetStartDirection = this.shouldAutoSetAnchor(startAnchor);
        let autoSetEndDirection = this.shouldAutoSetAnchor(endAnchor);

        if (!autoSetStartDirection && !autoSetEndDirection){
            return {
                startAnchor: startAnchor,
                endAnchor: endAnchor
            };
        }

        // Create bounding boxes for both nodes using the new BoundingBox.fromNode method
        const startBoxResult = BoundingBox.fromNode(startNode);
        const endBoxResult = BoundingBox.fromNode(endNode);


        // If either node couldn't be converted to a bounding box, fall back to center point logic
        if (!startBoxResult.success || !endBoxResult.success) {
            // Fallback to simple center-to-center direction
            const horizontal = endNode.position.xScaled - startNode.position.xScaled;
            const vertical = endNode.position.yScaled - startNode.position.yScaled;
            
            return {
                startAnchor: autoSetStartDirection ? Direction.getDirectionName(horizontal, vertical) : startAnchor,
                endAnchor: autoSetEndDirection ? Direction.getDirectionName(-horizontal, -vertical) : endAnchor
            };
        }
        
        const startBox = startBoxResult.boundingBox;
        const endBox = endBoxResult.boundingBox;
        
        // Check if bounding boxes don't overlap
        const noOverlap = !startBox.overlaps(endBox);
        
        // Default connection points
        let vertical = 0;
        let horizontal = 0;
        
        // If boxes don't overlap, use the bounding box logic
        if (noOverlap) {
            if (endBox.left > startBox.right) {
                horizontal = 1;
            }
            else if (startBox.left > endBox.right) {
                horizontal = -1;
            }

            if (endBox.bottom > startBox.top) {
                vertical = 1;
            }
            else if (endBox.top < startBox.bottom) {
                vertical = -1;
            }
        }
        else {
            // Boxes overlap, fall back to center point logic
            horizontal = endNode.position.xScaled - startNode.position.xScaled;
            vertical = endNode.position.yScaled - startNode.position.yScaled;
        }

        return {
            startAnchor: autoSetStartDirection ? Direction.getDirectionName(horizontal, vertical) : startAnchor,
            endAnchor: autoSetEndDirection ? Direction.getDirectionName(-horizontal, -vertical) : endAnchor
        };
    }

    /**
     * Read edges from a CSV file
     * @param {string} edgeFile - Path to the CSV file
     * @returns {Promise<Array>} - Array of edge records
     */
    static async readFromCsv(edgeFile) {
        const records = await CsvReader.readFile(edgeFile);
        return records;
    }

    /**
     * Read edges from a YAML file
     * @param {string} yamlFile - Path to the YAML file
     * @returns {Promise<Array>} - Array of edge records
     */
    static async readFromYaml(yamlFile) {
        const records = await YamlReader.readFile(yamlFile, { 
            filter: doc => doc && doc.type === 'edge' 
        });
        return records;
    }
    
    static processEdgeRecord(record, nodes, scale, styleHandler) {
        // Skip empty rows
        const values = Object.values(record).map(val => {
            if (typeof val === 'string') {
                return val.trim();
            }
            return val;
        }).filter(val => val !== '' && val !== null && val !== undefined);

        if (values.length === 0) {
            return null;
        }

        try {
            const fromNode = nodes.get(record.from);
            const toNode = nodes.get(record.to);

            if (!fromNode || !toNode) {
                console.error(`Edge references missing node: from='${record.from}' to='${record.to}'`);
                return null;
            }

            // Auto-detect anchors only if nodes have positions (old flow)
            // Otherwise, store raw values and let layout engine auto-detect
            let startAnchor = record.start_anchor;
            let endAnchor = record.end_anchor;

            if (fromNode.position && toNode.position) {
                // Old flow: nodes positioned, can auto-detect anchors now
                const detected = this.setConnectionDirections(
                    fromNode, toNode, record.start_anchor, record.end_anchor
                );
                startAnchor = detected.startAnchor;
                endAnchor = detected.endAnchor;
            }
            // else: New flow - layout engine will auto-detect anchors

            // Get edge type, defaulting to 's' for simple if not specified
            const edgeType = record.type || 's';
   

            // Handle start adjustments, defaulting to 0 if fields don't exist
            const startAdjust = {
                x: (record.hasOwnProperty('start_adjust_x') ? parseFloat(record.start_adjust_x) : 0),
                y: (record.hasOwnProperty('start_adjust_y') ? parseFloat(record.start_adjust_y) : 0)
            };

            // Handle end adjustments, defaulting to 0 if fields don't exist
            const endAdjust = {
                x: (record.hasOwnProperty('end_adjust_x') ? parseFloat(record.end_adjust_x) : 0),
                y: (record.hasOwnProperty('end_adjust_y') ? parseFloat(record.end_adjust_y) : 0)
            };

            // Determine if we should use adjusted points based on whether there are actual adjustments
            const startAdjusted = Math.abs(startAdjust.x) > 0 || Math.abs(startAdjust.y) > 0;
            const endAdjusted = Math.abs(endAdjust.x) > 0 || Math.abs(endAdjust.y) > 0;

            // Connection points will be calculated by layout engine during rendering
            // Only calculate here if nodes already have positions (old flow compatibility)
            let startPoint = null;
            let endPoint = null;
            let waypoints = [];

            if (fromNode.position && fromNode.dimensions && fromNode.anchorVector &&
                toNode.position && toNode.dimensions && toNode.anchorVector) {
                // Old flow: nodes already positioned, calculate connection points now
                startPoint = getNodeConnectionPoint(
                    fromNode,
                    scale,
                    startAnchor,
                    startAdjust,
                );

                endPoint = getNodeConnectionPoint(
                    toNode,
                    scale,
                    endAnchor,
                    endAdjust
                );

                // Process waypoints for 'c' type edges only
                waypoints = (record.waypoints) ?
                    parseWaypoints(
                        record.waypoints,
                        startPoint,
                        endPoint
                    )
                    .map(wp => this.scaleWaypoint(wp, scale)) :
                    [];

                //Scale the points
                startPoint = this.scalePoint(startPoint, scale);
                endPoint = this.scalePoint(endPoint, scale);
            } else {
                // New flow - layout engine will calculate connection points later
                // Pass through raw waypoint data if provided
                waypoints = record.waypoints || [];

                // If waypoints is a string (JSON from CSV), parse it
                if (typeof waypoints === 'string' && waypoints.trim() !== '') {
                    try {
                        waypoints = JSON.parse(waypoints);
                    } catch (e) {
                        console.warn(`Failed to parse waypoints JSON: ${waypoints}`);
                        waypoints = [];
                    }
                }
            }

            // Create base edge object with required fields
            const edge = {
                from: record.from,      // Store node name, not node object
                to: record.to,          // Store node name, not node object
                style: record.style || 'default',
                label: record.label,
                start_label: record.start_label,
                end_label: record.end_label,
                start_arrow: record.start_arrow,
                end_arrow: record.end_arrow,
                attributes: record.attributes, // Store raw TikZ attributes for reference
                path_type: record.path_type || PATH_TYPES.TO,
                start_anchor: startAnchor,
                end_anchor: endAnchor,
                start: startPoint,
                end: endPoint,
                waypoints: waypoints,
                from_name: record.from.replace(/\W/g, '_'),
                to_name: record.to.replace(/\W/g, '_'),
                label_justify: record.label_justify,

                // Custom shape anchor points (for drawio.shape custom shapes)
                start_anchor_custom: record.start_anchor_custom,  // Name-based (e.g., "N", "E", "S", "W")
                end_anchor_custom: record.end_anchor_custom,
                start_anchor_index: record.start_anchor_index !== undefined ? parseInt(record.start_anchor_index) : undefined,  // Index-based (0, 1, 2...)
                end_anchor_index: record.end_anchor_index !== undefined ? parseInt(record.end_anchor_index) : undefined,

                // Initialize output storage
                rendered_output: ''
            };

            // Get style defaults if available
            const styleDefaults = styleHandler?.getStyleBranchAndModify(record.style, 'edge.object') || {};
            
            // Process TikZ attributes if present
            let tikzAttributes = {};
            if (record.tikz_object_attributes) {
                const processedAttributes = styleHandler.processAttributes(record.tikz_object_attributes);
                tikzAttributes = processedAttributes.tikz || {};
            }
            
            // Process color attributes if present
            if (record.color) {
                tikzAttributes.draw = record.color;
            }
            
            // Merge styles with attributes taking precedence
            edge.mergedStyle = {
                ...styleDefaults,
                tikz: {
                    ...styleDefaults.tikz,
                    ...tikzAttributes
                }
            };

            // Store the raw attributes for reference
            edge.tikz_object_attributes = record.tikz_object_attributes;

            // Add optional label positions if specified
            if (record.label_position) {
                edge.label_position = parseFloat(record.label_position);
            }
            if (record.start_label_position) {
                edge.start_label_position = parseFloat(record.start_label_position);
            }
            if (record.end_label_position) {
                edge.end_label_position = parseFloat(record.end_label_position);
            }

            // Add optional label segments if specified
            if (record.label_segment) {
                edge.label_segment = parseInt(record.label_segment);
            }
            if (record.start_label_segment) {
                edge.start_label_segment = parseInt(record.start_label_segment);
            }
            if (record.end_label_segment) {
                edge.end_label_segment = parseInt(record.end_label_segment);
            }

            return edge;
        } catch (error) {
            console.error(`Error processing row: ${JSON.stringify(record)}`);
            throw error;
        }
    }


}

module.exports = EdgeReader;
