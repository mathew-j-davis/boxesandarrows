# Text Rendering Architecture

## Core Principle: Sparse Matrix Layering

**CRITICAL:** Text rendering MUST use separate sparse matrices for each layer. Layers are rendered in strict order and merged at the end. This is the ONLY approach that works correctly.

## Layer Architecture

### Layer 1: Node Boundaries (Flags)
- **Method:** `canvas.addFlags(row, col, BoxFlags.*, style)`
- **Content:** Rectangle borders, ellipse outlines
- **Styles:** 'light' (thin lines) or 'heavy' (thick lines)
- **Storage:** Separate `light_flags` and `heavy_flags` sparse matrices

### Layer 2: Edge Lines (Flags)
- **Method:** `canvas.addFlags(row, col, BoxFlags.*, style)`
- **Content:** Connecting lines between nodes
- **Styles:** 'light' or 'heavy', solid or dashed patterns
- **Storage:** Same `light_flags` and `heavy_flags` matrices as Layer 1

### Layer 3: Symbols (setText)
- **Method:** `canvas.setText(row, col, char)`
- **Content:** Arrowheads (>, <, ^, v), markers, special symbols
- **Behavior:** OVERRIDES underlying flags
- **Storage:** `text_overlay` sparse matrix

### Layer 4: Text Labels (setText)
- **Method:** `canvas.setText(row, col, char)`
- **Content:** Node labels, edge labels, annotations
- **Behavior:** OVERRIDES everything (symbols, flags)
- **Storage:** `text_overlay` sparse matrix (same as Layer 3)

## Rendering Order

```javascript
// text-renderer.js render() method

// LAYER 1: Node boundaries (flags only)
for (const node of layoutNodes.values()) {
    this.renderNodeBoundary(node);  // Calls canvas.addFlags()
}

// LAYER 2: Edge lines (flags only)
for (const edge of layoutEdges) {
    this.renderEdgeLines(edge);  // Calls canvas.addFlags()
}

// LAYER 3: Symbols (setText)
for (const edge of layoutEdges) {
    this.renderEdgeSymbols(edge);  // Calls canvas.setText()
}

// LAYER 4: Text labels (setText)
for (const node of layoutNodes.values()) {
    this.renderNodeLabels(node);  // Calls canvas.setText()
}
for (const edge of layoutEdges) {
    this.renderEdgeLabel(edge);  // Calls canvas.setText()
}

// FINAL: Merge all layers
const output = this.canvas.render();
```

## Canvas Rendering

The `TextCanvas.render()` method merges layers in this order:

1. Convert flags to box-drawing characters (combining overlapping flags)
2. Apply text overlay (replacing flag characters where text exists)
3. Fill gaps with spaces
4. Convert to string output

## Why This Architecture?

### ❌ WRONG: Render-as-you-go
```javascript
// DON'T DO THIS!
renderEdge(edge) {
    this.edgeRenderer.renderSimpleEdge(waypoints);
    this.canvas.setText(labelRow, labelCol, edge.label);  // Mixed layers!
}
```

**Problem:** Labels might be rendered before node boundaries, causing incorrect overlapping.

### ✅ CORRECT: Separate layer passes
```javascript
// Layer 2: Edge lines only
renderEdgeLines(edge) {
    this.edgeRenderer.renderSimpleEdge(waypoints);  // Flags only
    edge.renderedWaypoints = waypoints;  // Store for later
}

// Layer 4: Edge labels only
renderEdgeLabel(edge) {
    if (edge.label && edge.renderedWaypoints) {
        const [labelRow, labelCol] = edge.renderedWaypoints[midIndex];
        this.canvas.setText(labelRow, labelCol, edge.label);  // setText only
    }
}
```

**Why it works:** Text labels are always rendered last, so they overlay everything correctly.

## Common Violations to Avoid

### ❌ Mixing setText in edge rendering
```javascript
renderEdge(edge) {
    this.edgeRenderer.renderSimpleEdge(waypoints);
    this.canvas.setText(row, col, edge.label);  // WRONG LAYER!
}
```

### ❌ Rendering node labels with boundaries
```javascript
renderNode(node) {
    this.nodeRenderer.renderNodeBoundary(node);  // Layer 1
    this.nodeRenderer.renderLabels(node);         // Layer 4 - WRONG ORDER!
}
```

### ❌ Creating combined rendering methods
```javascript
// Don't create "renderComplete" methods that mix layers!
renderCompleteNode(node) {
    this.renderBoundary(node);  // Layer 1
    this.renderLabel(node);     // Layer 4
}
```

## Implementation Checklist

When adding new rendering features:

- [ ] Identify which layer the feature belongs to
- [ ] Use correct method: `addFlags()` for layers 1-2, `setText()` for layers 3-4
- [ ] Call from correct location in render loop
- [ ] Store intermediate data (like waypoints) if needed by later layers
- [ ] Never mix layers in a single method
- [ ] Test that overlapping content renders in correct order

## Files

- `src/renderers/text-renderer.js` - Main orchestration, defines layer order
- `src/renderers/text-canvas.js` - Sparse matrix storage and merging
- `src/renderers/text-node-renderer.js` - Node boundary and label methods
- `src/renderers/text-edge-renderer.js` - Edge line rendering (flags)
- `src/renderers/text-box-drawing.js` - Box-drawing character logic

## Testing Layering

To verify layering is correct:

1. Create edge with long label that overlaps the line
2. Label text should be visible, line should be hidden underneath
3. Labels should never be hidden by boundaries or edges

```csv
# edges.csv
from,to,label,start_anchor,end_anchor
A,B,VERYLONGLABEL,e,w
```

**Expected:** Label replaces line characters  
**Wrong:** Line characters replace label (broken layering)
