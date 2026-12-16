# Boxes and Arrows - Usage Guide

A data-driven diagram generation tool that creates box-and-arrow diagrams from CSV or YAML files. Export to LaTeX/TikZ, SVG, Draw.io, or text formats.

## Quick Start

```bash
# Install dependencies
npm install

# Generate a diagram (defaults to LaTeX)
node src/index.js -n examples/nodes.csv -e examples/edges.csv -o output/diagram

# Generate SVG
node src/index.js -n examples/nodes.csv -e examples/edges.csv -r svg -o output/diagram.svg

# Generate Draw.io file
node src/index.js -n examples/nodes.csv -e examples/edges.csv -r drawio -o output/diagram.drawio

# Generate text diagram
node src/index.js -n examples/nodes.csv -e examples/edges.csv -r text -o output/diagram.txt
```

## Command-Line Options

```
node src/index.js [options]

Input Options:
  -n, --nodes <files>     Comma-separated list of node files (CSV/YAML)
  -e, --edges <files>     Comma-separated list of edge files (CSV/YAML)
  -y, --yaml <file>       Mixed YAML file containing both nodes and edges
  
Output Options:
  -r, --renderer <type>   Output format: latex, svg, drawio, text [default: latex]
  -o, --output <path>     Output file path [default: output/diagram]
  
Style Options:
  -s, --style <file>      Style file (JSON/YAML)
  -g, --grid <spacing>    Grid spacing for layout
  
Other:
  --verbose               Show verbose output
  -h, --help              Show help message
```

## Renderers

### 1. LaTeX/TikZ (Default)

Generate publication-quality vector graphics using LaTeX and TikZ.

```bash
node src/index.js -n nodes.csv -e edges.csv -r latex -o output/diagram.tex
```

**Requirements:**
- LaTeX with TikZ/PGF packages
- xcolor with SVG color names
- standalone document class

**Output:** `.tex` file that can be compiled with `pdflatex` or included in LaTeX documents.

### 2. SVG

Generate scalable vector graphics for web use.

```bash
node src/index.js -n nodes.csv -e edges.csv -r svg -o output/diagram.svg
```

**Output:** Standalone `.svg` file that can be:
- Viewed in browsers
- Embedded in HTML
- Edited in vector graphics tools (Inkscape, Illustrator)

### 3. Draw.io

Generate editable diagrams for Draw.io (diagrams.net).

```bash
node src/index.js -n nodes.csv -e edges.csv -r drawio -o output/diagram.drawio
```

**Output:** `.drawio` file that can be:
- Opened in Draw.io desktop app
- Opened in diagrams.net web app
- Edited with full Draw.io features

**Features:**
- Custom parameterized shapes (see `custom-shapes/README.md`)
- Icon support via embedded SVG
- Full Draw.io styling

### 4. Text

Generate ASCII/Unicode text diagrams for terminals and documentation.

```bash
node src/index.js -n nodes.csv -e edges.csv -r text -o output/diagram.txt
```

**Output:** Monospace text diagram using Unicode box-drawing characters.

**Features:**
- Box-drawing characters (┌─┐│└┘├┤┬┴┼)
- Multiple line styles: solid, dashed (╌╍), dotted (···)
- Light and heavy weights (─ vs ━)
- Arrow heads (▲▼◀▶●○)
- Icon support (see docs/icon-text-feature.md)

## Input Formats

### CSV Format

**Nodes (nodes.csv):**
```csv
name,x,y,width,height,shape,label,fill,stroke
node1,0,0,10,5,rectangle,Server,white,black
node2,15,0,10,5,rectangle,Database,white,black
```

**Edges (edges.csv):**
```csv
from,to,label,start_arrow,end_arrow,style
node1,node2,Query,,arrow,solid
```

**Multiple files:**
```bash
node src/index.js -n nodes1.csv,nodes2.csv -e edges1.csv,edges2.csv -r svg -o output/diagram.svg
```

### YAML Format

**Separate files:**

nodes.yaml:
```yaml
---
type: node
name: server
x: 0
y: 0
width: 10
height: 5
shape: rectangle
label: Web Server
fill: white
stroke: black
---
type: node
name: database
x: 15
y: 0
width: 10
height: 5
shape: rectangle
label: Database
fill: white
stroke: black
```

edges.yaml:
```yaml
---
type: edge
from: server
to: database
label: Query
end_arrow: arrow
style: solid
```

**Mixed file:**

diagram.yaml:
```yaml
---
type: node
name: server
x: 0
y: 0
width: 10
height: 5
label: Server
---
type: edge
from: server
to: database
label: Query
end_arrow: arrow
---
type: node
name: database
x: 15
y: 0
width: 10
height: 5
label: Database
```

