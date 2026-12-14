# Custom Shape Connection Points

**How to connect edges to specific points on custom shapes**

---

## Overview

Custom shapes define connection points (constraints) where edges can attach. These can be referenced by **name**, **index**, or **coordinates**.

## Connection Point Definition

In shape XML:

```xml
<connections>
  <constraint x="0.5" y="0" perimeter="0" name="N"/>
  <constraint x="1" y="0.5" perimeter="0" name="E"/>
  <constraint x="0.5" y="1" perimeter="0" name="S"/>
  <constraint x="0" y="0.5" perimeter="0" name="W"/>
</connections>
```

Each constraint has:
- **Position**: `x`, `y` (0-1 normalized, relative to shape bounds)
- **Name**: Optional identifier (e.g., "N", "E", "S", "W")
- **Index**: Implicit order (0, 1, 2, 3...)

---

## Referencing Connection Points

### Method 1: By Name ✅ (Recommended)

**CSV columns:**
- `start_anchor_custom` - Source connection point name
- `end_anchor_custom` - Target connection point name

**Example:**
```csv
from,to,start_anchor_custom,end_anchor_custom
api,db,E,W
db,service,S,N
```

**Meaning:**
- Connect from api's **East** point to db's **West** point
- Connect from db's **South** point to service's **North** point

**Available names per shape:**

| Shape | Names | Description |
|-------|-------|-------------|
| Cross | N, E, S, W | Cardinal directions (4 points) |
| Triangle | N, S, SW, SE | Top, bottom, corners (4 points) |
| Hexagon | N, NE, SE, S, SW, NW | All 6 vertices |
| Diamond | N, E, S, W | Cardinal directions (4 points) |
| Octagon | N, NE, E, SE, S, SW, W, NW | All 8 vertices |

### Method 2: By Index

**CSV columns:**
- `start_anchor_index` - Source connection point index (0-based)
- `end_anchor_index` - Target connection point index (0-based)

**Example:**
```csv
from,to,start_anchor_index,end_anchor_index
api,db,1,3
```

**Meaning:**
- Connect from api's constraint[1] (second point) to db's constraint[3] (fourth point)

**Index mapping for Cross:**
- 0 = N (0.5, 0)
- 1 = E (1, 0.5)
- 2 = S (0.5, 1)
- 3 = W (0, 0.5)

### Method 3: By Coordinates

**CSV columns:**
- `start_anchor_coords` - Source coordinates "x,y"
- `end_anchor_coords` - Target coordinates "x,y"

**Example:**
```csv
from,to,start_anchor_coords,end_anchor_coords
api,db,"1,0.5","0,0.5"
```

**Meaning:**
- Connect from (1, 0.5) on api to (0, 0.5) on db
- Coordinates are 0-1 normalized relative to shape

---

## Column Priority

**For start anchor:**
1. `start_anchor_custom` (name) - **Highest priority**
2. `start_anchor_index` (index)
3. `start_anchor_coords` (coordinates)
4. `start_anchor` (standard - e.g., "right", "left")
5. Auto-calculate (draw.io default)

**For end anchor:**
1. `end_anchor_custom` (name) - **Highest priority**
2. `end_anchor_index` (index)
3. `end_anchor_coords` (coordinates)
4. `end_anchor` (standard)
5. Auto-calculate

---

## Complete CSV Example

```csv
from,to,label,start_anchor_custom,end_anchor_custom
api,db,HTTP Request,E,W
db,cache,Read,S,N
cache,api,Response,W,E
service,db,Query,N,S
```

**Visual:**
```
     [api]---E→W---[db]
       ↑            ↓
       E            S
       ↑            ↓
       W←E---[cache]
```

---

## Implementation

### EdgeReader Changes

Extract custom anchor columns:

```javascript
// src/io/readers/edge-reader.js

static processEdgeRecord(record) {
  const edge = {
    // ... existing fields ...
    
    // Custom shape anchors (names)
    start_anchor_custom: record.start_anchor_custom,
    end_anchor_custom: record.end_anchor_custom,
    
    // Index-based anchors
    start_anchor_index: record.start_anchor_index !== undefined 
      ? parseInt(record.start_anchor_index) 
      : undefined,
    end_anchor_index: record.end_anchor_index !== undefined 
      ? parseInt(record.end_anchor_index) 
      : undefined,
    
    // Coordinate-based anchors
    start_anchor_coords: record.start_anchor_coords,
    end_anchor_coords: record.end_anchor_coords
  };
  
  return edge;
}
```

### DrawioBuilder Changes

Resolve anchor to draw.io exitX/exitY, entryX/entryY:

