# Text Rendering Examples

Generated text/ASCII diagrams demonstrating the character-based rendering system.

## Configuration

All examples use `examples/text-style.json`:
- **Position scale**: 10 chars/unit (x), 5 lines/unit (y)
- **Size scale**: 10 chars/unit (width), 5 lines/unit (height)
- **Grid padding**: 2 characters (horizontal), 1 line (vertical)

---

## Example 1: Simple Flow

**File**: `test-output/text-flow-simple.txt`

```bash
node src/index.js \
  -n examples/flow-simple-nodes.csv \
  -s examples/text-style.json \
  -r text \
  -o test-output/text-flow-simple
```

**Features**:
- Horizontal workflow layout
- Vertical branching (Decision → End Yes/No)
- Grid padding visible between sequential steps
- Each box: 10 chars × 5 lines (1 grid unit)

---

## Example 2: Data Flow Pipeline

**File**: `test-output/text-data-flow.txt`

```bash
node src/index.js \
  -n examples/data-flow-nodes.csv \
  -s examples/text-style.json \
  -r text \
  -o test-output/text-data-flow
```

**Features**:
- 7 nodes in 3-column layout
- Pipeline: Sources → Ingest → Transform → Validate/Enrich → Warehouse
- Demonstrates grid padding across multiple rows
- Mixed node sizes and positions

---

## Example 3: Microservice Architecture

**File**: `test-output/text-microservice-flow.txt`

```bash
node src/index.js \
  -n examples/microservice-flow-nodes.csv \
  -s examples/text-style.json \
  -r text \
  -o test-output/text-microservice-flow
```

**Features**:
- **Nested containers** with varying border styles
- **4 nesting levels**:
  1. UI Layer (Frontend Service)
  2. Backend Service (API, Logic, DB Access)
  3. PostgreSQL database container
  4. Cache (standalone)
- **Heavy borders** (┏━━┓) for containers with `stroke-width >= 3`
- **Light borders** (┌──┐) for regular nodes
- **Node padding** creates space inside containers

**Padding values**:
- UI Layer: `0.3` units = 3 chars
- Backend Service: `0.2` units = 2 chars
- Sub-components: `0.1` units = 1 char
- PostgreSQL: `0.2` units = 2 chars

---

## Example 4: Complex Nested Infrastructure

**File**: `test-output/text-complex-nested.txt`

```bash
node src/index.js \
  -n examples/complex-nested-1.csv \
  -s examples/text-style.json \
  -r text \
  -o test-output/text-complex-nested
```

**Features**:
- **Deep nesting** (4 levels): Cloud → Regions → VPCs → Subnets
- **Matryoshka nesting** with decreasing padding:
  - Cloud Platform: `0.4` units (0 2:5) = 4 chars
  - Regions (West/East): `0.3` units (0 3:10) = 3 chars
  - VPCs: `0.2` units (1:5) = 2 chars
  - Subnets: `0.1` units (1:10) = 1 char
- **Heavy borders** for major infrastructure
- **Grid padding** stretches boxes crossing gridlines
- **23 nodes** total with complex spatial relationships

**Demonstrates**:
- Fractional spacing notation (`0 2:5`, `0 3:10`)
- Multi-level containment hierarchy
- Heavy vs light border styles
- Grid padding adding width to spanning containers

---

## Demonstration Examples

### Grid Padding Demo

**File**: `test-output/spacing-demo.txt`

```bash
node src/index.js \
  -n examples/text-spacing-demo.csv \
  -s examples/text-style.json \
  -r text \
  -o test-output/spacing-demo
```

**Shows**:
- Row 1: Three 1-unit boxes with 2-char gaps (grid padding)
- Row 2: 2-unit wide box crossing gridline (gets +2 chars width)
- Row 3: Three boxes with node padding (`0 1:5` = 2 chars each)

### Padding Types Demo

**File**: `test-output/demo.txt`

```bash
node src/index.js \
  -n examples/text-demo-nodes.csv \
  -s examples/text-style.json \
  -r text \
  -o test-output/demo
```

**Shows**:
- Standalone boxes with different padding values
- Proper nesting with manual offset (5.4 = 5 + 0.4 padding offset)
- Comparison of grid units vs explicit characters

---

