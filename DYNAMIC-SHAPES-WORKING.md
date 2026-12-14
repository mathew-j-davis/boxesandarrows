# Dynamic JavaScript Shapes - WORKING ✅

**Parameterized shapes generated from JavaScript code**

**Date:** 2026-12-11  
**Status:** Production Ready

---

## Overview

Dynamic shapes are JavaScript files that generate custom geometry based on parameters. Each node can have unique shape parameters, allowing one shape definition to create many variations.

**Key Features:**
- ✅ JavaScript shape files with `paintShape()` function
- ✅ Parameters passed via `custom.*` CSV columns
- ✅ Canvas-like drawing API (MockCanvas)
- ✅ Custom connection points per shape
- ✅ Automatic encoding and embedding as stencils
- ✅ Works with custom anchor points for edges

---

## Working Examples

### Example 1: Stacked Boxes

**Shape File:** `custom-shapes-js/stacked-boxes.js`

**Parameters:**
- `count` - Number of boxes (default: 3)
- `spacing` - Gap between boxes as fraction of height (default: 0.1)

**CSV:**
```csv
name,label,drawio.shape,drawio.shape.type,custom.count,custom.spacing,x,y,w,h,fillColor
stack3,Three Boxes,custom-shapes-js/stacked-boxes.js,dynamic,3,0.1,0,0,100,150,#dae8fc
stack5,Five Boxes,custom-shapes-js/stacked-boxes.js,dynamic,5,0.05,200,0,100,200,#d5e8d4
```

**Result:**
- First node: 3 boxes with 10% spacing
- Second node: 5 boxes with 5% spacing
- Same shape file, different parameters!

### Example 2: Rounded Box

**Shape File:** `custom-shapes-js/rounded-box.js`

**Parameters:**
- `radius` - Corner radius as fraction of size (default: 0.1, range: 0-0.5)

**CSV:**
```csv
name,label,drawio.shape,drawio.shape.type,custom.radius,x,y,w,h,fillColor
small,Small Corners,custom-shapes-js/rounded-box.js,dynamic,0.05,0,0,100,100,#e1d5e7
large,Large Corners,custom-shapes-js/rounded-box.js,dynamic,0.3,200,0,100,100,#f8cecc
```

**Result:**
- First node: Small corner radius (5%)
- Second node: Large corner radius (30%)

---

## CSV Column Specification

### Required Columns

| Column | Value | Description |
|--------|-------|-------------|
| `drawio.shape` | Path to .js file | `custom-shapes-js/my-shape.js` |
| `drawio.shape.type` | `dynamic` | Indicates JavaScript shape |

### Parameter Columns

| Column | Type | Description | Example |
|--------|------|-------------|---------|
| `custom.*` | Any | Shape-specific parameters | `custom.count=5` |

**Parameter types:**
- **Numbers**: `custom.radius=0.15` → `params.radius = 0.15`
- **Booleans**: `custom.filled=true` → `params.filled = true`
- **Strings**: `custom.style=dashed` → `params.style = "dashed"`

---

## Creating Dynamic Shapes

### Shape File Structure

```javascript
/**
 * My Custom Shape
 *
 * Parameters:
 *   param1 - Description (default: value)
 *   param2 - Description (default: value)
 */

function paintShape(canvas, w, h, params) {
    // Extract parameters with defaults
    const param1 = params.param1 || defaultValue;
    const param2 = params.param2 || defaultValue;

    // Draw geometry using canvas API
    canvas.begin();
    canvas.moveTo(x, y);
    canvas.lineTo(x, y);
    // ... more drawing commands
    canvas.close();
    canvas.fillAndStroke();
}

function getConstraints(w, h, params) {
    // Define connection points
    return [
        { x: 0.5, y: 0, perimeter: 0, name: 'N' },
        { x: 1, y: 0.5, perimeter: 0, name: 'E' },
        { x: 0.5, y: 1, perimeter: 0, name: 'S' },
        { x: 0, y: 0.5, perimeter: 0, name: 'W' }
    ];
}

// Export for Node.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { paintShape, getConstraints };
}
```

### Canvas API (MockCanvas)

**Path Commands:**
- `canvas.begin()` - Start new path
- `canvas.moveTo(x, y)` - Move to point (absolute)
- `canvas.lineTo(x, y)` - Line to point (absolute)
- `canvas.close()` - Close current path

