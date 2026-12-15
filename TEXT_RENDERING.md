# Text Rendering Implementation

## Overview

Text rendering for boxes-and-arrows diagrams using ASCII box-drawing characters with grid padding and node padding support via spacing notation.

## Features

✅ **Spacing Notation** - Flexible padding specification in grid units, fractions, or explicit characters  
✅ **Grid Padding** - Character-based spacing zones at gridlines  
✅ **Node Padding** - Configurable per-node padding with spacing notation  
✅ **Box Drawing** - Unicode box-drawing characters for borders  
✅ **Text Labels** - Labels inside, above, and below nodes  
✅ **Style Support** - Light and heavy box styles, filled/unfilled nodes  

---

## Architecture

### Components

1. **SpacingNotationParser** (`src/geometry/spacing-notation.js`)
   - Parses three formats: grid units (`1`, `1 2:4`), explicit chars (`2c`)
   - Converts to character counts based on scale

2. **TextLayoutEngine** (`src/layout/text-layout-engine.js`)
   - Calculates character-based positions and dimensions
   - Applies grid padding formula: `pos = gridUnits × scale + floor(gridUnits) × gridPadding`
   - Handles node padding via spacing notation
   - Counts gridlines crossed by base node (without padding)

3. **TextCanvas** (`src/renderers/text-canvas.js`)
   - Sparse grid storage with directional flags
   - Layered rendering system for overlapping elements
   - Box-drawing character selection

4. **NodeRenderer** (`src/renderers/text-node-renderer.js`)
   - Renders node boundaries with box-drawing chars
   - Handles filled interiors
   - Positions labels (above, inside, below)

5. **EdgeRenderer** (`src/renderers/text-edge-renderer.js`)
   - Renders straight ASCII lines (future: curved)
   - Edge labels

6. **TextRenderer** (`src/renderers/text-renderer.js`)
   - Main renderer orchestrating layout and rendering
   - Outputs `.txt` files

---

## Configuration

### JSON Style File

```json
{
  "page": {
    "scale": {
      "position": { "x": 80, "y": 80 },
      "size": { "w": 80, "h": 80 }
    },
    "grid": {
      "padding": {
        "horizontal": 0.5,
        "vertical": 0.5
      }
    },
    "text": {
      "scale": {
        "position": { "x": 10, "y": 5 },
        "size": { "w": 10, "h": 5 }
      },
      "grid": {
        "padding": {
          "horizontal": "2c",
          "vertical": "1c"
        }
      }
    }
  }
}
```

**What it means:**

- **SVG uses**: `page.scale` (80 pixels/grid unit), `page.grid.padding` (0.5 grid units = 40 pixels)
- **Text uses**: `page.text.scale` (10 chars/grid unit), `page.text.grid.padding` (2 chars explicit)

### CSV Node File

```csv
name,x,y,width,height,padding,shape,fill,label,anchor
outer,0,0,3,2,0 2:5,rectangle,white,Outer,nw
inner,0,0,1,1,2c,rectangle,white,In,nw
box1,0,1,1,1,0,rectangle,none,A,nw
```

**Padding values:**
- `0 2:5` → 0.4 grid units → `0.4 × 10 = 4` characters (scaled)
- `2c` → 2 characters (explicit, not scaled)
- `0` → no padding

---

## Spacing Notation

Three formats for padding values:

### 1. Grid Units (scaled)
```csv
padding
1           → 1.0 × 10 = 10 chars
0.5         → 0.5 × 10 = 5 chars
```

### 2. Fractional Grid Units (scaled)
```csv
padding
1 2:4       → 1.5 × 10 = 15 chars
0 2:5       → 0.4 × 10 = 4 chars
0 3:10      → 0.3 × 10 = 3 chars
```

### 3. Explicit Characters (NOT scaled)
```csv
padding
2c          → 2 chars (always)
4c          → 4 chars (always)
```

See **SPACING_NOTATION.md** for complete documentation.

---

## Grid Padding Behavior

Grid padding creates character-width zones at gridlines that stretch nodes crossing them.

### Formula

**Position:**
```
col = x × scaleX + floor(x) × gridPaddingH
row = y × scaleY + floor(y) × gridPaddingV
```

**Dimension:**
```
width = baseWidth + (gridlinesCrossed × gridPaddingH) + nodePaddingChars
height = baseHeight + (gridlinesCrossed × gridPaddingV) + nodePaddingChars
```

### Example

**Config:**
- Position scale: `10` chars/unit
- Grid padding: `2` chars

