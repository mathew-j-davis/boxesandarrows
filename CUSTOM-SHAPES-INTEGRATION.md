# Custom Shapes Integration Architecture

**How to integrate custom shapes into boxes-and-arrows workflow**

---

## Overview

We have two paths for custom shapes in draw.io documents:

1. **Static XML Shapes** - Pre-defined shapes encoded and embedded
2. **Dynamic JS → XML Conversion** - Execute JavaScript shapes with parameters, capture geometry, convert to static XML

---

## Approach 1: Static XML Shapes (Recommended for MVP)

### Process Flow

```
CSV/YAML Input → Shape Selection → Pre-encoded Stencil → Embed in Document
```

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│ 1. Shape Library Registry                               │
│    - Pre-defined XML shapes (cross, triangle, etc.)    │
│    - Pre-encoded stencils (ready to embed)             │
│    - Metadata (name, dimensions, connection points)    │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│ 2. CSV/YAML Parser                                      │
│    - Reads: shape=custom.cross                          │
│    - Ignores custom.* parameters (not used in MVP)      │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│ 3. DrawioBuilder                                        │
│    - Looks up shape in registry                         │
│    - Gets pre-encoded stencil                           │
│    - Embeds in mxCell with style="shape=stencil(...)"  │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│ 4. Output .drawio file                                  │
│    - Contains embedded stencils                         │
│    - Opens in draw.io desktop with custom shapes        │
└─────────────────────────────────────────────────────────┘
```

### Implementation

**Step 1: Create Shape Registry**

```javascript
// src/shapes/shape-registry.js

const CUSTOM_SHAPES = {
  'custom.cross': {
    xml: '<shape name="cross" w="100" h="100" aspect="fixed" strokewidth="inherit">...</shape>',
    stencilEncoded: 'jVLZjptAEPwa...',  // Pre-encoded
    defaultWidth: 100,
    defaultHeight: 100,
    aspect: 'fixed'
  },
  'custom.triangle': {
    xml: '<shape name="triangle" ...>...</shape>',
    stencilEncoded: 'jZJBb6MwEIV...',
    defaultWidth: 100,
    defaultHeight: 100,
    aspect: 'fixed'
  }
};

class ShapeRegistry {
  getShape(shapeName) {
    return CUSTOM_SHAPES[shapeName];
  }
  
  isCustomShape(shapeName) {
    return shapeName.startsWith('custom.');
  }
}
```

**Step 2: Modify DrawioBuilder**

```javascript
// src/renderers/drawio-builder.js

_buildNodeStyle(node) {
  const style = {};
  
  if (this.shapeRegistry.isCustomShape(node.shape)) {
    const shapeInfo = this.shapeRegistry.getShape(node.shape);
    
    if (shapeInfo) {
      // Use pre-encoded stencil
      style.shape = `stencil(${shapeInfo.stencilEncoded})`;
    } else {
      console.warn(`Custom shape not found: ${node.shape}, using rectangle`);
      style.shape = 'rectangle';
    }
  } else {
    // Built-in shape
    style.shape = node.shape || 'rectangle';
  }
  
  // Apply colors, etc.
  if (node.fillColor) style.fillColor = node.fillColor;
  if (node.strokeColor) style.strokeColor = node.strokeColor;
  
  return style;
}
```

**Step 3: Pre-encode Shapes**

```bash
# Build script to pre-encode all custom shapes
node scripts/build-shape-registry.js

# Reads from: custom-shapes/*.xml
# Outputs: src/shapes/shape-registry.js (with encoded stencils)
```

### Advantages

✅ Simple to implement
✅ Fast (no runtime JavaScript execution)
✅ Reliable (pre-validated shapes)
✅ Works in desktop app

### Limitations

❌ No parameterization (can't adjust thickness, size ratios, etc.)
❌ Need one shape definition per variant
❌ Have to pre-build all shapes

---

## Approach 2: Dynamic JS → XML Conversion (Advanced)

### Process Flow

```
CSV Input → Execute JS Shape → Capture Geometry → Convert to XML → Encode → Embed
```

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│ 1. CSV/YAML Parser                                      │
│    - Reads: shape=custom.rounded-cross                  │
│    - Extracts: custom.thickness=0.3                     │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│ 2. JavaScript Shape Executor                            │
│    - Loads: custom-shapes/rounded-cross.js              │
│    - Creates shape instance with parameters             │
│    - Calls paintVertexShape() with mock canvas          │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│ 3. MockCanvas (Geometry Capture)                        │
│    - Records: moveTo(40, 0)                             │
│    - Records: lineTo(60, 0)                             │
│    - Records: close()                                   │
│    - Returns: Array of drawing commands                 │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│ 4. Geometry → XML Converter                             │
│    - Converts: moveTo(40, 0) → <move x="40" y="0"/>    │
│    - Converts: lineTo(60, 0) → <line x="60" y="0"/>    │
│    - Converts: close() → <close/>                       │
│    - Builds: Complete <shape> XML                       │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│ 5. XML → Stencil Encoder                                │
│    - Deflate + Base64 + Minimal URL encode              │
│    - Outputs: Encoded stencil string                    │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│ 6. DrawioBuilder                                        │
│    - Embeds stencil in mxCell                           │
│    - Each shape gets unique geometry                    │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│ 7. Output .drawio file                                  │
│    - Contains parameterized shapes as static stencils  │
└─────────────────────────────────────────────────────────┘
```