**Shapes:**
- `canvas.rect(x, y, width, height)` - Draw rectangle

**Curves:**
- `canvas.quadraticCurveTo(cpx, cpy, x, y)` - Quadratic bezier
- `canvas.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y)` - Cubic bezier

**Rendering:**
- `canvas.fillAndStroke()` - Fill and stroke path
- `canvas.fill()` - Fill only
- `canvas.stroke()` - Stroke only

**Coordinates:**
- Absolute coordinates in shape space
- `w` and `h` are shape dimensions (typically 100x100)
- Origin (0,0) is top-left corner

---

## Example: Stacked Boxes

### Complete Implementation

```javascript
/**
 * Stacked Boxes Shape
 */

function paintShape(canvas, w, h, params) {
    const count = params.count || 3;
    const spacing = params.spacing || 0.1;

    // Calculate box dimensions
    const totalSpacing = (count - 1) * spacing * h;
    const boxHeight = (h - totalSpacing) / count;
    const boxWidth = w;

    // Draw stacked boxes
    for (let i = 0; i < count; i++) {
        const y = i * (boxHeight + spacing * h);

        canvas.begin();
        canvas.rect(0, y, boxWidth, boxHeight);
        canvas.fillAndStroke();
    }
}

function getConstraints(w, h, params) {
    const count = params.count || 3;
    const spacing = params.spacing || 0.1;

    const totalSpacing = (count - 1) * spacing * h;
    const boxHeight = (h - totalSpacing) / count;

    return [
        { x: 0.5, y: 0, perimeter: 0, name: 'N' },
        { x: 1, y: 0.5, perimeter: 0, name: 'E' },
        { x: 0.5, y: 1, perimeter: 0, name: 'S' },
        { x: 0, y: 0.5, perimeter: 0, name: 'W' },
        { x: 0.5, y: boxHeight / (2 * h), perimeter: 0, name: 'T1' }, // First box center
        { x: 0.5, y: 1 - boxHeight / (2 * h), perimeter: 0, name: 'B1' } // Last box center
    ];
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { paintShape, getConstraints };
}
```

### Usage in CSV

```csv
name,drawio.shape,drawio.shape.type,custom.count,custom.spacing
node1,custom-shapes-js/stacked-boxes.js,dynamic,3,0.1
node2,custom-shapes-js/stacked-boxes.js,dynamic,5,0.05
```

---

## Testing Dynamic Shapes

### Method 1: Direct Testing

```bash
# Create test script
cat > test-my-shape.js << 'EOF'
const ShapeExecutor = require('./src/renderers/shape-executor');
ShapeExecutor.test('custom-shapes-js/my-shape.js', { 
    param1: value1,
    param2: value2
});
EOF

# Run test
node test-my-shape.js
```

### Method 2: Generate Diagram

```bash
# Create CSV with your shape
node src/index.js -n my-shapes.csv -o output -r drawio

# Open in draw.io
open output.drawio
```

### Method 3: Use Provided Test Script

```bash
# Test stacked boxes
node test-shape-executor.js
```

---

## Implementation Details

### Code Flow

```
CSV Input (drawio.shape=*.js, drawio.shape.type=dynamic, custom.*=...)
  ↓
NodeReader.readRecordsFromCsv()
  → Extracts drawio.shape, drawio.shape.type, custom.* columns
  → Creates drawioShape: { path, type, params: {...} }
  ↓
DrawioBuilder._buildNodeStyle()
  → Checks if type === 'dynamic'
  → Calls ShapeExecutor.execute(path, 100, 100, params)
  ↓
ShapeExecutor.execute()
  → Loads JavaScript file
  → Creates MockCanvas
  → Calls paintShape(canvas, w, h, params)
  → Captures drawing commands
  → Calls getConstraints(w, h, params)
  → Converts to XML via GeometryToXml
  → Returns shape XML
  ↓
DrawioBuilder._buildNodeStyle()
  → Encodes XML as stencil
  → Extracts connection points
  → Embeds in document
  ↓
Output .drawio file with parameterized shapes
```

### Key Components

#### ShapeExecutor (`src/renderers/shape-executor.js`)
- Loads JavaScript shape files
- Executes paintShape() with parameters
- Collects constraints
- Returns generated XML

