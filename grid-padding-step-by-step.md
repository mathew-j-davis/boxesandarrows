# Grid Padding: Step-by-Step Transformation

## Input Data (spaced-nesting.csv)

All nodes have NW anchor (x = left edge, y = top edge):

| Node | x | y | width | height | padding |
|------|---|---|-------|--------|---------|
| backend_container | 1.0 | 4.0 | 7.0 | 1.5 | 0.6 |
| db_container | 1.0 | 4.0 | 2.5 | 1.5 | 0.3 |
| database | 1.0 | 4.0 | 2.5 | 1.5 | 0.0 |
| cache_container | 5.5 | 4.0 | 2.5 | 1.5 | 0.3 |
| cache | 5.5 | 4.0 | 2.5 | 1.5 | 0.0 |

## Configuration

- scale = 80 pixels/unit
- gridPadding = 0.375 units
- gridPadding_scaled = 0.375 × 80 = 30 pixels

## My Current Understanding

Grid padding creates a transformed coordinate space where gridlines (at integer coordinates) have padding zones. This creates a "flat space" where:

**Unit spacing = scale × (1 + gridPadding) = 80 × 1.375 = 110 pixels/unit**

Both positions and dimensions scale uniformly by this factor.

## Step 1: Calculate Node Padding (in grid units)

Node padding expands the node boundary outward from the specified position.

| Node | Base Width | Padding | Width + Padding |
|------|-----------|---------|-----------------|
| backend_container | 7.0 | 0.6 × 2 = 1.2 | 8.2 |
| db_container | 2.5 | 0.3 × 2 = 0.6 | 3.1 |
| database | 2.5 | 0.0 × 2 = 0.0 | 2.5 |
| cache_container | 2.5 | 0.3 × 2 = 0.6 | 3.1 |
| cache | 2.5 | 0.0 × 2 = 0.0 | 2.5 |

## Step 2: Calculate Positions (with NW anchor adjustment)

### Without padding offset (base position):

**Position formula: x_scaled = x × unit_spacing = x × 110**

| Node | x (grid) | x_scaled (pixels) |
|------|----------|-------------------|
| database | 1.0 | 110 |
| cache | 5.5 | 605 |
| backend_container | 1.0 | 110 |

### With NW anchor and padding offset:

For NW anchor, padding shifts position outward (to the left for x, up for y).

**Adjusted position: x_scaled_adjusted = x_scaled - (padding × unit_spacing)**

| Node | Base x | Padding | Offset | Final x |
|------|--------|---------|--------|---------|
| backend_container | 110 | 0.6 | -66 | 44 |
| db_container | 110 | 0.3 | -33 | 77 |
| database | 110 | 0.0 | 0 | 110 |
| cache_container | 605 | 0.3 | -33 | 572 |
| cache | 605 | 0.0 | 0 | 605 |

## Step 3: Calculate Dimensions

**Dimension formula: width_scaled = (width + 2×padding) × unit_spacing**

| Node | Width w/ Padding | Calculation | width_scaled |
|------|------------------|-------------|--------------|
| backend_container | 8.2 | 8.2 × 110 | 902 |
| db_container | 3.1 | 3.1 × 110 | 341 |
| database | 2.5 | 2.5 × 110 | 275 |
| cache_container | 3.1 | 3.1 × 110 | 341 |
| cache | 2.5 | 2.5 × 110 | 275 |

## Step 4: Calculate Right Edges

| Node | Left x | Width | Right Edge |
|------|--------|-------|------------|
| backend_container | 44 | 902 | 946 |
| db_container | 77 | 341 | 418 |
| database | 110 | 275 | 385 |
| cache_container | 572 | 341 | 913 |
| cache | 605 | 275 | 880 |

## Step 5: Verify Spacing

### Gap between database and cache:
- Database right edge: 385
- Cache left edge: 605
- **Gap: 605 - 385 = 220 pixels**

### Expected gap:
- Grid units between: 5.5 - 3.5 = 2.0 units
- Expected: 2.0 × 110 = **220 pixels** ✓

### Verify nesting:
- backend_container encloses db_container: 946 > 418 ✓
- backend_container encloses cache_container: 946 > 913 ✓
- db_container encloses database: (77, 418) contains (110, 385) ✓
- cache_container encloses cache: (572, 913) contains (605, 880) ✓

## Expected Output SVG

```
database: x=110, width=275, right=385
cache: x=605, width=275, right=880
gap: 220 pixels

db_container: x=77, width=341, right=418
cache_container: x=572, width=341, right=913
backend_container: x=44, width=902, right=946
```

## Current Actual Output

From `/Users/dav717/Library/CloudStorage/OneDrive-CSIRO/Documents/boxes/boxesandarrows/test-output/spaced-nesting-uniform-corrected.svg`:

```
database: x=110, width=275, right=385
cache: x=605, width=275, right=880
gap: 220 pixels

db_container: x=77, width=341, right=418
cache_container: x=572, width=341, right=913
backend_container: x=44, width=902, right=946
```

## Question for User

The current output matches my expected output exactly. All spacing is even (220 pixel gap = 2.0 units × 110 px/unit), all nodes have correct widths, and nesting is preserved.

**What is wrong with this output?** Please describe what you expect to see instead, or which specific measurement is incorrect.
