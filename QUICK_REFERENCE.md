# Quick Reference - Boxes and Arrows

## Command Patterns

```bash
# Basic diagram (LaTeX)
node src/index.js -n nodes.csv -e edges.csv -o output/diagram

# SVG
node src/index.js -n nodes.csv -e edges.csv -r svg -o diagram.svg

# Draw.io
node src/index.js -n nodes.csv -e edges.csv -r drawio -o diagram.drawio

# Text
node src/index.js -n nodes.csv -e edges.csv -r text -o diagram.txt

# YAML input
node src/index.js -y diagram.yaml -r svg -o diagram.svg

# Multiple files
node src/index.js -n nodes1.csv,nodes2.csv -e edges.csv -r svg -o output.svg

# With style file
node src/index.js -n nodes.csv -e edges.csv -s style.json -r svg -o output.svg
```

## CSV Format Quick Reference

### Minimal Node
```csv
name,x,y,width,height,label
node1,0,0,10,5,My Node
```

### Minimal Edge
```csv
from,to
node1,node2
```

### Common Node Fields
```csv
name,x,y,width,height,label,shape,fill,stroke,style
node1,0,0,10,5,Server,rectangle,white,black,solid
```

### Common Edge Fields
```csv
from,to,label,start_arrow,end_arrow,style,stroke-width
node1,node2,Data,circle,arrow,dashed,2
```

## Positioning

### Absolute
```csv
name,x,y,width,height
a,0,0,10,5
b,15,0,10,5
```

### Relative
```csv
name,relative_to,relative_to_anchor,anchor,relative_offset_x,relative_offset_y,width,height
b,a,east,west,2,0,10,5
```

**Anchors:** n, s, e, w, ne, nw, se, sw, center

## Nesting

### Basic Container
```csv
name,x,y,width,height,container,padding
outer,0,0,30,20,,0.3
inner,,,10,8,outer,0.2
```

### Per-Side Padding
```csv
name,container,padding_top,padding_right,padding_bottom,padding_left
node,parent,2,1,2,1
```

## Edge Routing

### Path Types
```csv
from,to,path_type
a,b,--      # Straight
a,b,|-      # Vertical then horizontal
a,b,-|      # Horizontal then vertical
```

### Anchors
```csv
from,to,start_anchor,end_anchor
a,b,east,west
a,b,n,s
```

### Waypoints
```csv
from,to,waypoints
a,b,"(5,10) (10,10) (10,15)"
```

## Styling

### Line Styles
```csv
from,to,style
a,b,solid     # ─────
a,b,dashed    # ╌╌╌╌╌
a,b,dotted    # · · ·
```

### Line Weights
```csv
from,to,stroke-width
a,b,1    # Light: ─
a,b,3    # Heavy: ━
```

### Combined
```csv
from,to,style,stroke-width
a,b,dashed,3    # Heavy dashed: ╍╍╍╍╍
```

### Arrows
```csv
from,to,start_arrow,end_arrow
a,b,circle,arrow      # ○──────▶
a,b,diamond,circle    # ◇──────○
a,b,,arrow            # ───────▶
```

**Options:** arrow, circle, diamond, none

## Text Renderer Specific

### Icons
```csv
name,x,y,width,height,label_above,icon_text,icon_text_x_offset,icon_text_y_offset
server,0,0,10,3,Server,■,1,1
db,12,0,10,3,Database,◆,5c,1c
api,24,0,10,3,API,[API],6c,1c
```

**Positioning:**
- Number: offset from edge (1, 2, 9)
- `Nc`: centered (1c, 5c, 10c all mean center)

### Safe Characters

**Geometric:**
- Triangles: ▲ ▼ ◀ ▶ △ ▽ ◁ ▷
- Circles: ● ○ ◉ ◎ • ·
- Squares: ■ □ ▪ ▫
- Diamonds: ◆ ◇ ◈
- Stars: ★ ☆

**Symbols:**
- Arrows: ← → ↑ ↓ ⇐ ⇒
- Check/X: ✓ ✔ ✗ ✘
- Math: × ÷ ± ≈ ≠ ∞ Σ Δ π

**Avoid:** Emoji (🖥️ breaks alignment)

## Labels

### Node Labels
```csv
name,label,label_above,label_below
node1,Inside,Above Text,Below Text
```

### Edge Labels
```csv
from,to,label,label_position
a,b,Data Flow,0.5
a,b,Start,0.0
a,b,End,1.0
```