#### MockCanvas (`src/renderers/mock-canvas.js`)
- Implements canvas-like drawing API
- Captures path commands
- Tracks fill/stroke state

#### GeometryToXml (`src/renderers/geometry-to-xml.js`)
- Converts captured commands to draw.io shape XML
- Generates `<path>`, `<move>`, `<line>`, `<close>` tags
- Adds `<connections>` from constraints

---

## Connection Points (Constraints)

### Basic Setup

```javascript
function getConstraints(w, h, params) {
    return [
        { x: 0.5, y: 0, perimeter: 0, name: 'N' },     // Top
        { x: 1, y: 0.5, perimeter: 0, name: 'E' },     // Right
        { x: 0.5, y: 1, perimeter: 0, name: 'S' },     // Bottom
        { x: 0, y: 0.5, perimeter: 0, name: 'W' }      // Left
    ];
}
```

### Parameter-Dependent Anchors

```javascript
function getConstraints(w, h, params) {
    const count = params.count || 3;
    const anchors = [
        { x: 0.5, y: 0, perimeter: 0, name: 'N' },
        { x: 0.5, y: 1, perimeter: 0, name: 'S' }
    ];

    // Add anchor for each box
    for (let i = 0; i < count; i++) {
        const y = (i + 0.5) / count;
        anchors.push({
            x: 0,
            y: y,
            perimeter: 0,
            name: `L${i + 1}`  // L1, L2, L3...
        });
    }

    return anchors;
}
```

### Using in Edges

```csv
from,to,start_anchor_custom,end_anchor_custom
node1,node2,E,L2
```

Connects to the second box's left anchor point.

---

## Advanced Examples

### Star Shape

```javascript
function paintShape(canvas, w, h, params) {
    const points = params.points || 5;
    const innerRadius = params.innerRadius || 0.4;
    const outerRadius = 0.5;

    const cx = w / 2;
    const cy = h / 2;
    const size = Math.min(w, h);

    canvas.begin();

    for (let i = 0; i < points * 2; i++) {
        const angle = (Math.PI * 2 * i) / (points * 2) - Math.PI / 2;
        const radius = i % 2 === 0 ? outerRadius : innerRadius;
        const x = cx + size * radius * Math.cos(angle);
        const y = cy + size * radius * Math.sin(angle);

        if (i === 0) {
            canvas.moveTo(x, y);
        } else {
            canvas.lineTo(x, y);
        }
    }

    canvas.close();
    canvas.fillAndStroke();
}
```

**Usage:**
```csv
drawio.shape,drawio.shape.type,custom.points,custom.innerRadius
custom-shapes-js/star.js,dynamic,5,0.4
custom-shapes-js/star.js,dynamic,8,0.3
```

### Dashed Border Box

```javascript
function paintShape(canvas, w, h, params) {
    const dashLength = params.dashLength || 10;
    const gapLength = params.gapLength || 5;

    // Top edge (dashed)
    let x = 0;
    while (x < w) {
        canvas.begin();
        canvas.moveTo(x, 0);
        canvas.lineTo(Math.min(x + dashLength, w), 0);
        canvas.stroke();
        x += dashLength + gapLength;
    }

    // Similar for other edges...
    // Right, bottom, left
}
```

---

## Shape Library Organization

```
custom-shapes-js/
├── basic/
│   ├── rounded-box.js
│   ├── arrow.js
│   └── star.js
├── flowchart/
│   ├── process-box.js
│   ├── decision-diamond.js
│   └── data-store.js
└── technical/
    ├── server-stack.js
    ├── database-cylinder.js
    └── cloud-shape.js
```

**Reference in CSV:**
```csv
drawio.shape,drawio.shape.type
custom-shapes-js/flowchart/process-box.js,dynamic
custom-shapes-js/technical/server-stack.js,dynamic
```

---

## Best Practices

### 1. Always Provide Defaults

```javascript
// Good
const count = params.count || 3;
const spacing = params.spacing || 0.1;

// Bad
const count = params.count;  // Breaks if undefined
```

### 2. Validate Parameters

```javascript
const radius = Math.max(0, Math.min(params.radius || 0.1, 0.5));
const count = Math.max(1, Math.floor(params.count || 3));
```

### 3. Document Parameters