## Key Features Demonstrated

### ✅ Grid Padding
- 2-character gaps between boxes at different grid units
- Automatically adds to width when boxes cross gridlines
- Formula: `width = base + (gridlinesCrossed × gridPadding)`

### ✅ Node Padding (Spacing Notation)
Three formats working:
1. **Grid units**: `0.5` → 5 chars @ scale=10
2. **Fractional**: `0 2:5` → 0.4 units → 4 chars
3. **Explicit**: `2c` → 2 chars (not scaled)

### ✅ Box Drawing Characters
- **Light borders**: `─ │ ┌ ┐ └ ┘ ├ ┤ ┬ ┴ ┼`
- **Heavy borders**: `━ ┃ ┏ ┓ ┗ ┛ ┣ ┫ ┳ ┻ ╋`
- Determined by `stroke-width` (≥3 = heavy)

### ✅ Nesting
- Manual offset required (same as SVG)
- Parent padding does NOT auto-nest children
- Offset by padding amount to position inside

### ✅ Filled Nodes
- Interior flags cleared
- Border flags remain
- Labels render on top

### ✅ Labels
- Centered horizontally in box content area
- Accounts for 1-char border on each side
- Vertically centered (middle row)

---

## Comparison with SVG

| Aspect | SVG | Text |
|--------|-----|------|
| **Coordinates** | Floating-point pixels | Integer character positions |
| **1 grid unit** | 80 pixels | 10 characters |
| **Grid padding** | 0.5 units = 40px | 2 characters |
| **Node padding** | Scaled to pixels | Spacing notation → chars |
| **Borders** | SVG stroke | Box-drawing characters |
| **Output** | `.svg` file | `.txt` file |

**Same CSV files work for both renderers!**

---

## File Locations

**Generated text outputs**:
- `test-output/text-flow-simple.txt`
- `test-output/text-data-flow.txt`
- `test-output/text-microservice-flow.txt`
- `test-output/text-complex-nested.txt`
- `test-output/spacing-demo.txt`
- `test-output/demo.txt`

**Input CSV files**:
- `examples/flow-simple-nodes.csv`
- `examples/data-flow-nodes.csv`
- `examples/microservice-flow-nodes.csv`
- `examples/complex-nested-1.csv`
- `examples/text-spacing-demo.csv`
- `examples/text-demo-nodes.csv`

**Configuration**:
- `examples/text-style.json`

**Documentation**:
- `TEXT_RENDERING.md` - Implementation details
- `SPACING_NOTATION.md` - Spacing notation reference
- `TEXT_EXAMPLES.md` - This file

---

## Usage

### Generate All Text Examples

```bash
# Simple flow
node src/index.js -n examples/flow-simple-nodes.csv \
  -s examples/text-style.json -r text -o test-output/text-flow-simple

# Data flow pipeline
node src/index.js -n examples/data-flow-nodes.csv \
  -s examples/text-style.json -r text -o test-output/text-data-flow

# Microservice architecture
node src/index.js -n examples/microservice-flow-nodes.csv \
  -s examples/text-style.json -r text -o test-output/text-microservice-flow

# Complex nested infrastructure
node src/index.js -n examples/complex-nested-1.csv \
  -s examples/text-style.json -r text -o test-output/text-complex-nested

# Grid padding demo
node src/index.js -n examples/text-spacing-demo.csv \
  -s examples/text-style.json -r text -o test-output/spacing-demo

# Padding types demo
node src/index.js -n examples/text-demo-nodes.csv \
  -s examples/text-style.json -r text -o test-output/demo
```

### View Any Example

```bash
cat test-output/text-flow-simple.txt
cat test-output/text-complex-nested.txt
# etc.
```

---

## Summary

Text rendering successfully generates ASCII diagrams with:
- ✅ Discrete character-based positioning
- ✅ Grid padding zones at gridlines
- ✅ Node padding via spacing notation
- ✅ Unicode box-drawing characters
- ✅ Heavy/light border styles
- ✅ Nested container support
- ✅ Label rendering
- ✅ Filled/unfilled nodes
- ✅ Same CSV files as SVG renderer

All examples demonstrate that the text rendering system maintains consistent spatial relationships with the SVG renderer while adapting to the discrete nature of character-based output.