**label_position:** 0.0 (start) to 1.0 (end)

## Style Files

### JSON Format
```json
{
  "page": {
    "scale": {
      "position": { "x": 1, "y": 1 },
      "size": { "w": 1, "h": 1 }
    }
  },
  "style": {
    "default": {
      "node": {
        "object": {
          "tikz": {
            "draw": "black",
            "fill": "white",
            "line width": "0.02cm"
          }
        }
      }
    }
  }
}
```

## Common Patterns

### Simple Flow
```csv
# nodes.csv
name,x,y,width,height,label
input,0,0,10,5,Input
process,15,0,10,5,Process
output,30,0,10,5,Output

# edges.csv
from,to,end_arrow
input,process,arrow
process,output,arrow
```

### Nested Architecture
```csv
name,x,y,width,height,container,padding,label
cloud,0,0,50,30,,0.4,Cloud
region,,,40,25,cloud,0.3,Region
vpc,,,30,20,region,0.2,VPC
subnet,,,20,15,vpc,0.1,Subnet
server,,,,5,subnet,0,Server
```

### Text Diagram with Icons
```csv
name,x,y,width,height,label_above,icon_text,icon_text_x_offset,icon_text_y_offset
web,0,0,12,3,Web,★,6c,1c
api,15,0,12,3,API,[API],6c,1c
db,30,0,12,3,Database,◆,6c,1c
```

### Multiple Line Styles
```csv
# nodes.csv
name,x,y,width,height,label
a,0,0,10,5,Node A
b,0,10,10,5,Node B
c,0,20,10,5,Node C
d,0,30,10,5,Node D

# edges.csv
from,to,style,stroke-width,label
a,b,solid,1,Solid Light
b,c,dashed,1,Dashed Light
c,d,dotted,1,Dotted Light
a,d,solid,3,Solid Heavy
```

## Examples Directory

```
examples/
├── nodes.csv, edges.csv          # Basic example
├── icon-demo-nodes.csv           # Text icons
├── all-patterns-*.csv            # All line styles
├── style-showcase-*.csv          # Style combinations
├── routing-demo-*.csv            # Arrows and routing
├── nested-per-side-padding.csv   # Nesting
├── microservices-grid.csv        # Complex architecture
├── data-pipeline.csv             # Data flow
├── deep-nested.csv               # 7-level nesting
└── *.md                          # Feature documentation
```

## Generate Examples

```bash
# Text patterns
node src/index.js -n examples/all-patterns-nodes.csv -e examples/all-patterns-edges.csv -r text -o test-output/patterns.txt

# Text icons
node src/index.js -n examples/icon-demo-nodes.csv -r text -o test-output/icons.txt

# SVG routing demo
node src/index.js -n examples/routing-demo-nodes.csv -e examples/routing-demo-edges.csv -r svg -o test-output/routing.svg

# Draw.io microservices
node src/index.js -n examples/microservices-grid.csv -r drawio -o test-output/microservices.drawio
```

## Troubleshooting

**Issue:** LaTeX won't compile
**Fix:** Install tikz, xcolor, standalone packages

**Issue:** Text alignment broken
**Fix:** Use only characters from `docs/text-safe-characters.md`

**Issue:** Nodes not connecting
**Fix:** Check node names match exactly in edges.csv

**Issue:** Draw.io file won't open
**Fix:** Ensure extension is `.drawio` or `.xml`

## NPM Scripts

```bash
npm test                 # Run tests
npm run test:watch       # Watch mode
npm run test:coverage    # Coverage
npm run test:visual      # Text visual test
```

## Full Documentation

- [USAGE.md](USAGE.md) - Complete guide
- [README.md](README.md) - Project overview
- [docs/](docs/) - Technical documentation
- [examples/](examples/) - Working examples
- [custom-shapes/README.md](custom-shapes/README.md) - Custom shapes
- [scripts/README.md](scripts/README.md) - Utility scripts

## Quick Template

Create `diagram.yaml`:

```yaml
---
type: node
name: start
x: 0
y: 0
width: 10
height: 5
label: Start
fill: lightgreen
---
type: node
name: end
x: 15
y: 0
width: 10
height: 5
label: End
fill: lightblue
---
type: edge
from: start
to: end
label: Flow
end_arrow: arrow
```

Generate:
```bash
node src/index.js -y diagram.yaml -r svg -o diagram.svg
```

Done!