**Nodes:**
- Node at `x=0, width=1`: position=`0`, width=`10` chars (no gridlines crossed)
- Node at `x=1, width=1`: position=`12`, width=`10` chars (gap of 2 chars from previous)
- Node at `x=0, width=2`: width=`22` chars (crosses gridline at x=1, adds 2 chars)

---

## Usage

### Generate Text Diagram

```bash
node src/index.js \
  -n examples/text-test-nodes.csv \
  -s examples/text-style.json \
  -r text \
  -o test-output/text-test
```

Output: `test-output/text-test.txt`

### Example Output

```
┌────────────┬───────────────────────────┐
│            │                           │
│            │                           │
│            │                           │
│     In     │                           │
│            │                           │
├────────┐  ┌┼───────┐  ┌────────┐       │
│        │  ││    Outer │        │       │
├───A────┼──┼┘  B    │  │   C    │       │
│        │  │        │  │        │       │
├────────┘  └────────┘  └────────┘       │
│                                        │
│                                        │
│                                        │
└────────────────────────────────────────┘
```

---

## Implementation Details

### Character-Based Layout

Unlike vector renderers (SVG, LaTeX) that use floating-point coordinates, text rendering uses discrete character positions:

1. **Input** (CSV): Grid units (e.g., `x=1.5`, `width=2`)
2. **Layout Engine**: Converts to character positions via scale + grid padding
3. **Node Renderer**: Draws box-drawing characters at integer positions
4. **Output**: `.txt` file with ASCII art

### Grid Padding Integration

The text layout engine:
1. Calculates node position in grid units
2. Counts how many gridlines the **base node** crosses (without padding)
3. Adds grid padding characters for each crossed gridline
4. Adds node padding characters (from spacing notation)
5. Final dimension = base + grid padding + node padding

### Padding Already Included

**Important:** The TextLayoutEngine calculates final dimensions including padding. The NodeRenderer's `_getEffectiveDimensions()` method does NOT add padding again - it just returns node.width/height as-is.

This differs from other renderers where padding might be applied during rendering.

---

## Files

**Core Implementation:**
- `src/geometry/spacing-notation.js` - Spacing notation parser
- `src/layout/text-layout-engine.js` - Character-based layout
- `src/renderers/text-renderer.js` - Main text renderer
- `src/renderers/text-canvas.js` - Canvas/grid storage
- `src/renderers/text-node-renderer.js` - Node rendering
- `src/renderers/text-edge-renderer.js` - Edge rendering
- `src/styles/style-handler.js` - `getTextConfig()` method added

**Configuration:**
- `examples/text-style.json` - Text rendering configuration
- `examples/text-test-nodes.csv` - Test nodes with padding

**Documentation:**
- `SPACING_NOTATION.md` - Complete spacing notation reference
- `TEXT_RENDERING.md` - This file

**Tests:**
- `test-spacing-notation.js` - Spacing notation parser tests

---

## Comparison with SVG Rendering

| Aspect | SVG Renderer | Text Renderer |
|--------|--------------|---------------|
| **Coordinates** | Floating-point pixels | Integer character positions |
| **Scale** | 80 pixels/unit | 10 chars/unit |
| **Grid Padding** | 0.5 units = 40px | 2 chars explicit |
| **Node Padding** | Scaled to pixels | Spacing notation → chars |
| **Output** | `.svg` file | `.txt` file |
| **Borders** | SVG rectangles | Box-drawing characters |
| **Labels** | SVG text elements | Character grid |

**Same CSV works for both!** The spacing notation and grid padding system ensure consistent layout across renderers.

---

## Future Enhancements

- **Curved edges** in ASCII (similar to SVG waypoint system)
- **Dashed borders** using box-drawing dash characters
- **Color support** via ANSI escape codes (terminal output)
- **More shapes** (ellipses, diamonds with ASCII approximation)
- **Text wrapping** for long labels
- **Alignment options** for labels

---

## Testing

```bash
# Test spacing notation parser
node test-spacing-notation.js

# Test text rendering
node src/index.js \
  -n examples/text-test-nodes.csv \
  -s examples/text-style.json \
  -r text \
  -o test-output/text-test

# View output
cat test-output/text-test.txt
```

---

## Summary

Text rendering successfully implemented with:

1. ✅ Spacing notation parser (grid units, fractions, explicit chars)
2. ✅ Text layout engine with grid padding support
3. ✅ Character-based coordinate system
4. ✅ Box-drawing character rendering
5. ✅ Node padding via spacing notation
6. ✅ Grid padding zones at gridlines
7. ✅ Style configuration via JSON
8. ✅ Same CSV files work for SVG and text rendering

The system maintains consistency with the SVG renderer while adapting to the discrete nature of character-based rendering.
