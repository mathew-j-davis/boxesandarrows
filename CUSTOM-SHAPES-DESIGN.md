# Custom Parameterized Shapes - Design Document

## Overview

This document describes how to add support for custom parameterized shapes in boxesandarrows draw.io exports.

## Goals

1. Allow users to specify custom shapes with parameters in CSV files
2. Embed custom shape JavaScript definitions in .drawio exports
3. Enable parameter adjustment in draw.io after export
4. Maintain backward compatibility with existing shapes

## Architecture

### 1. CSV Format Extension

Add support for custom shapes and parameters:

```csv
name,label,shape,x,y,w,h,custom_params
server,Web Server,custom:rounded_cross,0,0,2,1,thickness=0.3
db,Database,custom:adjustable_cylinder,0,1,2,1,topRatio=0.2;depth=0.15
api,API Gateway,rectangle,0,2,2,1,
```

**New columns:**
- `shape` - Now supports `custom:shapename` format
- `custom_params` - Semicolon-separated `key=value` pairs

### 2. File Structure

```
boxesandarrows/
├── custom-shapes/              # Custom shape definitions
│   ├── README.md              # Documentation
│   ├── rounded-cross.js       # Example: adjustable cross
│   ├── adjustable-cylinder.js # Example: 3D cylinder
│   └── arrow-block.js         # Example: arrow with adjustable head
│
├── src/
│   ├── renderers/
│   │   ├── drawio-builder.js          # Modified to embed custom shapes
│   │   ├── drawio-custom-shapes.js    # NEW: Custom shape loader
│   │   └── drawio-renderer.js         # Modified to handle custom shapes
│   └── parsers/
│       └── csv-parser.js              # Modified to parse custom_params
```

### 3. Data Flow

```
CSV File
   ↓
CSV Parser (parse custom:shapename and custom_params)
   ↓
Layout Engine (position nodes)
   ↓
DrawioRenderer (identify custom shapes)
   ↓
CustomShapeLoader (load .js definitions)
   ↓
DrawioBuilder (embed shapes + create cells with params)
   ↓
.drawio File (with embedded custom shape library)
```

### 4. Implementation Steps

#### Step 1: Extend CSV Parser

```javascript
// In csv-parser.js or node processing
function parseNode(row) {
    const node = {
        // ... existing fields ...
        shape: row.shape || 'rectangle',
        customParams: {}
    };

    // Parse custom shape format: "custom:shapename"
    if (node.shape.startsWith('custom:')) {
        node.customShapeName = node.shape.substring(7); // Remove "custom:" prefix
        node.shape = 'custom';
    }

    // Parse custom parameters: "key1=value1;key2=value2"
    if (row.custom_params) {
        const params = row.custom_params.split(';');
        params.forEach(param => {
            const [key, value] = param.split('=');
            if (key && value) {
                node.customParams[key.trim()] = parseFloat(value.trim()) || value.trim();
            }
        });
    }

    return node;
}
```

#### Step 2: Create Custom Shape Loader

```javascript
// src/renderers/drawio-custom-shapes.js
const fs = require('fs');
const path = require('path');

class CustomShapeLoader {
    constructor(customShapesDir = './custom-shapes') {
        this.shapesDir = customShapesDir;
        this.loadedShapes = new Map();
    }

    /**
     * Load a custom shape definition by name
     * @param {string} shapeName - Name of the shape (without .js extension)
     * @returns {string} JavaScript code for the shape
     */
    loadShape(shapeName) {
        if (this.loadedShapes.has(shapeName)) {
            return this.loadedShapes.get(shapeName);
        }

        const shapePath = path.join(this.shapesDir, `${shapeName}.js`);
        
        if (!fs.existsSync(shapePath)) {
            console.warn(`Custom shape not found: ${shapeName} at ${shapePath}`);
            return null;
        }

        const shapeCode = fs.readFileSync(shapePath, 'utf8');
        this.loadedShapes.set(shapeName, shapeCode);
        
        return shapeCode;
    }

    /**
     * Load all shapes referenced in nodes
     * @param {Array} nodes - Array of node objects
     * @returns {Map} Map of shapeName -> JavaScript code
     */
    loadShapesForNodes(nodes) {
        const shapes = new Map();
        
        for (const node of nodes) {
            if (node.shape === 'custom' && node.customShapeName) {
                const shapeCode = this.loadShape(node.customShapeName);
                if (shapeCode) {
                    shapes.set(node.customShapeName, shapeCode);
                }
            }
        }
        
        return shapes;
    }

    /**
     * Combine all shape definitions into a single JavaScript library
     * @param {Map} shapes - Map of shapeName -> code
     * @returns {string} Combined JavaScript code
     */
    combineShapes(shapes) {
        const header = `/**
 * Custom Shape Library for boxesandarrows
 * Generated: ${new Date().toISOString()}
 */
