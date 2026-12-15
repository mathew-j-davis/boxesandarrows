# Edge Padding Fix - Completed

## Problem
Edges were not accounting for grid padding, causing visible gaps between edge endpoints and node borders.

## Root Cause
The `getConnectionPoint()` method returned unscaled grid coordinates (e.g., 1.4), which were then scaled with the grid padding formula: `x × scale + floor(x) × gridPadding × scale`. 

This incorrectly treated fractional coordinates (like 1.4 for a node's east anchor) as grid positions that cross gridlines, adding grid padding zones where none should exist.

## Solution
Modified `getConnectionPoint()` to return **scaled pixel coordinates** instead of unscaled grid coordinates:

### Before:
```javascript
return {
    x: node.position.xUnscaled + (offset_calculation / scale),
    y: ...
};
```

### After:
```javascript
return {
    x: node.position.xScaled + (offset_calculation),
    y: ...
};
```

This works because:
- `node.position.xScaled` already includes grid padding
- `node.dimensions.widthScaled` already includes node padding
- The connection point is calculated directly in pixel space

## Changes Made

### 1. `src/layout/vector-layout-engine.js` (line 406)
Changed `getConnectionPoint()` to use scaled positions:
- `node.position.xScaled` instead of `node.position.xUnscaled`
- Removed division by scale in offset calculation

### 2. `src/renderers/svg-renderer.js` 
**Edge rendering (line 534):**
- Edge coordinates are now used directly (already scaled)
- Removed grid padding formula from edge endpoint scaling

**Bounding box calculation (line 136):**
- Edge coordinates used directly for bbox calculation

**Waypoints (line 582):**
- Waypoints remain in unscaled grid coordinates
- Still apply grid padding formula to waypoints

## Verification

Test diagram (`test-edges.svg`):

**Node A (x=0):**
- Position: -16, Width: 112, Right edge: 96 ✓

**Edge A→B:**
- Start: x=96 (matches Node A right edge) ✓
- End: x=224 (matches Node B left edge) ✓

**Node B (x=2):**
- Position: 224 (includes grid padding), Width: 112, Right edge: 336 ✓

**Edge B→C:**
- Start: x=336 (matches Node B right edge) ✓
- End: x=464 (matches Node C left edge) ✓

## Result
✅ Edges now properly connect to node borders regardless of grid padding value
✅ Both node padding and grid padding are handled correctly
✅ Waypoints still work with grid padding
