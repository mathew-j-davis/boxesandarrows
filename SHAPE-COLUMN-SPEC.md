# Draw.io Shape Column Specification

**File-Path Based Shape Loading**

---

## Overview

Instead of pre-registered shape names, specify shapes via file paths in dedicated columns.

## CSV Columns

### `drawio.shape`
**Required:** File path to shape definition  
**Examples:**
- `custom-shapes-xml/cross.xml`
- `custom-shapes/rounded-cross.js`
- `../shared-shapes/hexagon.xml`
- `team-shapes/logo.svg` (future)

### `drawio.shape.type`
**Required:** Shape behavior type  
**Values:**
- `static` - Pre-defined XML stencil (Phase 1)
- `dynamic` - JavaScript with parameters (Phase 2)
- `svg` - SVG file embedding (Future)

### `custom.*`
**Optional:** Shape-specific parameters (for dynamic shapes)  
**Examples:**
- `custom.thickness`
- `custom.roundness`
- `custom.arrow-head-size`

---

## Examples

### Phase 1: Static Shapes

```csv
name,label,drawio.shape,drawio.shape.type,x,y,w,h,fillColor
api,API Gateway,custom-shapes-xml/cross.xml,static,0,0,100,100,#dae8fc
db,Database,custom-shapes-xml/hexagon.xml,static,200,0,100,100,#d5e8d4
decision,Decision,custom-shapes-xml/diamond.xml,static,400,0,100,100,#fff2cc
```

### Phase 2: Dynamic Shapes

```csv
name,drawio.shape,drawio.shape.type,custom.thickness,custom.roundness
node1,custom-shapes/rounded-cross.js,dynamic,0.2,0.1
node2,custom-shapes/rounded-cross.js,dynamic,0.4,0.2
node3,custom-shapes/arrow.js,dynamic,0.3,
```

### Mixed (Future)

```csv
name,drawio.shape,drawio.shape.type,custom.thickness
static1,custom-shapes-xml/cross.xml,static,
dynamic1,custom-shapes/rounded-cross.js,dynamic,0.3
svg1,icons/aws/lambda.svg,svg,
standard,,,
```

---

## Processing Flow

```
1. Read CSV row
2. If drawio.shape is specified:
   a. Check drawio.shape.type
   b. Load file from path
   c. If type=static: Encode XML → embed
   d. If type=dynamic: Execute JS → capture → convert → encode → embed
   e. If type=svg: Embed SVG data URI
3. If drawio.shape is empty:
   Use standard shape (from shape column or rectangle)
```

---

## Implementation

### NodeReader Changes

```javascript
// src/io/readers/node-reader.js

_parseRecord(record) {
  const node = {
    // ... existing fields ...
  };

  // Check for draw.io shape specification
  if (record['drawio.shape']) {
    node.drawioShape = {
      path: record['drawio.shape'],
      type: record['drawio.shape.type'] || 'static',
      params: {}
    };

    // Extract custom.* parameters
    for (const [key, value] of Object.entries(record)) {
      if (key.startsWith('custom.') && value) {
        const paramName = key.substring(7);
        node.drawioShape.params[paramName] = this._parseValue(value);
      }
    }
  }

  return node;
}
```

### DrawioBuilder Changes

```javascript
// src/renderers/drawio-builder.js

_buildNodeStyle(node) {
  const style = { html: '1', whiteSpace: 'wrap' };

  if (node.drawioShape) {
    const { path, type, params } = node.drawioShape;

    if (type === 'static') {
      // Phase 1: Load XML, encode, embed
      const shapeXml = fs.readFileSync(path, 'utf-8');
      const { encodeStencil } = require('../../scripts/encode-shape');
      const stencilEncoded = encodeStencil(shapeXml);
      style.shape = `stencil(${stencilEncoded})`;
    }
    else if (type === 'dynamic') {
      // Phase 2: Execute JS, capture geometry, encode
      const ShapeExecutor = require('../shapes/shape-executor');
      const executor = new ShapeExecutor();
      const commands = executor.executeShape(path, params, node.w, node.h);
      
      const GeometryToXml = require('../shapes/geometry-to-xml');
      const converter = new GeometryToXml();
      const shapeXml = converter.convertToShapeXml(commands, ...);
      
      const { encodeStencil } = require('../../scripts/encode-shape');
      const stencilEncoded = encodeStencil(shapeXml);
      style.shape = `stencil(${stencilEncoded})`;
    }
    else if (type === 'svg') {
      // Phase 3: Embed SVG
      const svgContent = fs.readFileSync(path, 'utf-8');
      style.shape = 'image';
      style.image = `data:image/svg+xml,${encodeURIComponent(svgContent)}`;
    }

    // Apply colors
    if (node.fillColor) style.fillColor = node.fillColor;
    if (node.strokeColor) style.strokeColor = node.strokeColor;
  }
  else {
    // Standard shapes
    // ... existing logic ...
  }

  return style;
}
```

---

## Advantages

✅ **No pre-registration** - Any file can be used  
✅ **Flexible paths** - Relative, absolute, shared repos  
✅ **Clear types** - Explicit static/dynamic/svg  
✅ **Same CSV format** - Works for all phases  
✅ **No name conflicts** - File paths are naturally unique  
✅ **Team sharing** - Point to shared shape repos  

---

## File Organization

```
project/
├── custom-shapes-xml/        # Static XML shapes (Phase 1)
│   ├── cross.xml
│   ├── hexagon.xml
│   └── diamond.xml
├── custom-shapes/            # Dynamic JS shapes (Phase 2)
│   ├── rounded-cross.js
│   ├── arrow.js
│   └── server-rack.js
├── icons/                    # SVG icons (Phase 3)
│   ├── aws/
│   │   └── lambda.svg
│   └── user.svg
└── diagrams/
    └── architecture.csv      # References above shapes
```

---

## CSV Template

```csv
name,label,shape,drawio.shape,drawio.shape.type,x,y,w,h,fillColor,strokeColor,custom.thickness
# Standard shape (no drawio.shape)
node1,Box,rectangle,,,0,0,120,60,#f5f5f5,#666666,
# Static custom shape
node2,API,cross,custom-shapes-xml/cross.xml,static,150,0,100,100,#dae8fc,#6c8ebf,
# Dynamic custom shape (Phase 2)
node3,Service,,custom-shapes/rounded-cross.js,dynamic,300,0,100,100,#d5e8d4,#82b366,0.3
```

---

## Key Points

1. **`shape` column** - Standard draw.io shapes (rectangle, ellipse, etc.)
2. **`drawio.shape` column** - Custom shape file path (overrides `shape`)
3. **`drawio.shape.type` column** - Required when using `drawio.shape`
4. **`custom.*` columns** - Parameters for dynamic shapes

---

## Status

- ✅ **Column specification** - Defined
- 🚧 **Phase 1 implementation** - In progress
- 📋 **Phase 2 implementation** - Planned
- 📋 **Phase 3 implementation** - Future

---

**This approach eliminates the shape registry entirely** - shapes are loaded on-demand from file paths!