`;
        const shapeCode = Array.from(shapes.values()).join('\n\n');
        return header + shapeCode;
    }
}

module.exports = CustomShapeLoader;
```

#### Step 3: Modify DrawioRenderer

```javascript
// In drawio-renderer.js
const CustomShapeLoader = require('./drawio-custom-shapes');

class DrawioRenderer extends VectorRenderer {
    constructor(options = {}) {
        super(options);
        // ... existing code ...
        
        this.customShapeLoader = new CustomShapeLoader(
            options.customShapesDir || './custom-shapes'
        );
    }

    async render(nodes, edges, outputPath, options = {}) {
        // ... existing layout code ...

        // Load custom shapes
        const customShapes = this.customShapeLoader.loadShapesForNodes(
            Array.from(nodes.values())
        );

        // Pass custom shapes to builder
        const builder = new DrawioBuilder({
            customShapes: customShapes
        });

        // ... rest of rendering code ...
    }

    _processNode(node) {
        // ... existing code ...

        // Handle custom shapes
        if (node.shape === 'custom' && node.customShapeName) {
            return {
                // ... existing fields ...
                shape: 'custom',
                customShapeName: node.customShapeName,
                customParams: node.customParams || {},
                // ... rest of fields ...
            };
        }

        // ... existing shape handling ...
    }
}
```

#### Step 4: Modify DrawioBuilder

```javascript
// In drawio-builder.js
class DrawioBuilder {
    constructor(options = {}) {
        this.options = options;
        this.cells = [];
        this.cellIdCounter = 2;
        this.drawioModule = null;
        this.customShapes = options.customShapes || new Map();
    }

    async save(outputPath) {
        await this.init();

        // Create diagram with cells
        const diagram = this.drawioModule.newDiagram('Diagram', this.cells);

        // Embed custom shapes as a library in the diagram
        if (this.customShapes.size > 0) {
            const customShapeLoader = new (require('./drawio-custom-shapes'))();
            const shapeLibrary = customShapeLoader.combineShapes(this.customShapes);
            
            // Add custom library to diagram metadata
            // This embeds the JavaScript in the .drawio file
            diagram.metadata = diagram.metadata || {};
            diagram.metadata.customShapes = shapeLibrary;
        }

        // Write to file
        const xml = this.drawioModule.toXML(diagram);
        fs.writeFileSync(outputPath, xml, 'utf8');
    }

    _buildNodeStyle(node) {
        const style = { /* ... existing code ... */ };

        // Handle custom shapes
        if (node.shape === 'custom' && node.customShapeName) {
            // Map to the custom shape identifier
            style.shape = `mxgraph.custom.${node.customShapeName.replace(/-/g, '_')}`;

            // Add custom parameters to style
            if (node.customParams) {
                Object.assign(style, node.customParams);
            }
        }

        return style;
    }
}
```

### 5. Example Usage

#### Input CSV