### Implementation Components

**Component 1: MockCanvas**

```javascript
// src/shapes/mock-canvas.js

class MockCanvas {
  constructor() {
    this.commands = [];
    this.state = {
      x: 0,
      y: 0
    };
  }
  
  moveTo(x, y) {
    this.commands.push({ type: 'move', x, y });
    this.state.x = x;
    this.state.y = y;
  }
  
  lineTo(x, y) {
    this.commands.push({ type: 'line', x, y });
    this.state.x = x;
    this.state.y = y;
  }
  
  close() {
    this.commands.push({ type: 'close' });
  }
  
  arcTo(rx, ry, rotation, largeArc, sweep, x, y) {
    this.commands.push({ type: 'arc', rx, ry, rotation, largeArc, sweep, x, y });
  }
  
  getCommands() {
    return this.commands;
  }
}
```

**Component 2: JavaScript Shape Executor**

```javascript
// src/shapes/shape-executor.js

class ShapeExecutor {
  executeShape(shapeJsPath, parameters, width, height) {
    // Load the JavaScript shape definition
    const shapeModule = require(shapeJsPath);
    
    // Mock the mxGraph globals needed
    global.mxShape = class {};
    global.mxActor = class {};
    global.mxUtils = {
      getValue: (style, key, defaultValue) => {
        return parameters[key] !== undefined ? parameters[key] : defaultValue;
      }
    };
    
    // Execute the shape file (registers the shape)
    // This is tricky - need to sandbox this properly
    
    // Create shape instance
    const ShapeClass = shapeModule.ShapeClass; // Need to extract this
    const shape = new ShapeClass(null, null, null, null);
    
    // Apply parameters
    for (const [key, value] of Object.entries(parameters)) {
      shape[key] = value;
    }
    
    // Create mock canvas
    const canvas = new MockCanvas();
    
    // Execute painting
    shape.paintVertexShape(canvas, 0, 0, width, height);
    
    // Return captured commands
    return canvas.getCommands();
  }
}
```

**Component 3: Geometry → XML Converter**

```javascript
// src/shapes/geometry-to-xml.js

class GeometryToXml {
  convertToShapeXml(commands, shapeName, width, height) {
    const pathXml = this._commandsToPath(commands);
    
    return `<shape name="${shapeName}" w="${width}" h="${height}" aspect="fixed" strokewidth="inherit">
  <connections>
    <constraint x="0.5" y="0" perimeter="0" name="N"/>
    <constraint x="1" y="0.5" perimeter="0" name="E"/>
    <constraint x="0.5" y="1" perimeter="0" name="S"/>
    <constraint x="0" y="0.5" perimeter="0" name="W"/>
  </connections>
  <background>
    <path>
${pathXml}
    </path>
  </background>
  <foreground>
    <fillstroke/>
  </foreground>
</shape>`;
  }
  
  _commandsToPath(commands) {
    return commands.map(cmd => {
      switch (cmd.type) {
        case 'move':
          return `      <move x="${cmd.x}" y="${cmd.y}"/>`;
        case 'line':
          return `      <line x="${cmd.x}" y="${cmd.y}"/>`;
        case 'close':
          return `      <close/>`;
        case 'arc':
          return `      <arc rx="${cmd.rx}" ry="${cmd.ry}" x-axis-rotation="${cmd.rotation}" large-arc-flag="${cmd.largeArc}" sweep-flag="${cmd.sweep}" x="${cmd.x}" y="${cmd.y}"/>`;
        default:
          throw new Error(`Unknown command type: ${cmd.type}`);
      }
    }).join('\n');
  }
}
```

**Component 4: Integration with DrawioBuilder**

```javascript
// src/renderers/drawio-builder.js

const ShapeExecutor = require('../shapes/shape-executor');
const GeometryToXml = require('../shapes/geometry-to-xml');
const { encodeStencil } = require('../../scripts/encode-shape');

_buildNodeStyle(node) {
  const style = {};
  
  if (this.shapeRegistry.isCustomShape(node.shape)) {
    // Check if we have parameters (dynamic shape)
    if (node.customParams && Object.keys(node.customParams).length > 0) {
      // Execute JS shape with parameters
      const executor = new ShapeExecutor();
      const commands = executor.executeShape(
        `./custom-shapes/${node.shape.replace('custom.', '')}.js`,
        node.customParams,
        node.w || 100,
        node.h || 100
      );
      
      // Convert to XML
      const converter = new GeometryToXml();
      const shapeXml = converter.convertToShapeXml(
        commands,
        node.shape,
        node.w || 100,
        node.h || 100
      );
      
      // Encode as stencil
      const stencilEncoded = encodeStencil(shapeXml);
      style.shape = `stencil(${stencilEncoded})`;
      
    } else {
      // No parameters, use pre-encoded shape
      const shapeInfo = this.shapeRegistry.getShape(node.shape);
      style.shape = `stencil(${shapeInfo.stencilEncoded})`;
    }
  } else {
    // Built-in shape
    style.shape = node.shape || 'rectangle';
  }
  
  return style;
}
```

