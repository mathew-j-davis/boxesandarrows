# Shape Naming Convention

**Future-Proofed Shape Type System**

---

## Overview

Custom shapes use a hierarchical naming convention to clearly distinguish between different rendering engines and behaviors.

## Format

```
<renderer>.<behavior>.<name>
```

### Components

1. **Renderer** - Which system renders the shape (`drawio`, `svg`, etc.)
2. **Behavior** - How the shape is generated (`static`, `dynamic`)
3. **Name** - Descriptive shape identifier (`cross`, `hexagon`, `rounded-cross`, etc.)

---

## Current Implementation (Phase 1)

### draw.io Static Shapes

**Format:** `drawio.static.{name}`

**Examples:**
```csv
shape
drawio.static.cross
drawio.static.hexagon
drawio.static.diamond
drawio.static.octagon
drawio.static.triangle
```

**Characteristics:**
- ✅ Pre-encoded XML stencils
- ✅ Embedded directly in documents
- ✅ Fast (no runtime generation)
- ❌ No parameterization
- ❌ Fixed proportions

**Use Case:** Standard shapes with consistent proportions

---

## Future Implementation (Phase 2)

### draw.io Dynamic Shapes

**Format:** `drawio.dynamic.{name}`

**Examples:**
```csv
shape,custom.thickness,custom.roundness
drawio.dynamic.rounded-cross,0.3,0.1
drawio.dynamic.rounded-cross,0.5,0.2
drawio.dynamic.arrow,0.2,
```

**Characteristics:**
- 🚧 Execute JavaScript shape definitions
- 🚧 Accept custom parameters
- 🚧 Generate unique geometry per node
- 🚧 Encode and embed at build time
- ✅ Fully parameterized
- ✅ Infinite variations

**Use Case:** Shapes that need parameter-based variations (thickness, roundness, angles, etc.)

---

## Future Implementation (Phase 3+)

### SVG Shapes

**Format:** `svg.{name}`

**Examples:**
```csv
shape,icon-path
svg.aws-lambda,icons/aws/lambda.svg
svg.user-icon,icons/user.svg
svg.custom-logo,assets/logo.svg
```

**Characteristics:**
- 🚧 Embed SVG files directly
- 🚧 Reference external SVG assets
- 🚧 Support icon libraries
- ✅ Rich vector graphics
- ✅ External asset reuse
- ❌ Less editable in draw.io

**Use Case:** Icon libraries, logos, complex illustrations

---

## CSV Examples

### Mixed Shape Types

```csv
name,label,shape,x,y,w,h,custom.thickness,icon-path
node1,API,drawio.static.cross,0,0,100,100,,
node2,Gateway,drawio.dynamic.rounded-cross,150,0,100,100,0.3,
node3,Lambda,svg.aws-lambda,300,0,80,80,,icons/lambda.svg
node4,Database,drawio.static.hexagon,450,0,100,100,,
```

### All Static

```csv
name,label,shape,x,y,w,h,fillColor
api,API Gateway,drawio.static.cross,0,0,100,100,#dae8fc
db,Database,drawio.static.hexagon,200,0,100,100,#d5e8d4
decision,Decision Point,drawio.static.diamond,400,0,100,100,#fff2cc
```

### All Dynamic (Phase 2)

```csv
name,label,shape,custom.thickness,custom.roundness
api,API,drawio.dynamic.rounded-cross,0.2,0.1
db,DB,drawio.dynamic.rounded-cross,0.4,0.2
service,Service,drawio.dynamic.arrow,0.3,
```

---

## Implementation Status

| Shape Type | Status | Phase | Available |
|-----------|--------|-------|-----------|
| `drawio.static.*` | ✅ Complete | Phase 1 | Now |
| `drawio.dynamic.*` | 🚧 Planned | Phase 2 | Future |
| `svg.*` | 📋 Proposed | Phase 3+ | Future |

---

## Code Detection

### ShapeRegistry Methods

```javascript
const { ShapeRegistry } = require('./src/shapes/shape-registry');
const registry = new ShapeRegistry();

// Check specific types
registry.isDrawioStaticShape('drawio.static.cross')    // true
registry.isDrawioDynamicShape('drawio.dynamic.arrow')  // true  
registry.isSvgShape('svg.icon-name')                   // true

// Check general categories
registry.isDrawioCustomShape('drawio.static.cross')    // true (any drawio.*)
registry.isCustomShape('drawio.static.cross')          // true (any custom type)
```

