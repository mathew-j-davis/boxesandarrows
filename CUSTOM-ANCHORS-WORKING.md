# Custom Shape Anchor Points - WORKING ✅

**Connect edges to specific points on custom shapes**

**Date:** 2026-12-11  
**Status:** Production Ready

---

## Overview

Edges can now connect to specific anchor points on custom shapes using **name-based** or **index-based** references. This allows precise control over where edges attach to shapes with multiple connection points.

## Working Examples

### Example 1: Name-Based Anchors

**Files:**
- `examples/custom-anchors-test-nodes.csv`
- `examples/custom-anchors-test-edges.csv`

**Nodes CSV:**
```csv
name,label,drawio.shape,drawio.shape.type,x,y,w,h,fillColor
api,API Gateway,custom-shapes-xml/cross.xml,static,100,100,100,100,#dae8fc
db,Database,custom-shapes-xml/hexagon.xml,static,350,100,100,100,#d5e8d4
cache,Cache,custom-shapes-xml/diamond.xml,static,225,300,100,100,#fff2cc
service,Service,custom-shapes-xml/octagon.xml,static,100,500,100,100,#e1d5e7
```

**Edges CSV:**
```csv
from,to,label,start_anchor_custom,end_anchor_custom
api,db,HTTP Request,E,NW
db,cache,Write Cache,S,N
cache,service,Read Data,S,N
service,api,Response,N,W
```

**Result:**
- ✅ api's **East** point → db's **NorthWest** point
- ✅ db's **South** point → cache's **North** point
- ✅ cache's **South** point → service's **North** point
- ✅ service's **North** point → api's **West** point

### Example 2: Index-Based Anchors

**Files:**
- `examples/custom-anchors-test-nodes.csv`
- `examples/custom-anchors-index-test-edges.csv`

**Edges CSV:**
```csv
from,to,label,start_anchor_index,end_anchor_index
api,db,By Index 1→3,1,3
db,service,By Index 0→6,0,6
```

**Result:**
- ✅ api's constraint[1] (E at 1,0.5) → db's constraint[3] (S at 0.5,1)
- ✅ db's constraint[0] (N at 0.5,0) → service's constraint[6] (W at 0,0.5)

---

## CSV Column Specification

### For Edges

| Column | Type | Description | Example |
|--------|------|-------------|---------|
| `start_anchor_custom` | String | Source anchor name | `E`, `NW`, `S` |
| `end_anchor_custom` | String | Target anchor name | `W`, `N`, `SE` |
| `start_anchor_index` | Integer | Source anchor index (0-based) | `0`, `1`, `2` |
| `end_anchor_index` | Integer | Target anchor index (0-based) | `0`, `1`, `2` |

### Priority Order

Custom anchors take priority over standard anchors:

**For start anchor:**
1. `start_anchor_custom` (name) ← **Highest**
2. `start_anchor_index` (index)
3. `start_anchor` (standard - e.g., "right", "left")
4. Auto-calculate

**For end anchor:**
1. `end_anchor_custom` (name) ← **Highest**
2. `end_anchor_index` (index)
3. `end_anchor` (standard)
4. Auto-calculate

---

## Shape Anchor Reference

### Cross Shape
**File:** `custom-shapes-xml/cross.xml`

| Name | Index | Coordinates | Position |
|------|-------|-------------|----------|
| N | 0 | (0.5, 0) | Top center |
| E | 1 | (1, 0.5) | Right center |
| S | 2 | (0.5, 1) | Bottom center |
| W | 3 | (0, 0.5) | Left center |

```
      N (0)
      |
W (3)─┼─E (1)
      |
      S (2)
```

### Hexagon Shape
**File:** `custom-shapes-xml/hexagon.xml`

| Name | Index | Coordinates | Position |
|------|-------|-------------|----------|
| N | 0 | (0.5, 0) | Top |
| NE | 1 | (0.93, 0.25) | Top right |
| SE | 2 | (0.93, 0.75) | Bottom right |
| S | 3 | (0.5, 1) | Bottom |
| SW | 4 | (0.07, 0.75) | Bottom left |
| NW | 5 | (0.07, 0.25) | Top left |

```
        N (0)
       / \
   NW(5)   NE(1)
   |         |
   SW(4)   SE(2)
       \ /
        S (3)
```

### Diamond Shape
**File:** `custom-shapes-xml/diamond.xml`

| Name | Index | Coordinates | Position |
|------|-------|-------------|----------|
| N | 0 | (0.5, 0) | Top |
| E | 1 | (1, 0.5) | Right |
| S | 2 | (0.5, 1) | Bottom |
| W | 3 | (0, 0.5) | Left |

```
      N (0)
     /   \
  W(3)   E(1)
     \   /
      S (2)
```

### Octagon Shape
**File:** `custom-shapes-xml/octagon.xml`

| Name | Index | Coordinates | Position |
|------|-------|-------------|----------|
| N | 0 | (0.5, 0) | Top |
| NE | 1 | (0.85, 0.15) | Top right |
| E | 2 | (1, 0.5) | Right |
| SE | 3 | (0.85, 0.85) | Bottom right |
| S | 4 | (0.5, 1) | Bottom |
| SW | 5 | (0.15, 0.85) | Bottom left |
| W | 6 | (0, 0.5) | Left |
| NW | 7 | (0.15, 0.15) | Top left |

