# Custom Shape JavaScript → XML Processor Design

## Overview

A processor that executes JavaScript custom shape plugins and converts them to static XML/SVG shapes that can be embedded in .drawio files. This allows parameterized shapes to work in desktop app by pre-rendering them with their parameter values.

## Goal

```
Input:  custom.rounded-cross + {thickness: 0.3}
Plugin: rounded-cross-plugin.js (JavaScript with paintVertexShape)
Output: Static SVG path embedded in .drawio XML
```

## Architecture Components

### 1. MockCanvas Class

Mocks the mxGraph canvas API to capture drawing commands:

```javascript
class MockCanvas {
    constructor() {
        this.commands = [];
        this.currentPath = [];
        this.transform = { x: 0, y: 0 };
    }
    
    translate(x, y) {
        this.transform = { x, y };
    }
    
    begin() {
        this.currentPath = [];
    }
    
    moveTo(x, y) {
        this.currentPath.push({ cmd: 'M', x, y });
    }
    
    lineTo(x, y) {
        this.currentPath.push({ cmd: 'L', x, y });
    }
    
    close() {
        this.currentPath.push({ cmd: 'Z' });
    }
    
    fillAndStroke() {
        this.commands.push({
            type: 'path',
            path: this.currentPath,
            fill: true,
            stroke: true
        });
    }
    
    getPath() {
        // Convert commands to SVG path string
        return this.currentPath.map(cmd => {
            if (cmd.cmd === 'M' || cmd.cmd === 'L') {
                return `${cmd.cmd} ${cmd.x} ${cmd.y}`;
            }
            return cmd.cmd;
        }).join(' ');
    }
}
```

### 2. ShapeProcessor Class

Loads and executes JavaScript plugins:

```javascript
class ShapeProcessor {
    constructor(pluginPath) {
        this.pluginPath = pluginPath;
        this.shapes = new Map();
    }
    
    /**
     * Load JavaScript plugin and extract shape definitions
     */
    async loadPlugin() {
        // Read JavaScript file
        const jsCode = await fs.readFile(this.pluginPath, 'utf8');
        
        // Create sandbox environment with mocked mxGraph APIs
        const sandbox = this._createSandbox();
        
        // Execute JavaScript in sandbox
        vm.createContext(sandbox);
        vm.runInContext(jsCode, sandbox);
        
        // Extract registered shapes
        return sandbox._registeredShapes;
    }
    
    /**
     * Create sandbox with mocked mxGraph APIs
     */
    _createSandbox() {
        return {
            // Mock mxGraph globals
            mxShape: class {},
            mxUtils: {
                extend: (child, parent) => {
                    child.prototype = Object.create(parent.prototype);
                },
                getValue: (style, key, defaultValue) => {
                    return style[key] !== undefined ? style[key] : defaultValue;
                }
            },
            mxCellRenderer: {
                registerShape: (id, shapeClass) => {
                    // Store registered shape
                    sandbox._registeredShapes.set(id, shapeClass);
                }
            },
            _registeredShapes: new Map()
        };
    }
    
    /**
     * Render shape with given parameters to SVG
     */
    renderShape(shapeName, params, dimensions) {
        const ShapeClass = this.shapes.get(shapeName);
        if (!ShapeClass) {
            throw new Error(`Shape not found: ${shapeName}`);
        }
        
        // Create shape instance
        const shape = new ShapeClass(
            null, // bounds
            params.fill || '#ffffff',
            params.stroke || '#000000',
            params.strokeWidth || 1
        );
        
        // Set custom property values
        shape.style = params.custom || {};
        
        // Create mock canvas
        const canvas = new MockCanvas();
        
        // Execute paint function
        shape.paintVertexShape(
            canvas,
            0, 0,
            dimensions.width,
            dimensions.height
        );
        
        // Convert to SVG
        return this._canvasToSVG(canvas, dimensions, params);
    }
    
    /**
     * Convert MockCanvas commands to SVG
     */
    _canvasToSVG(canvas, dimensions, params) {
        const pathData = canvas.getPath();
        
        return {
            svg: `<path d="${pathData}" fill="${params.fill}" stroke="${params.stroke}" stroke-width="${params.strokeWidth}"/>`,
            width: dimensions.width,
            height: dimensions.height
        };
    }
}
```

