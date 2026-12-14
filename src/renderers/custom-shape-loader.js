const fs = require('fs');
const path = require('path');

/**
 * CustomShapeLoader - Loads and manages custom parameterized shapes
 *
 * Custom shapes are JavaScript files that define draw.io shapes with
 * adjustable parameters (via customProperties array). Users can then
 * modify these parameters in the draw.io Format Panel after export.
 */
class CustomShapeLoader {
    constructor(options = {}) {
        this.options = options;
        this.shapesDir = options.customShapesDir || path.join(process.cwd(), 'custom-shapes');
        this.loadedShapes = new Map(); // shapeName -> { js, metadata }
        this.verbose = options.verbose || false;
        this.log = this.verbose ? console.log.bind(console) : () => {};
    }

    /**
     * Check if a shape name refers to a custom shape
     * @param {string} shapeName - Shape name from CSV (e.g., "custom.rounded-cross")
     * @returns {boolean}
     */
    isCustomShape(shapeName) {
        return shapeName && shapeName.startsWith('custom.');
    }

    /**
     * Extract the base shape name from a custom shape reference
     * @param {string} shapeName - Shape name from CSV (e.g., "custom.rounded-cross")
     * @returns {string|null} - Base name (e.g., "rounded-cross") or null
     */
    getCustomShapeName(shapeName) {
        if (!this.isCustomShape(shapeName)) {
            return null;
        }
        return shapeName.substring(7); // Remove "custom." prefix
    }

    /**
     * Load a custom shape definition from disk
     * @param {string} shapeName - Base shape name (e.g., "rounded-cross")
     * @returns {Object|null} - Shape object with js and metadata, or null if not found
     */
    loadShape(shapeName) {
        // Check cache first
        if (this.loadedShapes.has(shapeName)) {
            this.log(`Using cached custom shape: ${shapeName}`);
            return this.loadedShapes.get(shapeName);
        }

        // Convert shape name to file path
        // custom.rounded-cross -> rounded-cross.js
        const fileName = `${shapeName}.js`;
        const filePath = path.join(this.shapesDir, fileName);

        // Check if file exists
        if (!fs.existsSync(filePath)) {
            console.warn(`Custom shape file not found: ${filePath}`);
            return null;
        }

        this.log(`Loading custom shape: ${shapeName} from ${filePath}`);

        try {
            // Read the JavaScript file
            const jsContent = fs.readFileSync(filePath, 'utf8');

            // Parse metadata from the JavaScript file
            const metadata = this._extractMetadata(jsContent, shapeName);

            const shapeData = {
                name: shapeName,
                js: jsContent,
                metadata: metadata,
                filePath: filePath
            };

            // Cache it
            this.loadedShapes.set(shapeName, shapeData);

            this.log(`Loaded custom shape: ${shapeName} with ${metadata.customProperties.length} properties`);

            return shapeData;
        } catch (error) {
            console.error(`Error loading custom shape ${shapeName}:`, error);
            return null;
        }
    }

