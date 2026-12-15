# Curved Edges with Control Points

## Overview

Edges can be curved using Bezier curves with control points that are relative to the edge start or end positions.

## Waypoint Format

Waypoints are specified as a JSON array in the `waypoints` column of the edges CSV. Each waypoint is an object with:

- `position_of`: Where the waypoint is relative to (`"start"`, `"end"`, or a node name like `"node.anchor"`)
- `x_offset`: Horizontal offset in grid units from the reference position
- `y_offset`: Vertical offset in grid units from the reference position  
- `isControl`: `true` for control points, `false` or omit for actual waypoints

## Curve Types

### Quadratic Bezier (1 control point)
One control point between start and end creates a smooth quadratic curve (SVG `Q` command).

```csv
waypoints
"[{""position_of"":""start"",""x_offset"":1.5,""y_offset"":-1,""isControl"":true}]"
```

This creates a curve from start → control point → end, where the control point is 1.5 grid units right and 1 grid unit up from the start.

### Cubic Bezier (2 control points)
Two control points create a smoother cubic curve (SVG `C` command).

```csv
waypoints
"[{""position_of"":""start"",""x_offset"":1,""y_offset"":0.5,""isControl"":true},{""position_of"":""end"",""x_offset"":-1,""y_offset"":0.5,""isControl"":true}]"
```

This creates a curve with:
- Control point 1: 1 grid unit right and 0.5 units down from start
- Control point 2: 1 grid unit left and 0.5 units down from end

## Example

From `examples/curved-edges-edges.csv`:

```csv
from,to,label,start_anchor,end_anchor,waypoints
A,B,Quad Up,E,W,"[{""position_of"":""start"",""x_offset"":1.5,""y_offset"":-1,""isControl"":true}]"
A,C,Quad Down,E,W,"[{""position_of"":""start"",""x_offset"":1.5,""y_offset"":1,""isControl"":true}]"
B,D,Cubic 1,E,W,"[{""position_of"":""start"",""x_offset"":1,""y_offset"":0.5,""isControl"":true},{""position_of"":""end"",""x_offset"":-1,""y_offset"":0.5,""isControl"":true}]"
C,D,Cubic 2,E,W,"[{""position_of"":""start"",""x_offset"":1,""y_offset"":-0.5,""isControl"":true},{""position_of"":""end"",""x_offset"":-1,""y_offset"":-0.5,""isControl"":true}]"
```

### Resulting SVG Paths

**A→B (Quadratic):**  
`<path d="M 88,280 Q 248,160 472,40" />`  
- Starts at (88,280)
- Control point at (248,160) - curves upward
- Ends at (472,40)

**A→C (Quadratic):**  
`<path d="M 88,280 Q 248,400 472,520" />`  
- Starts at (88,280)
- Control point at (248,400) - curves downward
- Ends at (472,520)

**B→D (Cubic):**  
`<path d="M 568,40 C 688,80 832,320 952,280" />`  
- Starts at (568,40)
- Control point 1 at (688,80) - near start
- Control point 2 at (832,320) - near end
- Ends at (952,280)

## Grid Padding and Control Points

Control point offsets are specified in **grid units** and are automatically scaled and adjusted for grid padding:

```
control_x = edge_start_x + (x_offset × scale + floor(x_offset) × gridPadding × scale)
```

This ensures control points maintain their relative positions regardless of:
- Scale factor
- Grid padding value
- Node positions

## Coordinate System

- **Offsets are in grid units** relative to the reference point
- Positive x_offset = right, negative = left
- Positive y_offset = down, negative = up (screen coordinates)
- Reference positions (`position_of: "start"` or `"end"`) are in pixel coordinates
- Final waypoint positions are in pixel coordinates

## Tips for Good Curves

### Quadratic Curves (1 control point)
- Use `position_of: "start"` for control point
- Offset perpendicular to the edge direction for smooth curves
- Offset magnitude ~30-50% of edge length works well

### Cubic Curves (2 control points)
- First control point relative to `"start"`, offset in edge direction
- Second control point relative to `"end"`, offset opposite to edge direction
- Creates an S-curve or smooth bend
- Use symmetric offsets for balanced curves

### Examples

**Horizontal edge curving up:**
```json
[{"position_of":"start","x_offset":1.5,"y_offset":-1,"isControl":true}]
```

**Horizontal edge curving down:**
```json
[{"position_of":"start","x_offset":1.5,"y_offset":1,"isControl":true}]
```

**Smooth S-curve:**
```json
[
  {"position_of":"start","x_offset":1,"y_offset":0.5,"isControl":true},
  {"position_of":"end","x_offset":-1,"y_offset":0.5,"isControl":true}
]
```

**Mirror S-curve:**
```json
[
  {"position_of":"start","x_offset":1,"y_offset":-0.5,"isControl":true},
  {"position_of":"end","x_offset":-1,"y_offset":-0.5,"isControl":true}
]
```

## CSV Formatting Note

The waypoints JSON must be **quoted** because it contains commas:
```csv
waypoints
"[{""position_of"":""start"",""x_offset"":1,""y_offset"":1,""isControl"":true}]"
```

Double quotes inside the JSON are escaped as `""`.

## Generating

```bash
node src/index.js -n examples/curved-edges-nodes.csv -e examples/curved-edges-edges.csv -s examples/spacing-microservices-style.json -r svg -o test-output/curved-edges
```

Output: `test-output/curved-edges.svg`