```javascript
// src/renderers/drawio-builder.js

_buildEdgeStyle(edge) {
  const style = { /* ... */ };
  
  // Resolve custom anchors
  if (edge.start_anchor_custom || edge.start_anchor_index !== undefined || edge.start_anchor_coords) {
    const sourceNode = this.getNode(edge.from);
    const coords = this._resolveCustomAnchor(
      sourceNode,
      edge.start_anchor_custom,
      edge.start_anchor_index,
      edge.start_anchor_coords
    );
    
    if (coords) {
      style.exitX = coords.x;
      style.exitY = coords.y;
      style.exitPerimeter = 0; // Use exact point, not perimeter
    }
  }
  
  if (edge.end_anchor_custom || edge.end_anchor_index !== undefined || edge.end_anchor_coords) {
    const targetNode = this.getNode(edge.to);
    const coords = this._resolveCustomAnchor(
      targetNode,
      edge.end_anchor_custom,
      edge.end_anchor_index,
      edge.end_anchor_coords
    );
    
    if (coords) {
      style.entryX = coords.x;
      style.entryY = coords.y;
      style.entryPerimeter = 0;
    }
  }
  
  return style;
}

_resolveCustomAnchor(node, name, index, coords) {
  // Priority: name > index > coords
  
  if (name && node.drawioShape) {
    // Look up by name in shape's connections
    return this._getAnchorByName(node.drawioShape.path, name);
  }
  
  if (index !== undefined && node.drawioShape) {
    // Look up by index
    return this._getAnchorByIndex(node.drawioShape.path, index);
  }
  
  if (coords) {
    // Parse "x,y" string
    const [x, y] = coords.split(',').map(v => parseFloat(v.trim()));
    return { x, y };
  }
  
  return null;
}

_getAnchorByName(shapePath, name) {
  // Parse shape XML and find constraint with matching name
  const fs = require('fs');
  const xml = fs.readFileSync(shapePath, 'utf-8');
  
  // Extract constraint with name="..."
  const regex = new RegExp(`<constraint[^>]*name="${name}"[^>]*>`);
  const match = xml.match(regex);
  
  if (match) {
    const xMatch = match[0].match(/x="([^"]+)"/);
    const yMatch = match[0].match(/y="([^"]+)"/);
    
    if (xMatch && yMatch) {
      return {
        x: parseFloat(xMatch[1]),
        y: parseFloat(yMatch[1])
      };
    }
  }
  
  return null;
}

_getAnchorByIndex(shapePath, index) {
  // Parse shape XML and get nth constraint
  const fs = require('fs');
  const xml = fs.readFileSync(shapePath, 'utf-8');
  
  // Extract all constraints
  const regex = /<constraint[^>]*>/g;
  const matches = [...xml.matchAll(regex)];
  
  if (matches[index]) {
    const constraint = matches[index][0];
    const xMatch = constraint.match(/x="([^"]+)"/);
    const yMatch = constraint.match(/y="([^"]+)"/);
    
    if (xMatch && yMatch) {
      return {
        x: parseFloat(xMatch[1]),
        y: parseFloat(yMatch[1])
      };
    }
  }
  
  return null;
}
```

---

## Shape Connection Point Reference

### Cross Shape

```xml
<constraint x="0.5" y="0" perimeter="0" name="N"/>    <!-- Index 0 -->
<constraint x="1" y="0.5" perimeter="0" name="E"/>    <!-- Index 1 -->
<constraint x="0.5" y="1" perimeter="0" name="S"/>    <!-- Index 2 -->
<constraint x="0" y="0.5" perimeter="0" name="W"/>    <!-- Index 3 -->
```

**Visual:**
```
      N (0.5,0)
      |
W-----+-----E
(0,0.5)   (1,0.5)
      |
      S (0.5,1)
```

### Hexagon Shape

```xml
<constraint x="0.5" y="0" perimeter="0" name="N"/>     <!-- Index 0 -->
<constraint x="0.93" y="0.25" perimeter="0" name="NE"/> <!-- Index 1 -->
<constraint x="0.93" y="0.75" perimeter="0" name="SE"/> <!-- Index 2 -->
<constraint x="0.5" y="1" perimeter="0" name="S"/>     <!-- Index 3 -->
<constraint x="0.07" y="0.75" perimeter="0" name="SW"/> <!-- Index 4 -->
<constraint x="0.07" y="0.25" perimeter="0" name="NW"/> <!-- Index 5 -->
```

**Visual:**
```
        N
       / \
     NW   NE
     |     |
     SW   SE
       \ /
        S
```

### Triangle Shape

```xml
<constraint x="0.5" y="0" perimeter="0" name="N"/>     <!-- Index 0 -->
<constraint x="0" y="1" perimeter="0" name="SW"/>      <!-- Index 1 -->
<constraint x="1" y="1" perimeter="0" name="SE"/>      <!-- Index 2 -->
<constraint x="0.5" y="1" perimeter="0" name="S"/>     <!-- Index 3 -->
```

**Visual:**
```
      N
     / \
    /   \
   SW---S---SE
```

---

## Full Example with Edges

### nodes.csv
```csv
name,label,drawio.shape,drawio.shape.type,x,y,w,h,fillColor
api,API,custom-shapes-xml/cross.xml,static,100,100,100,100,#dae8fc
db,Database,custom-shapes-xml/hexagon.xml,static,300,100,100,100,#d5e8d4
cache,Cache,custom-shapes-xml/diamond.xml,static,200,250,100,100,#fff2cc
```

### edges.csv
```csv
from,to,label,start_anchor_custom,end_anchor_custom
api,db,Query,E,W
db,cache,Write,S,N
cache,api,Response,W,W
```

**Result:**
- api (cross) **East** → db (hexagon) **West**
- db (hexagon) **South** → cache (diamond) **North**
- cache (diamond) **West** → api (cross) **West**

---

## Benefits

✅ **Named anchors** - Semantic (N/E/S/W vs 0/1/2/3)  
✅ **Shape-agnostic** - Same name works across shapes  
✅ **Readable CSVs** - "E" > "1" > "1,0.5"  
✅ **Fallback chain** - Name → Index → Coords → Standard  

---

## Status

- 📋 **Specification** - Complete (this document)
- 🚧 **Implementation** - Next step
- 📋 **Testing** - Pending

---

## Next Steps

1. Implement `_resolveCustomAnchor()` in DrawioBuilder
2. Update EdgeReader to extract anchor columns
3. Test with cross, hexagon, diamond shapes
4. Document working examples

---

**Recommendation:** Start with **name-based** anchors (`start_anchor_custom`, `end_anchor_custom`) - most readable and shape-agnostic!