### DrawioBuilder Routing

```javascript
// In src/renderers/drawio-builder.js

if (shapeRegistry.isDrawioStaticShape(node.shape)) {
    // Phase 1: Lookup pre-encoded stencil
    const shapeInfo = shapeRegistry.getShape(node.shape);
    style.shape = `stencil(${shapeInfo.stencilEncoded})`;
}
else if (shapeRegistry.isDrawioDynamicShape(node.shape)) {
    // Phase 2: Execute JS, capture geometry, encode
    // TODO: Implementation
}
else if (shapeRegistry.isSvgShape(node.shape)) {
    // Phase 3: Embed SVG data URI
    // TODO: Implementation
}
```

---

## Migration Path

### Backward Compatibility

The old `custom.*` naming is **deprecated** but could be supported via alias mapping:

```javascript
// Optional legacy support
const LEGACY_ALIASES = {
  'custom.cross': 'drawio.static.cross',
  'custom.hexagon': 'drawio.static.hexagon',
  // ...
};
```

**Recommendation:** Update CSVs to new format for clarity.

---

## Why This Convention?

### 1. **Clarity**
- Immediately clear which renderer handles the shape
- Obvious whether shape is static or dynamic
- Self-documenting in CSV files

### 2. **Extensibility**
- Easy to add new renderers (`plotly.*`, `mermaid.*`)
- Easy to add new behaviors (`drawio.cached.*`, `drawio.inline.*`)
- No naming conflicts

### 3. **Future-Proofing**
- Same CSV can contain multiple shape types
- Phase 2 & 3 implementations won't break existing CSVs
- Clear migration path

### 4. **Type Safety**
- Registry methods can validate shape types
- Build-time checks for unsupported types
- Clear error messages

---

## Examples by Use Case

### Architecture Diagrams

```csv
name,shape,fillColor
load-balancer,drawio.static.octagon,#e1d5e7
api-gateway,drawio.static.cross,#dae8fc
database,drawio.static.hexagon,#d5e8d4
cache,drawio.static.diamond,#fff2cc
```

### Process Flows

```csv
name,shape
start,drawio.static.triangle
process,rectangle
decision,drawio.static.diamond
end,drawio.static.octagon
```

### Mixed Media (Future)

```csv
name,shape,custom.thickness,icon-path
title,svg.logo,,assets/company-logo.svg
server,drawio.dynamic.server-rack,0.2,
cloud,svg.aws-cloud,,icons/aws/cloud.svg
arrow,drawio.dynamic.arrow,0.1,
```

---

## Registry Structure

```javascript
const CUSTOM_SHAPES = {
  // Phase 1: Static shapes
  'drawio.static.cross': {
    name: 'cross',
    type: 'drawio-static',
    stencilEncoded: '...',
    defaultWidth: 100,
    defaultHeight: 100,
    aspect: 'fixed'
  },

  // Phase 2: Dynamic shapes (future)
  'drawio.dynamic.rounded-cross': {
    name: 'rounded-cross',
    type: 'drawio-dynamic',
    jsPath: './custom-shapes/rounded-cross.js',
    parameters: ['thickness', 'roundness'],
    defaultWidth: 100,
    defaultHeight: 100
  },

  // Phase 3: SVG shapes (future)
  'svg.aws-lambda': {
    name: 'aws-lambda',
    type: 'svg',
    iconPath: './icons/aws/lambda.svg',
    defaultWidth: 80,
    defaultHeight: 80
  }
};
```

---

## Best Practices

### DO ✅

```csv
# Clear and explicit
drawio.static.cross
drawio.dynamic.rounded-cross
svg.icon-name
```

### DON'T ❌

```csv
# Ambiguous - which renderer?
custom.cross

# Ambiguous - static or dynamic?
shape.cross

# Too generic - no context
cross
```

---

## Summary

**Current Phase 1:** `drawio.static.*` shapes work now

**Future Phase 2:** `drawio.dynamic.*` shapes coming soon

**Future Phase 3+:** `svg.*` shapes on roadmap

**Key Benefit:** One CSV format supports multiple shape rendering strategies

---

**Version:** 1.0  
**Updated:** 2026-12-10  
**Status:** Phase 1 implemented, Phase 2+ planned
