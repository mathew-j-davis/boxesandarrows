# Edge Examples - Review Documentation

Generated examples demonstrating edges with grid padding and node padding.

## Configuration

All examples use:
- Scale: 80 pixels/unit
- Grid padding: 0.5 (40 pixels spacing between adjacent grid cells)
- Node padding: varies by node (0.1 to 0.3)
- Font size: 10px
- No rounded corners

## Examples Generated

### 1. Simple Flow (`flow-simple.svg`)

**File:** `test-output/flow-simple.svg`

**Description:** Linear workflow with branching decision

**Nodes:**
- Start (green) → Process 1 (blue) → Process 2 (blue) → Decision (orange)
- Decision branches to End Yes (red, top) and End No (red, bottom)

**Edges:**
- 5 edges total
- Demonstrates E→W (horizontal) connections
- Demonstrates N→S and S→N (vertical) connections for branches
- Shows edge labels ("Yes", "No")

**Grid layout:** 9 units wide × 4 units tall

**Key features:**
- Horizontal flow with grid spacing between each node (40px gaps)
- Vertical branching from decision node
- All edges properly connect to node borders despite grid padding

---

### 2. Microservice Flow (`microservice-flow.svg`)

**File:** `test-output/microservice-flow.svg`

**Description:** Nested containers with internal components and cross-container edges

**Structure:**
```
Frontend Service (purple container, padding=0.3)
└── UI Layer (padding=0.1)

Backend Service (blue container, padding=0.3)
├── API (padding=0.1)
├── Logic (padding=0.1)
└── DB Access (padding=0.1)

Database (red container, padding=0.2)
└── PostgreSQL (padding=0.1)

Cache (green, padding=0.1)
```

**Edges:**
- UI → API (crosses container boundaries)
- API → Logic (internal to backend)
- Logic → DB Access (internal to backend)
- DB Access → DB (crosses to database container)
- Logic → Cache (crosses to cache)

**Grid layout:** 9 units wide × 4 units tall

**Key features:**
- **Multiple nesting levels** with different padding values
- Edges connecting **nested components** inside containers
- Edges crossing **container boundaries**
- Both horizontal and vertical connections
- Shows grid padding working with complex nesting

---

### 3. Data Flow (`data-flow.svg`)

**File:** `test-output/data-flow.svg`

**Description:** Grid-based data pipeline with convergence and divergence

**Flow:**
```
Source A ──┐
           ├─→ Ingest → Transform ─┬→ Validate ──┐
Source B ──┘                       └→ Enrich ────┤
                                                  ├→ Warehouse
                                                  ┘
```

**Nodes:**
- 2 sources (green) feed into single ingestion point
- Transform (orange) splits to validation and enrichment
- Both paths converge at warehouse (red)

**Edges:**
- 7 edges total
- Multiple edges connecting to same node (convergence)
- One node connecting to multiple targets (divergence)
- Edge labels showing data types ("Raw", "Clean", "Enhanced")

**Grid layout:** 9 units wide × 3 units tall

**Key features:**
- **Convergence:** 2 sources → 1 ingest, 2 paths → 1 warehouse
- **Divergence:** transform → 2 destinations
- Demonstrates edges with varying start/end positions
- All edges maintain proper connections despite grid padding

---

### 4. Complex Nested with Edges (`complex-nested-with-edges.svg`)

**File:** `test-output/complex-nested-with-edges.svg`

**Description:** Full cloud infrastructure with nested regions and cross-region connections

**Structure:**
```
Cloud Platform (padding=0.4)
├── Region West (padding=0.3)
│   ├── VPC-West (padding=0.2)
│   │   ├── Public Subnet (padding=0.1)
│   │   │   ├── Web Server → App Server
│   │   │   └── App Server → Database
│   │   └── Private Subnet (padding=0.1)
│   │       └── Database
├── Region East (similar structure)
├── Storage Layer (padding=0.2)
│   ├── Bucket A, Bucket B
│   └── Archive
└── Monitoring (padding=0.2)
    ├── Metrics
    └── Logs
```

**Edges:**
- Internal region edges: web → app → db (within each region)
- Cross-layer edges: db → storage (both regions backup to storage)
- Monitoring edge: storage → monitoring (logs)

**Grid layout:** 5 units wide × 4 units tall

**Key features:**
- **4 levels of nesting** with decreasing padding (0.4 → 0.3 → 0.2 → 0.1)
- Edges between **deeply nested components**
- Edges crossing **multiple container boundaries**
- Shows matryoshka nesting effect with edges
- Demonstrates edge positioning with complex node padding and grid padding

---

## Edge Connection Point Verification

All diagrams demonstrate:

✅ **Grid padding respected:** 40-pixel gaps between nodes at adjacent grid positions  
✅ **Node padding respected:** Edges connect to padded node borders, not base node size  
✅ **Anchor points accurate:** E, W, N, S anchors connect to correct sides  
✅ **Nested nodes:** Edges properly connect to nodes inside padded containers  
✅ **No gaps:** Edge endpoints touch node borders exactly  

## Technical Details

### Edge Endpoint Calculation

Connection points are calculated in **scaled pixel space**:
```javascript
x = node.position.xScaled + (anchorOffset × node.dimensions.widthScaled / 2)
```

Where:
- `position.xScaled` includes grid padding: `x × scale + floor(x) × gridPadding × scale`
- `dimensions.widthScaled` includes node padding: `(width + 2×padding) × scale × (1 + gridPadding)`
- Anchor offset: -1 (W), 0 (center), +1 (E)

### Grid Padding Effect on Edges

Nodes at different grid positions:
- Node at x=0: position = 0
- Node at x=2: position = 2×80 + 2×40 = 240 (not 160!)
- **Gap between them:** 240 - width = 240 - 112 = 128 pixels

Edges automatically account for this spacing.

## Files Location

**Node definitions:**
- `examples/flow-simple-nodes.csv`
- `examples/microservice-flow-nodes.csv`
- `examples/data-flow-nodes.csv`
- `examples/complex-nested-1.csv`

**Edge definitions:**
- `examples/flow-simple-edges.csv`
- `examples/microservice-flow-edges.csv`
- `examples/data-flow-edges.csv`
- `examples/complex-nested-edges.csv`

**Outputs:**
- `test-output/flow-simple.svg`
- `test-output/microservice-flow.svg`
- `test-output/data-flow.svg`
- `test-output/complex-nested-with-edges.svg`

## Regenerating Examples

```bash
# Simple flow
node src/index.js -n examples/flow-simple-nodes.csv -e examples/flow-simple-edges.csv -s examples/spacing-microservices-style.json -r svg -o test-output/flow-simple

# Microservice flow
node src/index.js -n examples/microservice-flow-nodes.csv -e examples/microservice-flow-edges.csv -s examples/spacing-microservices-style.json -r svg -o test-output/microservice-flow

# Data flow
node src/index.js -n examples/data-flow-nodes.csv -e examples/data-flow-edges.csv -s examples/spacing-microservices-style.json -r svg -o test-output/data-flow

# Complex nested
node src/index.js -n examples/complex-nested-1.csv -e examples/complex-nested-edges.csv -s examples/spacing-microservices-style.json -r svg -o test-output/complex-nested-with-edges
```

All examples include visible gridlines for verification.
