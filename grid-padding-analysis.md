# Grid Padding Analysis for spaced-nesting.csv

## Input Data

From `examples/spaced-nesting.csv` (all with NW anchor, so x = left edge):

| Node | x | width | padding |
|------|---|-------|---------|
| backend_container | 1.0 | 7.0 | 0.6 |
| db_container | 1.0 | 2.5 | 0.3 |
| database | 1.0 | 2.5 | 0.0 |
| cache_container | 5.5 | 2.5 | 0.3 |
| cache | 5.5 | 2.5 | 0.0 |

## Assumptions
- Grid spacing (grid padding) = 1.0 unit
- Scale = 100 pixels/unit
- NW anchor: x is left edge, y is top edge

## Grid Padding Concept

Grid padding zones exist at gridlines (integer coordinates x=0, 1, 2, 3, ...). When a node spans across gridlines, those grid padding zones stretch the node.

**Key principle:** Only the BASE node size (without node padding) determines which gridlines are intersected.

## Position Calculation

Position formula: `x_scaled = x × scale × (1 + gridPadding)`

- database x=1.0 → `1.0 × 100 × (1 + 1) = 200 pixels`
- cache x=5.5 → `5.5 × 100 × (1 + 1) = 1100 pixels`
- Gap between starting positions: `1100 - 200 = 900 pixels = 4.5 × 200`

This matches the 4.5 grid units between x=1 and x=5.5 ✓

## Dimension Calculation - The Core Question

### database (BASE: x=1.0, width=2.5)

**Span:** [1.0, 3.5]

**Gridlines within span:**
- x=2 (inside the span)
- x=3 (inside the span)
- **Count: 2 gridlines**

**Calculation:**
- Base width: `2.5 × 100 = 250 pixels`
- Grid padding zones: `2 × 100 = 200 pixels`
- **Total: 450 pixels**

**Edges:**
- Left: 200 pixels
- Right: 200 + 450 = 650 pixels

### cache (BASE: x=5.5, width=2.5)

**Span:** [5.5, 8.0]

**Gridlines within span:**
- x=6 (inside the span)
- x=7 (inside the span)
- x=8 is at the right edge - **does this count?**

**Current formula:** `floor(8.0) - floor(5.5) = 8 - 5 = 3`

This gives:
- Base width: `2.5 × 100 = 250 pixels`
- Grid padding zones: `3 × 100 = 300 pixels`
- **Total: 550 pixels**

**But this seems wrong!** The cache node only crosses through 2 interior gridlines (x=6 and x=7). The x=8 gridline is at the boundary, not crossed.

### Expected Result (If Counting Interior Gridlines Only)

Both database and cache should have **2 gridlines** and therefore **450 pixels width**.

**Edges:**
- database: left=200, right=650
- cache: left=1100, right=1550
- **Gap between them:** 1100 - 650 = 450 pixels

This gap should equal the gap in grid units (5.5 - 3.5 = 2.0 units) times the unit spacing:
- Expected: `2.0 × 200 = 400 pixels`
- Actual: 450 pixels

**Wait, that's still not matching!**

## The Real Issue

Let me reconsider the positioning. When we position the cache at x=5.5:
- The position includes grid padding for the first 5 complete units: `5 × 200 = 1000 pixels`
- Plus the fractional 0.5 unit: `0.5 × 200 = 100 pixels`
- Total: 1100 pixels ✓

But the right edge of database at x=3.5:
- Position of x=3 is: `3 × 200 = 600 pixels`
- Plus 0.5 unit: `0.5 × 200 = 100 pixels`
- Right edge position: 700 pixels (if width at x=3 starts there)

Hmm, I'm confusing position and edge calculations. Let me think differently.

## Simpler Model: Uniform Spacing

What if grid padding just scales the entire coordinate system uniformly?

**Unit spacing = scale × (1 + gridPadding) = 100 × 2 = 200 pixels/unit**

Then:
- database: x=1, width=2.5
  - Left edge: `1 × 200 = 200 pixels`
  - Width: `2.5 × 200 = 500 pixels`
  - Right edge: `200 + 500 = 700 pixels`

- cache: x=5.5, width=2.5
  - Left edge: `5.5 × 200 = 1100 pixels`
  - Width: `2.5 × 200 = 500 pixels`
  - Right edge: `1100 + 500 = 1600 pixels`

- Gap: `1100 - 700 = 400 pixels = 2 × 200` ✓ EVEN SPACING

## With Node Padding

### db_container (x=1, width=2.5, padding=0.3)

Using uniform model:
- Base: 2.5 units at 200 px/unit = 500 pixels
- Padding: 0.3 units × 2 sides × 200 px/unit = 120 pixels
- **Total width: 620 pixels**
- Position: 200 - (0.3 × 200) = 200 - 60 = 140 pixels (NW anchor offset)

### cache_container (x=5.5, width=2.5, padding=0.3)

- Base: 2.5 units at 200 px/unit = 500 pixels
- Padding: 0.3 units × 2 sides × 200 px/unit = 120 pixels
- **Total width: 620 pixels**
- Position: 1100 - (0.3 × 200) = 1100 - 60 = 1040 pixels

Both containers same size ✓

## Conclusion

**Two possible interpretations:**

### 1. Uniform Scaling (Simpler)
- All dimensions scale by: `scale × (1 + gridPadding)`
- Creates perfectly even spacing
- Easier to calculate
- database width = cache width = 500 pixels

### 2. Grid Intersection (Complex)
- Count which gridlines the BASE node crosses
- Add grid padding for each crossed gridline
- More complex, position-dependent
- Need to handle edge cases (node ending exactly on gridline)
- Could result in: database width = 450px, cache width = 450px or 550px depending on formula

**Question for user:** Which interpretation matches your mental model of grid padding zones at gridlines?