    /**
     * Extract metadata from JavaScript shape definition
     * Looks for customProperties array and other shape information
     * @private
     * @param {string} jsContent - JavaScript file content
     * @param {string} shapeName - Shape name for reference
     * @returns {Object} - Metadata object
     */
    _extractMetadata(jsContent, shapeName) {
        const metadata = {
            customProperties: [],
            shapeClassName: null,
            mxGraphShapeId: null
        };

        // Extract class name (e.g., mxShapeCustomRoundedCross)
        const classMatch = jsContent.match(/function\s+(mxShapeCustom\w+)/);
        if (classMatch) {
            metadata.shapeClassName = classMatch[1];
        }

        // Extract mxgraph shape ID (e.g., mxgraph.custom.rounded_cross)
        const idMatch = jsContent.match(/['"]mxgraph\.custom\.[\w_]+['"]/);
        if (idMatch) {
            metadata.mxGraphShapeId = idMatch[0].replace(/['"]/g, '');
        }

        // Extract customProperties array
        // Look for: .customProperties = [ ... ]
        const propsMatch = jsContent.match(/\.customProperties\s*=\s*\[([\s\S]*?)\];/);
        if (propsMatch) {
            try {
                // Parse the array content (this is a simplified parser)
                // In practice, this would need more robust parsing
                const propsContent = propsMatch[1];

                // Extract individual property objects
                const propMatches = propsContent.matchAll(/\{([^}]+)\}/g);
                for (const propMatch of propMatches) {
                    const propStr = propMatch[1];

                    // Extract property fields
                    const prop = {
                        name: this._extractField(propStr, 'name'),
                        dispName: this._extractField(propStr, 'dispName'),
                        type: this._extractField(propStr, 'type'),
                        defVal: this._extractField(propStr, 'defVal')
                    };

                    // Extract min/max for numeric types
                    if (prop.type === 'float') {
                        prop.min = this._extractField(propStr, 'min');
                        prop.max = this._extractField(propStr, 'max');
                    }

                    metadata.customProperties.push(prop);
                }
            } catch (error) {
                console.warn(`Error parsing customProperties for ${shapeName}:`, error);
            }
        }

        return metadata;
    }

    /**
     * Extract a field value from a property object string
     * @private
     * @param {string} propStr - Property object string
     * @param {string} fieldName - Field name to extract
     * @returns {*} - Field value
     */
    _extractField(propStr, fieldName) {
        const regex = new RegExp(`${fieldName}:\\s*([^,}]+)`);
        const match = propStr.match(regex);
        if (match) {
            let value = match[1].trim();
            // Remove quotes if string
            if (value.startsWith("'") || value.startsWith('"')) {
                value = value.slice(1, -1);
            }
            // Parse numbers
            if (!isNaN(value) && value !== '') {
                return parseFloat(value);
            }
            return value;
        }
        return undefined;
    }

    /**
     * Load all shapes referenced in a set of nodes
     * @param {Array} nodes - Array of node objects
     * @returns {Map} - Map of shapeName -> shapeData for all custom shapes used
     */
    loadShapesForNodes(nodes) {
        const usedShapes = new Map();

        for (const node of nodes) {
            if (!node.shape) continue;

            if (this.isCustomShape(node.shape)) {
                const shapeName = this.getCustomShapeName(node.shape);
                if (shapeName && !usedShapes.has(shapeName)) {
                    const shapeData = this.loadShape(shapeName);
                    if (shapeData) {
                        usedShapes.set(shapeName, shapeData);
                    }
                }
            }
        }

        this.log(`Loaded ${usedShapes.size} custom shapes for ${nodes.length} nodes`);
        return usedShapes;
    }

    /**
     * Get all loaded shapes as a combined JavaScript string
     * @returns {string} - Combined JavaScript for all loaded shapes
     */
    getCombinedJavaScript() {
        const jsBlocks = [];

        for (const [shapeName, shapeData] of this.loadedShapes) {
            jsBlocks.push(`// Custom shape: ${shapeName}`);
            jsBlocks.push(shapeData.js);
            jsBlocks.push(''); // Blank line separator
        }

        return jsBlocks.join('\n');
    }

    /**
     * Convert custom shape name to draw.io shape identifier
     * custom.rounded-cross -> mxgraph.custom.rounded_cross
     * @param {string} shapeName - Shape name from CSV (e.g., "custom.rounded-cross")
     * @returns {string} - Draw.io shape identifier
     */
    toDrawioShapeId(shapeName) {
        const baseName = this.getCustomShapeName(shapeName);
        if (!baseName) return shapeName;

        // Convert kebab-case to snake_case
        const snakeName = baseName.replace(/-/g, '_');
        return `mxgraph.custom.${snakeName}`;
    }
}

module.exports = CustomShapeLoader;