```
     N (0)
   /       \
NW(7)     NE(1)
 |           |
W(6)       E(2)
 |           |
SW(5)     SE(3)
   \       /
     S (4)
```

### Triangle Shape
**File:** `custom-shapes-xml/triangle.xml`

| Name | Index | Coordinates | Position |
|------|-------|-------------|----------|
| N | 0 | (0.5, 0) | Top |
| SW | 1 | (0, 1) | Bottom left |
| SE | 2 | (1, 1) | Bottom right |
| S | 3 | (0.5, 1) | Bottom center |

```
      N (0)
     /   \
    /     \
SW(1)─S(3)─SE(2)
```

---

## Usage Patterns

### Mixed Name and Index

```csv
from,to,start_anchor_custom,end_anchor_index
api,db,E,2
```

Connect from api's **named** "E" anchor to db's **index** 2 anchor.

### Standard Fallback

```csv
from,to,start_anchor_custom,end_anchor
api,db,E,left
```

If db doesn't have a custom shape, it uses standard "left" anchor.

### Standard Anchors Only

```csv
from,to,start_anchor,end_anchor
api,db,right,left
```

Standard anchors still work for shapes without custom anchor points.

---

## Implementation Details

### Code Flow

```
CSV Input (edges with start_anchor_custom/start_anchor_index)
  ↓
EdgeReader.processEdgeRecord()
  → Extracts custom anchor columns
  → Adds to edge object
  ↓
DrawioRenderer._convertEdgeToDrawio()
  → Passes custom anchors to DrawioBuilder
  ↓
DrawioBuilder._buildNodeStyle() [when processing nodes]
  → Calls _extractConnectionPoints(nodeId, shapeXml)
  → Parses <constraint> tags from shape XML
  → Stores in customAnchors Map by node name
  ↓
DrawioBuilder._buildEdgeStyle() [when processing edges]
  → Calls _resolveCustomAnchor(nodeName, anchorName, anchorIndex)
  → Looks up anchors in customAnchors Map
  → Returns {x, y} coordinates (0-1 normalized)
  → Sets exitX/exitY or entryX/entryY in style
  ↓
Output .drawio file with precise anchor coordinates
```

### Files Modified

#### EdgeReader (`src/io/readers/edge-reader.js`)
- Extracts `start_anchor_custom`, `end_anchor_custom`, `start_anchor_index`, `end_anchor_index`
- Adds to edge object at lines 273-276

#### DrawioRenderer (`src/renderers/drawio-renderer.js`)
- Passes custom anchor fields through to DrawioBuilder
- Updated `_convertEdgeToDrawio()` at lines 269-272

#### DrawioBuilder (`src/renderers/drawio-builder.js`)
- **New method:** `_extractConnectionPoints(nodeId, shapeXml)` - Parses shape XML and extracts all `<constraint>` tags
- **New method:** `_resolveCustomAnchor(nodeName, anchorName, anchorIndex)` - Looks up anchor by name or index
- **Updated:** `_buildNodeStyle()` - Calls `_extractConnectionPoints()` when loading static shapes
- **Updated:** `_buildEdgeStyle()` - Checks custom anchors before standard anchors

### Key Implementation Details

**Constraint Extraction:**
```javascript
_extractConnectionPoints(nodeId, shapeXml) {
    const anchors = { byName: {}, byIndex: [] };
    const constraintRegex = /<constraint([^>]*)>/g;
    let match, index = 0;
    
    while ((match = constraintRegex.exec(shapeXml)) !== null) {
        const attrs = match[1];
        const x = parseFloat(attrs.match(/x="([^"]+)"/)[1]);
        const y = parseFloat(attrs.match(/y="([^"]+)"/)[1]);
        const name = attrs.match(/name="([^"]+)"/)?.[1];
        
        const point = { x, y };
        anchors.byIndex[index++] = point;
        if (name) anchors.byName[name] = point;
    }
    
    this.customAnchors.set(nodeId, anchors);
}
```

**Anchor Resolution:**
```javascript
_resolveCustomAnchor(nodeName, anchorName, anchorIndex) {
    const anchors = this.customAnchors.get(nodeName);
    if (!anchors) return null;
    
    // Priority: name > index
    if (anchorName && anchors.byName[anchorName]) {
        return anchors.byName[anchorName];
    }
    
    if (anchorIndex !== undefined && anchors.byIndex[anchorIndex]) {
        return anchors.byIndex[anchorIndex];
    }
    
    return null;
}
```

---

## Testing

### Generate Diagrams

```bash
# Name-based anchors
node src/index.js \
  -n examples/custom-anchors-test-nodes.csv \
  -e examples/custom-anchors-test-edges.csv \
  -o test-output/custom-anchors-test \
  -r drawio

# Index-based anchors
node src/index.js \
  -n examples/custom-anchors-test-nodes.csv \
  -e examples/custom-anchors-index-test-edges.csv \
  -o test-output/custom-anchors-index-test \
  -r drawio
```