Usage:
```bash
node src/index.js -y diagram.yaml -r svg -o output/diagram.svg
```

## Key Features

### 1. Positioning

**Absolute positioning:**
```csv
name,x,y,width,height
node1,0,0,10,5
```

**Relative positioning:**
```yaml
type: node
name: node2
relative_to: node1
relative_to_anchor: east
anchor: west
relative_offset_x: 2
relative_offset_y: 0
```

See examples: `auto-anchor-grid.yaml`, `horizontal-row-overlap.yaml`

### 2. Nesting & Containers

Place nodes inside other nodes with padding control:

```csv
name,x,y,width,height,container,padding
outer,0,0,30,20,,0.3
inner1,,,10,8,outer,0.2
inner2,,,10,8,outer,0.2
content,,,,3,inner1,0
```

**Per-side padding:**
```csv
name,container,padding_top,padding_right,padding_bottom,padding_left
node,parent,2,1,2,1
```

See examples: `nested-per-side-padding.csv`, `deep-nested.csv`, `microservices-grid.csv`

See docs: `examples/PADDING_PATTERNS.md`

### 3. Edge Routing

**Path types:**
- `--` : straight line
- `|-` : vertical then horizontal (L-shape)
- `-|` : horizontal then vertical (L-shape)

**Anchors:**
Cardinal directions: `n`, `s`, `e`, `w`, `ne`, `nw`, `se`, `sw`

**Waypoints:**
```csv
from,to,waypoints
node1,node2,"(5,10) (10,10) (10,15)"
```

**Curved paths:**
See `examples/CURVED_EDGES.md`

### 4. Styling

**Edge styles:**
- `solid` - solid line (─)
- `dashed` - dashed line (╌)
- `dotted` - dotted line (···)

**Edge weights:**
- `light` - thin line (1px/light chars)
- `heavy` - thick line (3px/heavy chars)

**Combined:**
```csv
from,to,style,stroke-width
node1,node2,dashed,3
```

Renders as: heavy-dashed

**Arrow heads:**
```csv
from,to,start_arrow,end_arrow
node1,node2,circle,arrow
```

Options: `arrow`, `circle`, `diamond`, `none`

Text renderer uses: ▲▼◀▶●○

See examples: `all-patterns-nodes.csv`, `style-showcase-nodes.csv`

### 5. Icons (Text Renderer)

Place Unicode characters or text inside nodes:

```csv
name,x,y,width,height,label_above,icon_text,icon_text_x_offset,icon_text_y_offset
server,0,0,10,3,Server,■,1,1
database,12,0,10,3,Database,◆,5c,1c
api,24,0,10,3,API,[API],5c,1c
```

**Position formats:**
- Numeric: `1`, `2`, `9` (offset from edge)
- Centered: `1c`, `5c` (any number + 'c' means center)

**Supported characters:** Box-drawing, geometric shapes, arrows, math symbols, Greek letters, etc.

See docs: `docs/icon-text-feature.md`, `docs/text-safe-characters.md`

Example: `icon-demo-nodes.csv`

### 6. Dynamic Shapes (Draw.io)

Use parameterized custom shapes with adjustable properties:

```csv
name,shape,custom_params
cross1,custom:rounded_cross,thickness=0.3
cylinder1,custom:adjustable_cylinder,topRatio=0.8;depth=0.2
```

See: `custom-shapes/README.md`

### 7. Labels

**Label positions:**
- `label` - inside node (centered)
- `label_above` - above node
- `label_below` - below node

**Edge labels:**
```csv
from,to,label,label_position
node1,node2,Data Flow,0.5
```

`label_position`: 0.0 (start) to 1.0 (end), default 0.5 (middle)

## Examples

The `examples/` directory contains working examples:

**Basic:**
- `nodes.csv` + `edges.csv` - Simple diagram
- `mixed.yaml` - Full-featured example

**Features:**
- `icon-demo-nodes.csv` - Text icon examples
- `all-patterns-nodes.csv` - All line styles
- `style-showcase-nodes.csv` - Style combinations
- `routing-demo-nodes.csv` - Arrow and routing
- `curved-edges-*.csv` - Curved edge paths

**Complex:**
- `nested-per-side-padding.csv` - Container nesting
- `microservices-grid.csv` - Microservice architecture
- `data-pipeline.csv` - Data flow diagram
- `deep-nested.csv` - Deep hierarchy (7 levels)

**Documentation:**
- `PADDING_PATTERNS.md` - Padding strategies
- `CURVED_EDGES.md` - Bezier curve examples
- `EDGE_EXAMPLES.md` - Edge routing patterns

