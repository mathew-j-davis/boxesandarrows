# Boxes and Arrows - Implementation Priorities

**Last Updated:** 2026-12-16

---

## ✅ Completed: Per-Side Padding & Text Edges

### Per-Side Padding
- [x] `padding_left`, `padding_top`, `padding_right`, `padding_bottom` columns
- [x] `text_padding_left`, `text_padding_top`, `text_padding_right`, `text_padding_bottom` columns
- [x] Text padding **overrides** base padding (not additive)
- [x] Spacing notation support: `"1"` (grid units), `"1 2:4"` (fractional), `"2c"` (characters)
- [x] Anchor-aware position adjustment (all 9 anchor types: NW, N, NE, W, CENTER, E, SW, S, SE)
- [x] Symmetric rounding (round per-side first, then multiply)
- [x] Label positioning respects per-side padding
- [x] Centralized `_anchorToTopLeft()` in VectorRenderer base class
- [x] Works in SVG, DrawIO, and text output

### Text Rendering Architecture
- [x] **Proper layer separation** - Critical architecture fix!
- [x] Layer 1: Node boundaries (flags)
- [x] Layer 2: Edge lines (flags)
- [x] Layer 3: Symbols/arrowheads (setText)
- [x] Layer 4: Text labels (setText)
- [x] Separate rendering passes for each layer
- [x] Text overlays correctly on top of all graphics
- [x] Documentation: `docs/TEXT-RENDERING-ARCHITECTURE.md`

### Text Edge Foundation
- [x] Named anchor position calculator (`getTextAnchorPosition`)
- [x] Auto-detect anchors based on node positions
- [x] Orthogonal routing (manhattan paths) with `--` and `|-` path types
- [x] Edge rendering with box-drawing characters
- [x] Waypoint routing with offsets (grid units, fractions, explicit chars)
- [x] Edge styling (solid/dashed patterns, light/heavy weights)
- [x] Edge labels at waypoint midpoints

---

## 🔥 High Priority: Text Edge Completion

### 1. Waypoint Offset System ✅ COMPLETED
**Status:** ✅ Done  
**Complexity:** Medium  
**Description:** Support `position_of` with `x_offset`/`y_offset` for connection point offsets

**Completed Features:**
- ✅ Parse waypoint JSON from edge CSV: `[{"position_of":"start","x_offset":0.5,"y_offset":0}]`
- ✅ Apply offsets in grid units to named anchor positions
- ✅ Support fractional grid units: `"1 1:2"` → 1.5 grid units
- ✅ Support explicit characters: `"10c"` → exactly 10 characters
- ✅ Support `position_of: "start"/"end"` for edge endpoints
- ✅ Support `position_of: "nodeA.west"` for node anchor references
- ✅ Create orthogonal paths through multiple waypoints
- ✅ Negative and positive offsets work correctly

**Implementation Location:**
- `text-layout-engine.js` - `calculateWaypoints()` and `applyOffset()` methods
- `text-renderer.js` - `createOrthogonalPathThroughWaypoints()` method

### 2. Edge Styling ✅ COMPLETED
**Status:** ✅ Done  
**Complexity:** Low  
**Description:** Read edge style properties and apply to rendering

**Completed Features:**
- ✅ Read `stroke-width` → `'light'` (< 3) or `'heavy'` (>= 3)
- ✅ Read `stroke-dasharray` or `pattern` → `'solid'` or `'dashed'`
- ✅ Pass style to `renderSimpleEdge(waypoints, pattern, weight)`
- ✅ Support explicit `weight` and `pattern` properties

**Implementation Location:**
- `text-renderer.js` - `getEdgePattern()` and `getEdgeWeight()` methods

### 3. Arrowheads
**Status:** Not started  
**Complexity:** Medium  
**Description:** Render arrow markers at edge endpoints

**Requirements:**
- Read `start_arrow` and `end_arrow` from edge CSV
- Support types: `'arrow'`, `'none'`, (future: `'diamond'`, `'circle'`)
- Render appropriate character: `>`, `<`, `^`, `v` based on direction
- Replace last character of edge line with arrow character

**Characters:**
- Right: `>`
- Left: `<`
- Up: `^`
- Down: `v`
- Diagonal: `◣`, `◤`, `◥`, `◢` (if needed)

---

## 🟡 Medium Priority: Edge Enhancements

### 4. Better Edge Labels
**Status:** Not started  
**Complexity:** Low  
**Description:** Improve edge label positioning

