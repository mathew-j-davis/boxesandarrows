/**
 * ShapeExecutor - Load and execute JavaScript shape files
 *
 * Executes JavaScript shapes with parameters and captures geometry via MockCanvas
 */

const fs = require('fs');
const pathModule = require('path');
const MockCanvas = require('./mock-canvas');
const GeometryToXml = require('./geometry-to-xml');

class ShapeExecutor {
    /**
     * Execute a JavaScript shape file and return the generated XML
     * @param {string} shapePath - Path to .js shape file
     * @param {number} width - Shape width (default 100)
     * @param {number} height - Shape height (default 100)
     * @param {Object} params - Shape parameters (e.g., {count: 5, spacing: 0.1})
     * @returns {string} - Generated shape XML
     */
    static execute(shapePath, width = 100, height = 100, params = {}) {
        // Resolve absolute path
        const resolvedPath = pathModule.resolve(shapePath);

        // Check if file exists
        if (!fs.existsSync(resolvedPath)) {
            throw new Error(`Shape file not found: ${resolvedPath}`);
        }

        // Load the JavaScript shape file
        // Clear require cache to allow hot-reloading during development
        delete require.cache[resolvedPath];
        const shapeModule = require(resolvedPath);

        // Extract functions
        const { paintShape, getConstraints } = shapeModule;

        if (typeof paintShape !== 'function') {
            throw new Error(`Shape file must export a paintShape function: ${shapePath}`);
        }

        // Create mock canvas to capture drawing commands
        const canvas = new MockCanvas();

        // Execute the shape painting function
        paintShape(canvas, width, height, params);

        // Get captured commands
        const commands = canvas.getCommands();

        // Get connection points (constraints)
        let constraints = [];
        if (typeof getConstraints === 'function') {
            constraints = getConstraints(width, height, params);
        }

        // Extract shape name from file
        const shapeName = pathModule.basename(shapePath, '.js').replace(/[^a-z0-9_-]/gi, '_');

        // Convert to XML
        const xml = GeometryToXml.convert(shapeName, width, height, commands, constraints);

        return xml;
    }

    /**
     * Execute shape and format XML for debugging
     * @param {string} shapePath - Path to .js shape file
     * @param {number} width - Shape width
     * @param {number} height - Shape height
     * @param {Object} params - Shape parameters
     * @returns {string} - Formatted XML
     */
    static executeAndFormat(shapePath, width = 100, height = 100, params = {}) {
        const xml = this.execute(shapePath, width, height, params);
        return GeometryToXml.formatXml(xml);
    }

    /**
     * Test a shape by printing its XML
     * @param {string} shapePath - Path to .js shape file
     * @param {Object} params - Shape parameters
     */
    static test(shapePath, params = {}) {
        console.log('Testing shape:', shapePath);
        console.log('Parameters:', params);
        console.log('\nGenerated XML:');
        console.log(this.executeAndFormat(shapePath, 100, 100, params));
    }
}

module.exports = ShapeExecutor;