```javascript
/**
 * My Shape
 *
 * Parameters:
 *   count - Number of elements (default: 3, range: 1-10)
 *   spacing - Gap between elements (default: 0.1, range: 0-0.5)
 *   style - Visual style (default: "solid", options: "solid", "dashed")
 */
```

### 4. Use Meaningful Anchor Names

```javascript
// Good
{ x: 0.5, y: 0, name: 'TOP' }
{ x: 0.5, y: 0.25, name: 'INPUT1' }

// Less clear
{ x: 0.5, y: 0, name: 'P1' }
{ x: 0.5, y: 0.25, name: 'P2' }
```

### 5. Keep Shapes Simple

- Target: 100x100 coordinate space
- Avoid complex calculations
- Approximate curves with line segments if needed

---

## Comparison: Static vs Dynamic

| Feature | Static Shapes | Dynamic Shapes |
|---------|---------------|----------------|
| File format | XML | JavaScript |
| Parameters | ❌ No | ✅ Yes |
| Performance | Fast (read XML) | Slower (execute JS) |
| Flexibility | Fixed geometry | Generated geometry |
| Complexity | Simple | More complex |
| Use case | Fixed shapes | Parameterized shapes |

**When to use dynamic:**
- Need parameters (count, size, style)
- One shape, many variations
- Programmatic geometry

**When to use static:**
- Fixed shape (never changes)
- Simple geometry
- Performance critical

---

## Troubleshooting

### "Shape file not found"

**Cause:** Incorrect path in CSV

**Solution:**
```bash
# Check file exists
ls custom-shapes-js/my-shape.js

# Use correct relative path
drawio.shape=custom-shapes-js/my-shape.js
```

### "Shape file must export a paintShape function"

**Cause:** Missing or incorrect export

**Solution:**
```javascript
// Add at end of file
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { paintShape, getConstraints };
}
```

### Shape Renders as Rectangle

**Cause:** JavaScript error during execution

**Solution:**
```bash
# Test shape directly
node test-shape-executor.js

# Check for errors in console
```

### Wrong Geometry

**Cause:** Incorrect canvas commands or coordinates

**Solution:**
```javascript
// Debug: Print parameters
console.log('Params:', params);

// Check coordinate ranges (should be 0-w, 0-h)
console.log('Drawing at:', x, y);
```

---

## Files

### Examples
- `examples/dynamic-shapes-test-nodes.csv` - Basic dynamic shapes
- `examples/dynamic-shapes-showcase.csv` - Multiple shapes with parameters
- `examples/dynamic-shapes-with-edges-nodes.csv` - Dynamic shapes with edges
- `examples/dynamic-shapes-with-edges-edges.csv` - Edges to dynamic shapes

### Shapes
- `custom-shapes-js/stacked-boxes.js` - Parameterized stack
- `custom-shapes-js/rounded-box.js` - Variable corner radius

### Code
- `src/renderers/shape-executor.js` - Execute JavaScript shapes
- `src/renderers/mock-canvas.js` - Canvas API implementation
- `src/renderers/geometry-to-xml.js` - Convert to draw.io XML
- `src/renderers/drawio-builder.js` - Integration (type='dynamic')

### Tests
- `test-shape-executor.js` - Direct shape testing

### Documentation
- `DYNAMIC-SHAPES-WORKING.md` - This file
- `CUSTOM-ANCHORS-WORKING.md` - Custom anchor points
- `COLUMN-BASED-SHAPES-WORKING.md` - Static shapes

---

## Success Criteria: ALL MET ✅

- ✅ JavaScript shape files with paintShape() function
- ✅ MockCanvas API for capturing geometry
- ✅ GeometryToXml converter
- ✅ ShapeExecutor to run shapes with parameters
- ✅ Integration in DrawioBuilder for type='dynamic'
- ✅ Parameter extraction from custom.* columns
- ✅ Custom connection points (getConstraints)
- ✅ Automatic encoding as stencils
- ✅ Working examples (stacked-boxes, rounded-box)
- ✅ Shapes render correctly in draw.io
- ✅ Parameters affect geometry
- ✅ Works with custom anchors for edges
- ✅ Documentation complete

---

**Status:** ✅ **PRODUCTION READY**  
**Version:** 1.0  
**Phase:** 2 (Dynamic shapes)  
**Implements:** JavaScript shapes with parameters, canvas API, automatic encoding  
**Next:** More shape examples, additional canvas API methods