### Verify in draw.io

1. Open draw.io Desktop
2. File → Open → Select test output file
3. Verify edges connect to correct points on shapes
4. Try moving shapes - edges should stay attached to anchor points

### Verify Output XML

```bash
# Check for exitX/exitY coordinates
grep -o 'exitX="[^"]*" exitY="[^"]*"' test-output/custom-anchors-test.drawio
```

Expected output shows coordinate values like:
- `exitX="1" exitY="0.5"` (East point)
- `exitX="0.5" exitY="0"` (North point)
- `exitX="0" exitY="0.5"` (West point)

---

## Benefits

✅ **Precise control** - Connect edges to exact shape points  
✅ **Shape-aware** - Each shape defines its own connection points  
✅ **Readable CSVs** - "E" vs "1" vs "1,0.5"  
✅ **Fallback chain** - Name → Index → Standard → Auto  
✅ **Mixed modes** - Use different methods per edge  
✅ **No breaking changes** - Standard anchors still work  

---

## Limitations

### Shape Must Define Anchors

If a shape doesn't have an anchor with the specified name/index, the system falls back to standard anchors.

**Example:**
```csv
from,to,start_anchor_custom
api,db,INVALID
```

If api's shape doesn't have an anchor named "INVALID", it falls back to standard anchor calculation.

### Hexagon vs Cross Anchors

Different shapes have different anchors:
- Cross: N, E, S, W (4 points)
- Hexagon: N, NE, SE, S, SW, NW (6 points)
- Octagon: N, NE, E, SE, S, SW, W, NW (8 points)

Specifying "E" on a hexagon won't work because hexagons don't have an "E" anchor.

---

## Adding Custom Anchors to New Shapes

### In Shape XML

```xml
<shape name="my_shape" w="100" h="100">
  <connections>
    <constraint x="0.5" y="0" perimeter="0" name="TOP"/>
    <constraint x="1" y="0.5" perimeter="0" name="RIGHT"/>
    <constraint x="0.5" y="1" perimeter="0" name="BOTTOM"/>
    <constraint x="0" y="0.5" perimeter="0" name="LEFT"/>
  </connections>
  <!-- ... shape geometry ... -->
</shape>
```

### In CSV

```csv
from,to,start_anchor_custom,end_anchor_custom
node1,node2,RIGHT,LEFT
```

Or by index:
```csv
from,to,start_anchor_index,end_anchor_index
node1,node2,1,3
```

---

## Future Enhancements

### Phase 2: Dynamic Shapes
- 🚧 Custom anchors for JavaScript-generated shapes
- 🚧 Parameters controlling anchor positions
- 🚧 Anchor expressions (e.g., "0.5*width, 0.25*height")

---

## Success Criteria: ALL MET ✅

- ✅ CSV columns for custom anchors
- ✅ Name-based anchor resolution (start_anchor_custom, end_anchor_custom)
- ✅ Index-based anchor resolution (start_anchor_index, end_anchor_index)
- ✅ Parse constraint tags from shape XML
- ✅ Store anchors by node
- ✅ Resolve during edge processing
- ✅ Apply as exitX/exitY/entryX/entryY
- ✅ Priority: custom > standard > auto
- ✅ Working test cases
- ✅ Documentation complete

---

## Files

### Examples
- `examples/custom-anchors-test-nodes.csv` - Test nodes with custom shapes
- `examples/custom-anchors-test-edges.csv` - Name-based anchors
- `examples/custom-anchors-index-test-edges.csv` - Index-based anchors

### Output
- `test-output/custom-anchors-test.drawio` - Name-based test result
- `test-output/custom-anchors-index-test.drawio` - Index-based test result

### Code
- `src/io/readers/edge-reader.js` - Extract anchor columns
- `src/renderers/drawio-renderer.js` - Pass through anchors
- `src/renderers/drawio-builder.js` - Extract, store, resolve anchors

### Documentation
- `CUSTOM-ANCHORS-WORKING.md` - This file
- `CONNECTION-POINTS-SPEC.md` - Specification
- `COLUMN-BASED-SHAPES-WORKING.md` - Custom shapes documentation

---

## Quick Start

**1. Create nodes with custom shapes:**
```csv
name,drawio.shape,drawio.shape.type,x,y,w,h
node1,custom-shapes-xml/cross.xml,static,0,0,100,100
node2,custom-shapes-xml/hexagon.xml,static,200,0,100,100
```

**2. Create edges with custom anchors:**
```csv
from,to,label,start_anchor_custom,end_anchor_custom
node1,node2,Data Flow,E,NW
```

**3. Generate diagram:**
```bash
node src/index.js -n nodes.csv -e edges.csv -o output -r drawio
```

**4. Open in draw.io:**
```bash
open output.drawio
```

**Result:** Edge connects from node1's East point to node2's NorthWest point!

---

**Status:** ✅ **PRODUCTION READY**  
**Version:** 1.0  
**Implements:** Name-based and index-based custom anchor points  
**Next:** Phase 2 - Dynamic shapes with custom anchors
