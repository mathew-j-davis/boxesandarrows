# Edge Examples Summary

Generated examples demonstrating straight and curved edges with grid padding.

## Examples Available

### 1. **Curved Edges Demo** (`test-output/curved-edges.svg`)
**Purpose:** Demonstrate different curve types with control points

- **4 nodes** in a diamond layout
- **4 curved edges:**
  - A→B: Quadratic curve upward (1 start-relative control point)
  - A→C: Quadratic curve downward (1 start-relative control point)
  - B→D: Cubic S-curve (2 control points, start and end-relative)
  - C→D: Cubic mirror S-curve (2 control points, opposite curvature)

**Key features:**
- Control points specified relative to edge `"start"` or `"end"`
- Offsets in grid units (automatically scaled)
- Demonstrates quadratic vs cubic bezier curves

---

### 2. **Simple Flow** (`test-output/flow-simple.svg`)
**Purpose:** Linear workflow with branching

- **6 nodes:** Start → Process 1 → Process 2 → Decision → End Yes/No
- **5 straight edges** with labels
- Demonstrates horizontal and vertical connections
- Decision node branches vertically

---

### 3. **Microservice Flow** (`test-output/microservice-flow.svg`)
**Purpose:** Nested containers with cross-boundary edges

- **9 nodes** in 3 nested containers
- **5 straight edges** connecting:
  - UI → API (crosses container boundary)
  - API → Logic → DB Access (internal to backend)
  - DB Access → Database, Logic → Cache

**Key features:**
- Edges connect deeply nested components
- Proper connection despite multiple nesting levels (4 levels deep)
- Grid and node padding both handled correctly

---

### 4. **Data Flow** (`test-output/data-flow.svg`)
**Purpose:** Pipeline with convergence/divergence and curves

- **7 nodes:** Sources → Ingest → Transform → Validate/Enrich → Warehouse
- **7 edges** (mix of straight and curved):
  - **Curved convergence:** 2 sources curve into single ingestion point
  - **Curved divergence:** Transform curves to validation and enrichment paths
  - **Straight:** Ingestion → Transform
  - **Cubic curves:** Validation and Enrichment use smooth S-curves to converge at warehouse

**Key features:**
- Multiple edges converging/diverging
- Mix of quadratic and cubic bezier curves
- Edge labels showing data types

---

### 5. **Complex Nested with Edges** (`test-output/complex-nested-with-edges.svg`)
**Purpose:** Deep nesting with cross-layer straight edges

- **23 nodes** in cloud infrastructure layout
- **7 straight edges:**
  - Internal: web → app → db (within each region)
  - Cross-layer: databases → storage, storage → monitoring

**Key features:**
- 4 levels of nesting (Cloud → Region → VPC → Subnet)
- Edges crossing multiple container boundaries
- Matryoshka nesting with decreasing padding (0.4 → 0.3 → 0.2 → 0.1)

---

## Technical Summary

### Grid Padding Integration

All edges properly account for:
✅ **Grid padding:** 40px gaps between adjacent grid cells  
✅ **Node padding:** Edges connect to padded borders  
✅ **Nested components:** Work with deeply nested structures  
✅ **Curved edges:** Control points scale with grid padding  

### Edge Endpoint Formula

Connection points calculated in pixel space:
```
x = node.position.xScaled + (anchorOffset × node.dimensions.widthScaled / 2)
```

Where:
- `position.xScaled` includes grid padding: `x × scale + floor(x) × gridPadding × scale`
- `dimensions.widthScaled` includes node padding

### Waypoint/Control Point Formula

For control points relative to edge start/end:
```
control_x = edge_start_x + (x_offset × scale + floor(x_offset) × gridPadding × scale)
control_y = edge_start_y + (y_offset × scale + floor(y_offset) × gridPadding × scale)
```

Where offsets are in grid units, automatically scaled to pixels.

---

## Files

**Node CSVs:**
- `examples/curved-edges-nodes.csv`
- `examples/flow-simple-nodes.csv`
- `examples/microservice-flow-nodes.csv`
- `examples/data-flow-nodes.csv`
- `examples/complex-nested-1.csv`

**Edge CSVs:**
- `examples/curved-edges-edges.csv` (curved)
- `examples/flow-simple-edges.csv` (straight)
- `examples/microservice-flow-edges.csv` (straight)
- `examples/data-flow-edges.csv` (curved)
- `examples/complex-nested-edges.csv` (straight)

**Outputs:**
- `test-output/curved-edges.svg`
- `test-output/flow-simple.svg`
- `test-output/microservice-flow.svg`
- `test-output/data-flow.svg`
- `test-output/complex-nested-with-edges.svg`

---

## Generating

```bash
# Curved edges demo
node src/index.js -n examples/curved-edges-nodes.csv -e examples/curved-edges-edges.csv -s examples/spacing-microservices-style.json -r svg -o test-output/curved-edges

# Data flow with curves
node src/index.js -n examples/data-flow-nodes.csv -e examples/data-flow-edges.csv -s examples/spacing-microservices-style.json -r svg -o test-output/data-flow

# Other examples (straight edges)
node src/index.js -n examples/flow-simple-nodes.csv -e examples/flow-simple-edges.csv -s examples/spacing-microservices-style.json -r svg -o test-output/flow-simple
```

All examples include visible gridlines for verification.

---

## Documentation

See also:
- **CURVED_EDGES.md** - Detailed guide to curved edge syntax
- **EDGE_EXAMPLES.md** - Original straight edge examples documentation
- **EDGE-PADDING-FIX.md** - Technical details of grid padding integration