## Generating Examples

```bash
# SVG output
node src/index.js -n examples/icon-demo-nodes.csv -r svg -o test-output/icons.svg

# Text output
node src/index.js -n examples/all-patterns-nodes.csv -e examples/all-patterns-edges.csv -r text -o test-output/patterns.txt

# Draw.io output with style
node src/index.js -n examples/microservices-grid.csv -s examples/svg-style.json -r drawio -o test-output/microservices.drawio

# Multiple input files
node src/index.js -n examples/nodes.csv,examples/icon-demo-nodes.csv -e examples/edges.csv -r svg -o test-output/combined.svg
```

## Style Files

Control global appearance with style files (JSON/YAML):

```json
{
  "page": {
    "scale": {
      "position": { "x": 1, "y": 1 },
      "size": { "w": 1, "h": 1 }
    },
    "margin": { "h": 1, "w": 1 }
  },
  "style": {
    "default": {
      "node": {
        "object": {
          "tikz": {
            "shape": "rectangle",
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

See examples: `style-latex.json`, `svg-style.json`, `text-style.json`

## Testing

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage

# Visual text output test
npm run test:visual
```

See: `tests/README.md`

## Utilities

**DrawIO shape encoding/decoding:**
```bash
node scripts/encode-shape.js shape.xml output.xml
node scripts/decode-shape.js library.xml decoded/
```

See: `scripts/README.md`

**CSV column renaming:**
```bash
node utilities/rename_edge_csv_columns.js examples/
node utilities/rename_node_csv_columns.js examples/
```

See: `utilities/README.md`

## Documentation

- `README.md` - Project overview
- `USAGE.md` - This file (comprehensive usage guide)
- `docs/TEXT-RENDERING-ARCHITECTURE.md` - Text renderer design
- `docs/style-layering.md` - Style system architecture
- `docs/icon-text-feature.md` - Icon feature for text renderer
- `docs/text-safe-characters.md` - Verified Unicode characters
- `docs/DRAWIO-*.md` - Draw.io renderer documentation
- `custom-shapes/README.md` - Custom shape development
- `examples/*.md` - Feature-specific examples

## Common Workflows

### Create a simple diagram

1. Create nodes.csv:
```csv
name,x,y,width,height,label
a,0,0,10,5,Node A
b,15,0,10,5,Node B
```

2. Create edges.csv:
```csv
from,to,label
a,b,connects to
```

3. Generate:
```bash
node src/index.js -n nodes.csv -e edges.csv -r svg -o diagram.svg
```

### Add icons to text diagram

1. Add icon fields to nodes.csv:
```csv
name,x,y,width,height,label_above,icon_text,icon_text_x_offset,icon_text_y_offset
server,0,0,10,3,Server,■,5c,1c
db,15,0,10,3,Database,◆,5c,1c
```

2. Generate text:
```bash
node src/index.js -n nodes.csv -r text -o diagram.txt
```

### Create nested diagram

1. Define containers and contents:
```csv
name,x,y,width,height,container,padding,label
cloud,0,0,50,30,,0.4,Cloud Environment
region,,,40,20,cloud,0.3,Region
vpc,,,30,15,region,0.2,VPC
subnet,,,20,10,vpc,0.1,Subnet
server,,,,5,subnet,0,Web Server
```

2. Generate:
```bash
node src/index.js -n nested.csv -r svg -o nested.svg
```

### Use different line styles

```csv
from,to,style,stroke-width
a,b,solid,1
b,c,dashed,1
c,d,dotted,1
d,e,solid,3
```

## Troubleshooting

**LaTeX rendering issues:**
- Ensure LaTeX packages are installed: `tikz`, `xcolor`, `standalone`
- Check `.tex` output for errors
- Try compiling manually: `pdflatex diagram.tex`

**Text rendering alignment issues:**
- Use only verified characters from `docs/text-safe-characters.md`
- Avoid emoji (they break alignment)
- Test in monospace font terminal

**Draw.io file won't open:**
- Check file extension is `.drawio` or `.xml`
- Validate custom shape definitions in `custom-shapes/`

**Missing nodes or edges:**
- Check CSV column names match expected fields
- Verify node names match exactly between nodes and edges
- Use `--verbose` flag for diagnostic output

## Performance Tips

- Use absolute positioning when possible (faster than relative)
- Limit nesting depth to 5-7 levels
- For large diagrams, generate SVG instead of LaTeX
- Text renderer is fastest for quick previews

## License

MIT License - See LICENSE file for details

## Contributing

Contributions welcome! Please submit Pull Requests.

## Repository

https://github.com/mathew-j-davis/boxesandarrows