### Advantages

✅ Full parameterization (thickness, ratios, etc.)
✅ One shape definition, infinite variations
✅ Leverages existing JavaScript shapes
✅ Future-proof for complex shapes

### Limitations

❌ Complex to implement
❌ Requires JavaScript execution sandbox
❌ Need to mock mxGraph API completely
❌ Slower (runtime execution + encoding)

---

## Recommended Implementation Path

### Phase 1: Static XML Shapes (Weeks 1-2)

**Goal:** Get custom shapes working end-to-end with pre-defined XML

**Tasks:**
1. Create shape registry with 3-5 common shapes (cross, triangle, diamond, hexagon, octagon)
2. Build pre-encoding script (`build-shape-registry.js`)
3. Integrate with DrawioBuilder
4. Test with CSV input → .drawio output
5. Verify shapes render correctly in desktop app

**Deliverables:**
- Working custom shapes in generated diagrams
- Shape library for common use cases
- Documentation for adding new static shapes

### Phase 2: Dynamic JS Execution (Weeks 3-6)

**Goal:** Execute JavaScript shapes with parameters

**Tasks:**
1. Implement MockCanvas to capture geometry
2. Build JavaScript execution sandbox
3. Create geometry → XML converter
4. Integrate with DrawioBuilder (check for customParams)
5. Test with parameterized CSV input
6. Handle edge cases (complex shapes, curves, etc.)

**Deliverables:**
- Parameterized shape support
- Full JavaScript shape compatibility
- Performance optimization

### Phase 3: Advanced Features (Future)

**Optional enhancements:**
- Shape caching (don't re-execute identical parameter sets)
- Shape library generator (create importable .xml libraries)
- Visual shape editor (draw shapes, export XML)
- Dynamic property support (read-only, since desktop can't execute JS)

---

## File Structure

```
boxesandarrows/
├── custom-shapes/           # JavaScript shape definitions
│   ├── rounded-cross.js
│   ├── hexagon.js
│   └── ...
│
├── custom-shapes-xml/       # Static XML shape definitions (Phase 1)
│   ├── cross.xml
│   ├── triangle.xml
│   └── ...
│
├── scripts/
│   ├── encode-shape.js           # Encode single shape
│   ├── decode-shape.js           # Decode library
│   └── build-shape-registry.js   # Pre-encode all shapes (Phase 1)
│
├── src/
│   ├── shapes/
│   │   ├── shape-registry.js          # Shape lookup (Phase 1)
│   │   ├── mock-canvas.js             # Geometry capture (Phase 2)
│   │   ├── shape-executor.js          # JS execution (Phase 2)
│   │   └── geometry-to-xml.js         # Converter (Phase 2)
│   │
│   ├── renderers/
│   │   ├── drawio-builder.js          # Modified to handle custom shapes
│   │   └── drawio-renderer.js
│   │
│   └── io/
│       └── readers/
│           └── node-reader.js         # Already extracts custom.* params
│
└── test-output/
    └── custom-shapes-test/      # Test files for validation
```

---

## CSV/YAML Input Format

```csv
name,label,shape,x,y,w,h,custom.thickness,custom.roundness
node1,API Gateway,custom.rounded-cross,0,0,120,120,0.3,0.1
node2,Database,custom.hexagon,200,0,100,100,,
node3,Service,rectangle,400,0,120,60,,
```

**Phase 1:** `custom.thickness` ignored, uses default shape
**Phase 2:** `custom.thickness` used to execute JS and generate unique geometry

---

## Decision Matrix

| Factor | Static XML (Phase 1) | Dynamic JS (Phase 2) |
|--------|---------------------|---------------------|
| **Time to implement** | 1-2 weeks | 3-6 weeks |
| **Complexity** | Low | High |
| **Parameterization** | None | Full |
| **Performance** | Fast | Slower |
| **Maintenance** | Easy | Complex |
| **Flexibility** | Limited | Unlimited |
| **Risk** | Low | Medium |

---

## Recommendation

**Start with Phase 1 (Static XML)** because:

1. ✅ Gets custom shapes working quickly
2. ✅ Validates the encoding/embedding process
3. ✅ Delivers value immediately
4. ✅ Low risk
5. ✅ Provides foundation for Phase 2

**Add Phase 2 (Dynamic JS)** only if:

1. Users need parameterized shapes
2. Static library is too limiting
3. Phase 1 is proven stable

---

## Next Steps

1. **Decision:** Choose Phase 1, Phase 2, or both?
2. **Scope:** Which shapes are needed first?
3. **Priority:** How critical are parameterized shapes vs. time-to-delivery?

Let me know your preference and I can start implementing!
