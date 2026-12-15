# Complex Nested Diagram Examples

These examples demonstrate the grid padding system with various nesting patterns.

## Configuration

All examples use:
- Scale: 80 pixels/unit
- Grid padding: 0.5 (40 pixels)
- NW anchors for precise positioning
- Grid spacing creates 40-pixel gaps between adjacent nodes

## 1. Cloud Infrastructure (`complex-nested-1.csv`)

**Layout:** 5×4 grid  
**Concept:** Multi-region cloud deployment

```
Cloud Platform (5 wide, 4 tall, padding=0.3)
├── Region West (2 wide, 4 tall, padding=0.2)
│   ├── VPC-West (2 wide, 2 tall, padding=0.15)
│   │   ├── Public Subnet (2 wide, 1 tall, padding=0.1)
│   │   │   ├── Web Server (1×1)
│   │   │   └── App Server (1×1)
│   │   └── Private Subnet (2 wide, 1 tall, padding=0.1)
│   │       └── Database (2×1)
├── Region East (2 wide, 4 tall, padding=0.2)
│   ├── VPC-East (2 wide, 2 tall, padding=0.15)
│   │   ├── Public Subnet (2 wide, 1 tall, padding=0.1)
│   │   │   ├── Web Server (1×1)
│   │   │   └── App Server (1×1)
│   │   └── Private Subnet (2 wide, 1 tall, padding=0.1)
│   │       └── Database (2×1)
├── Storage Layer (2×2, padding=0.2)
│   ├── Bucket A (1×1, padding=0.05)
│   ├── Bucket B (1×1, padding=0.05)
│   └── Archive (2×1, padding=0.05)
└── Monitoring (2×2, padding=0.2)
    ├── Metrics (2×1, padding=0.05)
    └── Logs (2×1, padding=0.05)
```

**Features:**
- Symmetric layout (West/East regions mirror each other)
- 4 levels of nesting
- Demonstrates grid spacing between regions (x=0 to x=3 with gap)
- Multiple containers at same level

## 2. Deep Nesting (`deep-nested.csv`)

**Layout:** 4×3 grid  
**Concept:** Organizational hierarchy

```
Enterprise (4×3, padding=0.4)
└── Division (4×3, padding=0.3)
    └── Department (4×3, padding=0.25)
        └── Team (4×3, padding=0.2)
            ├── Project A (2×3, padding=0.15)
            │   ├── Sprint 1 (2×1.5, padding=0.1)
            │   │   ├── Task 1 (1×1.5, padding=0.05)
            │   │   └── Task 2 (1×1.5, padding=0.05)
            │   └── Sprint 2 (2×1.5, padding=0.1)
            │       ├── Task 3 (1×1.5, padding=0.05)
            │       └── Task 4 (1×1.5, padding=0.05)
            └── Project B (2×3, padding=0.15)
                ├── Workstream 1 (2×1.5, padding=0.1)
                │   └── Epic 1 (2×1.5, padding=0.05)
                └── Workstream 2 (2×1.5, padding=0.1)
                    └── Epic 2 (2×1.5, padding=0.05)
```

**Features:**
- 7 levels of nesting (deepest example)
- Matryoshka doll effect with decreasing padding
- Shows padding progression: 0.4 → 0.3 → 0.25 → 0.2 → 0.15 → 0.1 → 0.05
- Side-by-side projects at same nesting level

## 3. Microservices Grid (`microservices-grid.csv`)

**Layout:** 5×8 grid  
**Concept:** Distributed microservices architecture

```
API Gateway (1×1 at x=2, y=0, padding=0.1)

User Service (x=0, y=2)      Order Service (x=2, y=2)      Payment Service (x=4, y=2)
├── API (1×1)                ├── API (1×1)                  ├── API (1×1)
└── UserDB (1×1)             └── OrderDB (1×1)              └── PaymentDB (1×1)

Message Queue (5×1 spanning x=0 to x=5, y=5, padding=0.1)

Cache Layer (2×1, padding=0.1)      Monitoring (2×1, padding=0.1)
└── Redis (2×1)                     ├── Prometheus (1×1)
                                    └── Grafana (1×1)
```

**Features:**
- Demonstrates grid spacing: services at x=0, 2, 4 with visible gaps
- Repeated structure (3 identical services)
- Horizontal spanning element (message queue across full width)
- Shows how grid padding creates spacing between services

## 4. Data Pipeline (`data-pipeline.csv`)

**Layout:** 8×3 grid  
**Concept:** Sequential data processing pipeline

```
Data Pipeline (8×3, padding=0.25)
├── Ingestion (2×3, padding=0.2)
│   ├── API Source (1×1.5, padding=0.1)
│   │   └── REST API (1×1.5)
│   ├── Stream Source (1×1.5, padding=0.1)
│   │   └── Kafka (1×1.5)
│   └── Raw Storage (2×1.5, padding=0.1)
│       └── S3 Raw (2×1.5)
├── Processing (2×3 at x=3, padding=0.2)
│   ├── Validation (2×1, padding=0.05)
│   ├── Transform (2×1, padding=0.05)
│   └── Enrich (2×1, padding=0.05)
└── Analytics (2×3 at x=6, padding=0.2)
    ├── Warehouse (2×1.5, padding=0.1)
    │   └── Redshift (2×1.5)
    └── ML Models (2×1.5, padding=0.1)
        ├── Training (1×1.5)
        └── Inference (1×1.5)
```

**Features:**
- Wide horizontal layout (8 units)
- Sequential flow: Ingestion → Processing → Analytics
- 3 main stages with grid spacing between them
- Stacked sub-components within processing stage

## Grid Padding Behavior

With `gridPadding = 0.5` and `scale = 80`:

**Position:** Nodes at adjacent grid positions have a gap
- Node at x=0: position = 0
- Node at x=1: position = 1×80 + 1×40 = 120
- **Gap = 40 pixels** (the gridPadding value!)

**Dimension:** Nodes crossing interior gridlines get stretched
- Node width=1 at x=0: spans [0,1], crosses 0 gridlines, width = 80
- Node width=2 at x=0: spans [0,2], crosses 1 gridline (at x=1), width = 80 + 80 + 40 = 200

**Node Padding:** Expands inward, doesn't affect grid spacing
- With `padding=0.2` on a 1×1 node: dimension becomes 1.4, but grid padding based only on base size

## Generating the Diagrams

```bash
node src/index.js -n examples/complex-nested-1.csv -s examples/spacing-microservices-style.json -r svg -o test-output/complex-nested-1
node src/index.js -n examples/deep-nested.csv -s examples/spacing-microservices-style.json -r svg -o test-output/deep-nested
node src/index.js -n examples/microservices-grid.csv -s examples/spacing-microservices-style.json -r svg -o test-output/microservices-grid
node src/index.js -n examples/data-pipeline.csv -s examples/spacing-microservices-style.json -r svg -o test-output/data-pipeline
```

All outputs include visible gridlines for verification.
