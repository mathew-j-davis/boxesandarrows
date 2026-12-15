# Edge Handling of Grid and Node Padding

## Current Behavior

Looking at `test-output/test-edges.svg`:

**Gridlines:** 0, 120, 240, 360, 480, 600 (spacing = 120 = scale × (1 + gridPadding))

**Nodes:**
- Node A (x=0): positioned at -16, width 112, right edge = 96
- Node B (x=2): positioned at 224, width 112, right edge = 336
- Node C (x=4): positioned at 464, width 112, right edge = 576

**Edges:**
- Edge A→B: x1=112, x2=160 (should connect right edge of A to left edge of B)
- Edge B→C: x1=272, x2=320

## The Problem

**Edges DO NOT account for grid padding in their position calculations!**

### How Edge Endpoints Are Calculated

From `src/layout/vector-layout-engine.js`, line 406:

```javascript
getConnectionPoint(node, anchor, scale) {
    return {
        x: node.position.xUnscaled +
           ((directionVector.x - anchorVector.x) *
            node.dimensions.widthScaled / (2 * scale.position.x)),
        y: ...
    };
}
```

This uses:
- `node.position.xUnscaled` - the original grid coordinate (e.g., 0, 2, 4)
- Adds an offset based on the anchor direction and scaled dimensions

Then in SVG rendering (`src/renderers/svg-renderer.js`, line 538):
```javascript
const x1 = edge.start.x * scale.position.x;
const y1 = edge.start.y * scale.position.y;
```

**The issue:** Edges are multiplied only by `scale.position.x`, NOT by the grid-padding-adjusted position formula: `x × scale + floor(x) × gridPadding × scale`

### What Works

✓ **Node padding** is handled correctly by edges because `node.dimensions.widthScaled` already includes the node padding

### What Doesn't Work

✗ **Grid padding** is NOT applied to edge positions, causing edges to not properly connect to nodes when grid padding is active

## Expected Behavior

For Node B at x=2 with East anchor:
- Node position with grid padding: `2 × 80 + floor(2) × 40 = 240`
- Node width with padding: `(1 + 0.4) × 80 = 112`
- Right edge: `240 + 112 = 352` (but rendering shows 336)
- Edge should start at 352, but currently starts at 272

## The Fix Needed

Edge endpoints need to use the same position formula as nodes:

```javascript
// Current (wrong):
const x1 = edge.start.x * scale.position.x;

// Should be:
const x1 = edge.start.x * scale.position.x + Math.floor(edge.start.x) * gridPadding * scale.position.x;
```

Or better, the `getConnectionPoint` method should return positions that already include grid padding.

## Impact

- Edges appear disconnected from nodes when grid padding > 0
- The gap increases with larger grid padding values
- More noticeable with nodes at higher x/y coordinates (more accumulated grid padding)