```csv
name,label,shape,x,y,w,h,custom_params
web,Web Server,custom:rounded-cross,0,0,100,80,thickness=0.25
app,App Server,custom:rounded-cross,120,0,100,80,thickness=0.4
db,Database,custom:adjustable-cylinder,0,100,100,80,topRatio=0.15;depth=0.2
cache,Cache,custom:adjustable-cylinder,120,100,100,80,topRatio=0.3;depth=0.1
```

#### Generated .drawio File Structure

```xml
<mxfile>
  <diagram>
    <mxGraphModel>
      <!-- Embedded custom shape library -->
      <metadata>
        <customShapes>
          <![CDATA[
            // JavaScript for rounded-cross
            function mxShapeCustomRoundedCross(...) { ... }
            // JavaScript for adjustable-cylinder
            function mxShapeCustomAdjustableCylinder(...) { ... }
          ]]>
        </customShapes>
      </metadata>

      <!-- Cells with custom shapes and parameters -->
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
        <mxCell id="node_web" value="Web Server" 
                style="shape=mxgraph.custom.rounded_cross;thickness=0.25"
                vertex="1" parent="1">
          <mxGeometry x="0" y="0" width="100" height="80"/>
        </mxCell>
        <!-- More cells... -->
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
```

### 6. User Workflow

1. **Define custom shapes** in `custom-shapes/` directory
2. **Reference in CSV**: `shape=custom:shapename`
3. **Add parameters**: `custom_params=thickness=0.3;depth=0.2`
4. **Generate diagram**: `npm run build`
5. **Open in draw.io**: Custom shapes appear with parameters
6. **Adjust in draw.io**: Use properties panel or drag handles

### 7. Benefits

✅ **Reusable shapes** - Define once, use everywhere  
✅ **Adjustable in draw.io** - Users can tweak without regenerating  
✅ **Self-contained exports** - Shapes embedded in .drawio file  
✅ **Backward compatible** - Existing CSVs still work  
✅ **Type safe** - Parameters have min/max/type validation  
✅ **Interactive** - Drag handles for visual adjustment

### 8. Limitations & Considerations

- **Draw.io support** - Requires draw.io desktop or diagrams.net web app
- **JavaScript required** - Can't use XML stencils for parameterized shapes
- **File size** - Embedded JavaScript increases .drawio file size
- **Maintenance** - Custom shapes need testing across draw.io versions
- **Security** - JavaScript execution in draw.io (trusted content only)

### 9. Testing Strategy

1. **Unit tests** - Test CSV parsing with custom shapes
2. **Integration tests** - Generate .drawio files with custom shapes
3. **Manual testing** - Open generated files in draw.io, adjust parameters
4. **Example gallery** - Create examples/ directory with sample CSVs

### 10. Future Enhancements

- **Shape gallery** - Build library of common custom shapes
- **Parameter validation** - Warn if parameters out of bounds
- **Shape preview** - Generate thumbnails for custom shapes
- **Shape marketplace** - Share custom shapes between projects
- **Visual editor** - GUI for creating custom shape definitions

## Implementation Priority

**Phase 1 (MVP):**
1. ✅ Document custom shape format
2. ✅ Create example shapes
3. ⬜ Implement CustomShapeLoader
4. ⬜ Modify DrawioBuilder to embed shapes
5. ⬜ Update CSV parser for custom_params

**Phase 2 (Enhancement):**
1. ⬜ Add interactive drag handles
2. ⬜ Create shape gallery (10+ shapes)
3. ⬜ Add validation and error messages
4. ⬜ Write comprehensive tests

**Phase 3 (Advanced):**
1. ⬜ Shape preview generator
2. ⬜ GUI shape editor
3. ⬜ Parameter presets/templates

## Questions for Review

1. Should custom shape definitions be in JavaScript or a simpler DSL?
2. How should we handle shape versioning?
3. Should we support shape inheritance/composition?
4. What's the security model for embedded JavaScript?
5. Should shapes be external libraries or always embedded?

## Resources

- Example shapes in `custom-shapes/` directory
- Draw.io shape documentation
- mxGraph API reference