### 3. Integration with DrawioBuilder

Modify DrawioBuilder to use ShapeProcessor for custom shapes:

```javascript
class DrawioBuilder {
    constructor(options) {
        this.shapeProcessor = new ShapeProcessor(options.customShapesDir);
    }
    
    async init() {
        await super.init();
        
        // Load custom shape plugins
        await this.shapeProcessor.loadPlugin();
    }
    
    _buildNodeStyle(node) {
        // If custom shape with parameters
        if (node.isCustomShape && node.customParams) {
            // Render to static SVG
            const svgData = this.shapeProcessor.renderShape(
                node.shape,
                {
                    fill: node.fillColor,
                    stroke: node.strokeColor,
                    strokeWidth: node.strokeWidth,
                    custom: node.customParams
                },
                {
                    width: node.width,
                    height: node.height
                }
            );
            
            // Encode SVG for embedding
            const encodedSvg = encodeURIComponent(svgData.svg);
            
            return {
                html: '1',
                shape: 'image',
                image: `data:image/svg+xml,${encodedSvg}`,
                imageAspect: '1',
                aspect: 'fixed'
            };
        }
        
        // ... regular shape handling
    }
}
```

## Implementation Steps

### Phase 1: MockCanvas (Standalone)
- [ ] Create `src/processors/mock-canvas.js`
- [ ] Implement basic drawing commands (moveTo, lineTo, close)
- [ ] Add path string generation
- [ ] Test with simple shapes

### Phase 2: ShapeProcessor (Standalone)
- [ ] Create `src/processors/shape-processor.js`
- [ ] Implement plugin loading
- [ ] Create mxGraph API sandbox
- [ ] Execute JavaScript in sandbox
- [ ] Capture registered shapes
- [ ] Test with rounded-cross plugin

### Phase 3: SVG Generation
- [ ] Convert MockCanvas commands to SVG path
- [ ] Handle fill and stroke
- [ ] Handle transforms
- [ ] Test SVG output

### Phase 4: Integration
- [ ] Modify DrawioBuilder to use ShapeProcessor
- [ ] Update DrawioRenderer to pass custom params
- [ ] Test end-to-end: CSV → .drawio with static shapes
- [ ] Verify shapes render in desktop app

### Phase 5: Advanced Features
- [ ] Support for curves (quadratic, bezier)
- [ ] Support for arcs and ellipses
- [ ] Support for gradients
- [ ] Support for text in shapes

## Benefits

✅ **Works in desktop app** - shapes are static XML/SVG  
✅ **Generated dynamically** - parameters from CSV are baked in  
✅ **No plugin loading needed** - everything is in the .drawio file  
✅ **Standalone processor** - could be used for other purposes  
✅ **JavaScript plugin format** - same format as web version  

## Limitations

⚠️ **No live editing** - parameters can't be adjusted in draw.io  
⚠️ **Static rendering** - each parameter set creates a new shape  
⚠️ **Limited mxGraph API** - only implements used commands  

## Example Usage

```javascript
// Load processor
const processor = new ShapeProcessor('./custom-shapes');
await processor.loadPlugin('rounded-cross-plugin.js');

// Render shape with parameters
const svg = processor.renderShape(
    'mxgraph.custom.rounded_cross',
    {
        custom: { thickness: 0.3 },
        fill: '#dae8fc',
        stroke: '#6c8ebf',
        strokeWidth: 1
    },
    { width: 120, height: 120 }
);

// svg.svg contains: <path d="M 48 0 L 72 0 L 72 48..." fill="#dae8fc" stroke="#6c8ebf"/>
```

## Next Steps

1. Create MockCanvas class
2. Test with simple shape
3. Create ShapeProcessor
4. Test with rounded-cross plugin
5. Integrate into DrawioBuilder

Ready to implement!