**Current:** Labels placed at simple midpoint (may overlap line)

**Improvements:**
- Offset labels slightly from line
- Support `label_above`/`label_below` relative to edge direction
- Clear background behind label (use `clearText()`)

### 5. Path Routing Improvements
**Status:** Not started  
**Complexity:** High  
**Description:** Smarter path routing to avoid overlapping nodes

**Current:** Simple horizontal-then-vertical or vertical-then-horizontal

**Improvements:**
- Check if path intersects any nodes
- If intersection detected, add waypoint to route around
- Maintain orthogonal (manhattan) paths only
- Use simple heuristics (not full pathfinding)

**Algorithm:**
```
1. Try direct orthogonal path
2. If path intersects a node:
   - Add waypoint at node boundary + margin
   - Route around (above/below or left/right)
3. Optimize: remove unnecessary waypoints
```

### 6. Curved Edge Support
**Status:** Not started  
**Complexity:** High  
**Description:** Approximate Bezier curves with multiple orthogonal segments

**Current:** Only straight orthogonal edges

**Requirements:**
- Parse control points from waypoints with `isControl: true`
- Sample points along Bezier curve
- Convert sampled points to nearest character grid positions
- Create orthogonal approximation

**Note:** May not look good with box-drawing characters - consider if worth implementing

---

## 🟢 Lower Priority: Polish & Extensions

### 7. LaTeX Renderer Padding Support
**Status:** Not started  
**Complexity:** Low  
**Description:** Ensure LaTeX renderer uses centralized `_anchorToTopLeft()`

**Check:**
- Does LaTeX renderer extend VectorRenderer?
- Does it calculate node positions correctly with per-side padding?
- Test with per-side padding examples

### 8. Self-loops and Multi-edges
**Status:** Not started  
**Complexity:** High  
**Description:** Handle special edge cases

**Self-loops:** Edge from node to itself
- Route around outside of node
- Use curved path or rectangular path

**Multi-edges:** Multiple edges between same two nodes
- Offset each edge slightly
- Use different routing (e.g., one above, one below)

### 9. Edge-Node Intersection Cleanup
**Status:** Not started  
**Complexity:** Medium  
**Description:** Stop edges exactly at node boundary

**Current:** Edges may overlap node border

**Improvements:**
- Detect which side of node edge connects to
- End edge 1 character before border (not on border)
- Cleaner visual appearance

### 10. Comprehensive Testing
**Status:** Ongoing  
**Complexity:** Medium  
**Description:** Create test suite for all features

**Test Coverage:**
- Per-side padding with all anchor types
- Text padding override behavior
- Edge connections with offsets
- Edge styling combinations
- Complex nested diagrams with edges
- All renderers (SVG, DrawIO, LaTeX, Text)

---

## 📋 Suggested Implementation Order

**Next Session:**
1. ✅ Waypoint offset system (most requested feature)
2. ✅ Edge styling (quick win, already supported)
3. ✅ Arrowheads (high visual impact)

**Following Session:**
4. Better edge labels
5. Path routing improvements
6. Testing and bug fixes

**Future:**
7. LaTeX verification
8. Self-loops and multi-edges (if needed)
9. Curved edges (if needed)
10. Edge-node intersection cleanup

---

## 🐛 Known Issues

### Text Rendering
- None currently identified

### Vector Rendering (SVG/DrawIO)
- None currently identified

### Edge Rendering
- Diagonal paths not supported (by design - box-drawing limitation)
- Edge labels may overlap lines
- No path obstacle avoidance yet

---

## 📝 Notes

### Design Decisions
- **Text padding overrides base padding** (not additive) - confirmed by user
- **Offsets relative to base dimensions** (not padded) - allows fractional positioning
- **Named anchors on padded boundary** - expands with padding
- **Orthogonal routing only** - box-drawing characters don't support smooth diagonals

### Architecture
- `VectorRenderer._anchorToTopLeft()` - shared method for SVG/DrawIO/LaTeX
- `TextLayoutEngine.getTextAnchorPosition()` - text-specific anchor calculation
- `node.paddingChars{left, top, right, bottom}` - stores per-side padding in characters
- `node.dimensions.paddingSides{left, top, right, bottom}` - stores per-side padding in grid units

### Coordinate Systems
- **Vector (SVG/LaTeX):** Floating point, Y-axis may flip based on yAxisDirection
- **Text:** Integer character grid, Y-axis always down (screen coordinates)
- **Grid units:** Abstract units that scale to pixels (vector) or characters (text)
