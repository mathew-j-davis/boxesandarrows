# Draw.io Renderer Usage Guide

## Quick Start

Generate a `.drawio` file from your CSV definitions:

```bash
node src/index.js \
  -n nodes.csv \
  -e edges.csv \
  -o output/diagram \
  -r drawio
```

This creates `output/diagram.drawio` that you can open in draw.io.

## Installation

The draw.io renderer is included in boxesandarrows. The only additional dependency is:

```bash
npm install
```

(This installs `@open-pencil/drawio` which is now in package.json)

## CSV Format

The draw.io renderer uses the **same CSV format** as the existing SVG and LaTeX renderers. No changes needed!

### Nodes CSV

```csv
name,label,x,y,w,h,shape,fill_color
api,API Gateway,2,2,20,10,rectangle,#dae8fc
lambda,Lambda,30,2,20,10,rectangle,#fff2cc
db,Database,2,20,20,15,cylinder,#f8cecc
```

**Supported columns:**
- `name` - Node identifier (required)
- `label` - Display label (optional, defaults to name)
- `x`, `y` - Position (optional if using position map)
- `w`, `h` - Width and height
- `shape` - Shape name (see Supported Shapes below)
- `fill_color` - Fill color as hex code (e.g., #dae8fc)
- `edge_color` - Border/stroke color (optional)

### Edges CSV

```csv
from,to,label
api,lambda,invoke
lambda,db,read
```

**Supported columns:**
- `from` - Source node name (required)
- `to` - Target node name (required)
- `label` - Edge label (optional)

## Supported Shapes

The renderer automatically maps boxesandarrows shapes to draw.io shapes:

| boxesandarrows | draw.io | Example Use Case |
|----------------|---------|------------------|
| `rectangle` | rectangle | Services, APIs, components |
| `ellipse` | ellipse | Processes, states |
| `circle` | ellipse | Same as ellipse |
| `cylinder` | cylinder | Databases, storage |
| `diamond` | rhombus | Decision points, gateways |
| `parallelogram` | parallelogram | Data, messages |
| `hexagon` | hexagon | Preparation steps |
| `triangle` | triangle | Warnings, special cases |
| `cloud` | cloud | Cloud services, external systems |

If no shape is specified, defaults to `rectangle`.

## Examples

### Example 1: Simple Architecture

**nodes.csv:**
```csv
name,label,x,y,w,h,shape,fillcolor
frontend,Web App,0,0,25,12,rectangle,#dae8fc
backend,API,30,0,25,12,rectangle,#fff2cc
database,PostgreSQL,15,20,25,15,cylinder,#f8cecc
```

**edges.csv:**
```csv
from,to,label
frontend,backend,HTTP
backend,database,SQL
```

**Command:**
```bash
node src/index.js -n nodes.csv -e edges.csv -o output/architecture -r drawio
```

### Example 2: AWS Architecture

**nodes.csv:**
```csv
name,label,x,y,w,h,shape,fillcolor
alb,Load Balancer,0,0,30,12,parallelogram,#8C4FFF
lambda,Lambda,0,20,25,12,rectangle,#FF9900
rds,RDS,35,20,25,15,cylinder,#3B48CC
s3,S3,70,0,20,20,cloud,#569A31
```

**edges.csv:**
```csv
from,to,label
alb,lambda,invoke
lambda,rds,query
lambda,s3,store
```

**Command:**
```bash
node src/index.js -n nodes.csv -e edges.csv -o output/aws-arch -r drawio
```

### Example 3: Testing the Renderer

Use the included test script:

```bash
node test-drawio-renderer.js
```

This creates a comprehensive test diagram with various shapes and colors at `output/drawio-test/diagram.drawio`.

## Opening in draw.io

### Desktop App (Recommended)

1. Download from: https://github.com/jgraph/drawio-desktop/releases
2. Install for your platform (Mac/Windows/Linux)
3. Open the `.drawio` file
4. Edit, annotate, and export as needed

### Online (diagrams.net)

1. Go to: https://app.diagrams.net
2. File → Open From → Device
3. Select your `.drawio` file
4. Edit online

### VS Code Extension

1. Install "Draw.io Integration" extension
2. Open `.drawio` file in VS Code
3. Edit inline

## Editing in draw.io

Once opened in draw.io:
- **Move nodes**: Drag them
- **Resize**: Drag corner handles
- **Change colors**: Right-click → Edit Style
- **Add shapes**: Drag from shape library
- **Change edge routing**: Select edge, change waypoints
- **Export**: File → Export As → (SVG, PNG, PDF)

## Workflow: CSV → draw.io → Team

**Typical workflow:**

1. **Define structure in CSV** (version controlled, easy to review)
   ```bash
   node src/index.js -n nodes.csv -e edges.csv -o output/diagram -r drawio
   ```

2. **Share with team** (`diagram.drawio` file)

3. **Team edits in draw.io** (add annotations, adjust layout, polish)

4. **Export final version** (PNG for docs, SVG for web)

**Benefits:**
- CSV is version-control friendly
- draw.io files are XML (also version-control friendly!)
- Team can collaborate on diagrams
- Regenerate when architecture changes

## Comparison: SVG vs draw.io Output

**SVG Renderer** (`-r svg`):
- ✅ Direct, automated output
- ✅ Perfect for CI/CD pipelines
- ✅ Exact positioning from CSV
- ❌ Not editable (without XML hacking)
- ❌ Limited to what CSV defines

**Draw.io Renderer** (`-r drawio`):
- ✅ Editable in draw.io
- ✅ Team can annotate and polish
- ✅ Access to rich icon libraries (AWS, Azure, etc.)
- ✅ Export to multiple formats
- ❌ Requires manual editing step
- ❌ Not fully automated

**Use both!**
```bash
# For automated docs
node src/index.js -n nodes.csv -e edges.csv -o output/diagram -r svg

# For team collaboration
node src/index.js -n nodes.csv -e edges.csv -o output/diagram -r drawio
```

## Current Limitations (Phase 1 MVP)

**What works:**
- ✅ Basic shapes (rectangle, ellipse, cylinder, etc.)
- ✅ Fill colors (hex codes)
- ✅ Positioning from CSV
- ✅ Edge connections with labels
- ✅ Opens and renders correctly in draw.io

**What's planned for future phases:**
- 🔜 Icon libraries (AWS, Azure, GCP icons)
- 🔜 Style templates
- 🔜 Custom shape definitions
- 🔜 Gradient fills
- 🔜 Dashed lines
- 🔜 Custom arrow styles

See `docs/DRAWIO-RENDERER-DESIGN.md` for the full roadmap.

## Troubleshooting

### File won't open in draw.io

**Check the file exists:**
```bash
ls -lh output/diagram.drawio
```

**Validate XML:**
```bash
xmllint --noout output/diagram.drawio
# or on Mac without xmllint:
python3 -c "import xml.etree.ElementTree as ET; ET.parse('output/diagram.drawio')"
```

### Colors not showing

**Check fillcolor is set in CSV:**
```csv
name,label,x,y,w,h,fillcolor
api,API,0,0,20,10,#dae8fc
```

Note: Property can be `fillcolor`, `fill_color`, or `fillColor` - all are supported.

### Nodes overlapping

**Add explicit positions in CSV:**
```csv
name,label,x,y,w,h
api,API,0,0,20,10
db,DB,30,0,20,15
```

Or use a position map file:
```bash
node src/index.js -n nodes.csv -e edges.csv -m positions.csv -o output/diagram -r drawio
```

### Shapes look wrong

**Check shape name:**
```csv
shape
rectangle  ✅
ellipse    ✅
cylinder   ✅
diamond    ✅ (maps to rhombus)
circle     ✅ (maps to ellipse)
bogus      ❌ (falls back to rectangle)
```

## Advanced Usage

### Combining with YAML

```bash
node src/index.js -y diagram.yaml -o output/diagram -r drawio
```

### Using position maps

```bash
node src/index.js -n nodes.csv -e edges.csv -m positions.csv -o output/diagram -r drawio
```

### Verbose output

```bash
node src/index.js -n nodes.csv -e edges.csv -o output/diagram -r drawio --verbose
```

## Next Steps

1. **Try it**: Run `node test-drawio-renderer.js`
2. **Create your diagram**: Use your own CSV files
3. **Open in draw.io**: Download draw.io desktop app
4. **Share feedback**: What features do you need? See `docs/DRAWIO-RENDERER-DESIGN.md`

## See Also

- **Design Document**: `docs/DRAWIO-RENDERER-DESIGN.md` - Architecture and roadmap
- **Icons Guide**: `docs/DRAWIO-ICONS-AND-STYLES.md` - Future icon support
- **Main README**: `../README.md` - boxesandarrows overview
