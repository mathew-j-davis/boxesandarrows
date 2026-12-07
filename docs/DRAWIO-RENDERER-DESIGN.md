# Draw.io Renderer Design

## Overview

Add a new renderer to boxesandarrows that generates `.drawio` files from the same CSV definitions used for SVG output. This enables team collaboration by producing editable diagrams that can be opened, modified, and exported using draw.io.

## Goals

1. **Reuse existing architecture**: Extend `RendererBase` pattern like `SvgRenderer`
2. **Same input format**: Use identical CSV definitions (nodes.csv, edges.csv)
3. **Same positioning**: Leverage `LayoutEngine` to calculate coordinates
4. **Editable output**: Produce `.drawio` files that team members can edit in draw.io
5. **Style fidelity**: Map boxesandarrows styles to draw.io equivalents where possible
6. **Icon support**: Enable draw.io's icon library for richer visual vocabulary

## Architecture

```
CSV Input (nodes.csv, edges.csv)
    ↓
DiagramBuilder
    ↓
LayoutEngine (calculates x, y, width, height)
    ↓
    ┌────────────────┴─────────────────┐
    ↓                                  ↓
SvgRenderer                     DrawioRenderer (NEW!)
 (existing)                          (NEW!)
    ↓                                  ↓
    │                           DrawioBuilder
    │                          (helper wrapper)
    │                                  ↓
    │                       @open-pencil/drawio
    │                           (npm package)
    ↓                                  ↓
output.svg                       output.drawio
```

## Implementation Components

### 1. DrawioRenderer Class

**File**: `src/renderers/drawio-renderer.js`

```javascript
import { RendererBase } from './renderer-base.js';
import { DrawioBuilder } from './drawio-builder.js';

class DrawioRenderer extends RendererBase {
  constructor(options = {}) {
    const styleHandler = new DrawioStyleHandler(options);
    const layoutEngine = new VectorLayoutEngine(styleHandler, options);
    super(layoutEngine, styleHandler, options);
    
    this.builder = new DrawioBuilder(options);
  }

  generateOutput() {
    // this.nodes - positioned by LayoutEngine
    // this.edges - positioned by LayoutEngine
    
    for (const node of this.nodes) {
      this.builder.addNode({
        id: node.id,
        label: node.label,
        x: node.x,
        y: node.y,
        width: node.width,
        height: node.height,
        fillColor: node.fillColor,
        shape: node.shape,
        icon: node.icon,  // NEW: draw.io icon reference
        style: node.style  // NEW: draw.io style string
      });
    }
    
    for (const edge of this.edges) {
      this.builder.addEdge({
        id: edge.id,
        from: edge.from,
        to: edge.to,
        label: edge.label,
        points: edge.points,
        style: edge.style
      });
    }
    
    this.builder.save(this.outputPath);
  }
}
```

### 2. DrawioBuilder Helper Class

**File**: `src/renderers/drawio-builder.js`

Wraps `@open-pencil/drawio` low-level API with a high-level interface.

```javascript
import { writeDrawIOFile } from '@open-pencil/drawio';

class DrawioBuilder {
  constructor(options = {}) {
    this.options = options;
    this.cells = [];
    this.cellIdCounter = 2;
  }
  
  addNode({ id, label, x, y, width, height, fillColor, shape, icon, style }) {
    // Map to DrawIOCell structure
    // Handle icon references
    // Build style string
  }
  
  addEdge({ id, from, to, label, points, style }) {
    // Map to DrawIOCell (edge type)
    // Handle routing points
  }
  
  save(outputPath) {
    const file = this._buildDrawIOFile();
    const xml = writeDrawIOFile(file);
    fs.writeFileSync(outputPath, xml);
  }
  
  _buildDrawIOFile() {
    return {
      pages: [{
        id: 'page1',
        name: 'Page-1',
        attributes: {
          grid: '1',
          gridSize: '10',
          guides: '1',
          tooltips: '1',
          connect: '1',
          arrows: '1',
          fold: '1',
          page: '1',
          pageScale: '1',
          pageWidth: '850',
          pageHeight: '1100'
        },
        rootId: '0',
        layers: [{
          id: '1',
          name: 'Default',
          visible: true,
          locked: false
        }],
        cells: this.cells
      }],
      unreadable: []
    };
  }
}
```

### 3. DrawioStyleHandler

**File**: `src/style-handlers/drawio-style-handler.js`

Maps boxesandarrows style definitions to draw.io style strings.

```javascript
class DrawioStyleHandler {
  constructor(options = {}) {
    this.options = options;
    this.iconLibrary = options.iconLibrary || 'default';
  }
  
  buildNodeStyle(node) {
    // Convert boxesandarrows style → draw.io style string
    // Example: "rounded=0;whiteSpace=wrap;html=1;fillColor=#dae8fc;"
  }
  
  buildEdgeStyle(edge) {
    // Convert edge properties → draw.io edge style
    // Example: "edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;endArrow=classic;"
  }
  
  resolveIcon(iconName) {
    // Map icon name to draw.io icon reference
    // Returns: shape=mxgraph.aws4.database OR shape=image;image=data:image/...
  }
}
```

### 4. CLI Integration

**File**: `render-diagram.js`

Add `drawio` as a renderer option:

```javascript
program
  .option('-r, --renderer <type>', 'renderer type (svg, latex, drawio)', 'svg')
  // ...

// In rendering logic:
if (renderer === 'drawio') {
  const drawioRenderer = new DrawioRenderer(options);
  drawioRenderer.render(nodes, edges, outputPath);
}
```

## Styles and Icons

### Current State: boxesandarrows

**What we have:**
- Simple fill colors (hex codes)
- Basic shapes (rectangle, ellipse)
- Text labels
- Edge routing

**CSV format:**
```csv
name,label,x,y,w,h,fill_color,shape
API,API Gateway,10,5,15,8,#dae8fc,rectangle
DB,Database,10,20,15,8,#f8cecc,cylinder
```

### Draw.io Native Capabilities

**What draw.io offers:**

1. **Shapes Library**
   - Basic: rectangle, ellipse, diamond, parallelogram, hexagon, triangle
   - AWS icons: `shape=mxgraph.aws4.*` (database, lambda, s3, ec2, etc.)
   - Azure icons: `shape=mxgraph.azure.*`
   - GCP icons: `shape=mxgraph.gcp2.*`
   - Network: routers, switches, firewalls
   - Custom icons: image URLs or embedded data URIs

2. **Style Properties**
   ```
   rounded=0|1
   fillColor=#RRGGBB
   strokeColor=#RRGGBB
   strokeWidth=1
   dashed=0|1
   shadow=0|1
   glass=0|1
   gradientColor=#RRGGBB
   gradientDirection=north|south|east|west
   shape=rectangle|ellipse|cylinder|cloud|...
   ```

3. **Edge Styles**
   ```
   edgeStyle=orthogonalEdgeStyle|elbowEdgeStyle|entityRelationEdgeStyle
   curved=0|1
   startArrow=none|classic|block|diamond|oval
   endArrow=none|classic|block|diamond|oval
   dashed=0|1
   strokeWidth=2
   ```

### Design Questions

#### Q1: Icon Mapping Strategy

**Option A: CSV Extension (Explicit Icons)**
```csv
name,label,x,y,w,h,fill_color,shape,icon
API,API Gateway,10,5,15,8,#dae8fc,rectangle,mxgraph.aws4.api_gateway
DB,Database,10,20,15,8,#f8cecc,cylinder,mxgraph.aws4.rds
```

**Option B: Shape-to-Icon Mapping**
```javascript
// In DrawioStyleHandler
const shapeIconMap = {
  'cylinder': 'mxgraph.aws4.database',
  'cloud': 'mxgraph.aws4.ec2',
  // etc.
};
```

**Option C: Icon Library Import**
```csv
name,label,x,y,w,h,icon_library,icon_name
API,API Gateway,10,5,15,8,aws4,api_gateway
DB,Database,10,20,15,8,aws4,rds
```

**Recommendation**: Start with Option A (explicit), provide Option B as fallback.

#### Q2: Style Definition Location

**Option A: Inline CSV**
```csv
name,label,x,y,w,h,drawio_style
API,API,10,5,15,8,"rounded=1;fillColor=#dae8fc;shape=rectangle"
```

**Option B: Separate Style Sheet**
```yaml
# styles/drawio-styles.yaml
node_styles:
  api:
    shape: rectangle
    rounded: true
    fillColor: "#dae8fc"
    icon: mxgraph.aws4.api_gateway
  
  database:
    shape: cylinder
    fillColor: "#f8cecc"
    icon: mxgraph.aws4.rds

# In CSV:
name,label,x,y,w,h,style_name
API,API Gateway,10,5,15,8,api
DB,Database,10,20,15,8,database
```

**Option C: Import from draw.io Library**
```javascript
// Load a .drawio file as template
const template = readDrawIOBytes(fs.readFileSync('styles/template.drawio'));
const styles = extractStyleLibrary(template);
```

**Recommendation**: Option B (style sheet) for reusability, with Option A for one-offs.

#### Q3: Icon Discovery

How do users find available icons?

**Option A: Documentation**
- Maintain list of common icons in `docs/DRAWIO-ICONS.md`
- Document format: `mxgraph.<library>.<icon>`

**Option B: CLI Tool**
```bash
node render-diagram.js --list-icons aws4
# Output:
# mxgraph.aws4.api_gateway
# mxgraph.aws4.lambda
# mxgraph.aws4.s3
# ...
```

**Option C: Interactive**
- Generate a sample .drawio with all icons
- Users browse in draw.io, copy style strings

**Recommendation**: Start with Option A, add Option C as reference file.

## CSV Format Extensions (Proposed)

### Minimal (MVP)

No changes - use existing CSV, map to draw.io defaults:

```csv
name,label,x,y,w,h,fill_color
API,API Gateway,10,5,15,8,#dae8fc
```

Maps to:
- shape: `rectangle`
- style: `rounded=0;whiteSpace=wrap;html=1;fillColor=#dae8fc`

### Enhanced (Icons Support)

Add optional `icon` column:

```csv
name,label,x,y,w,h,fill_color,icon
API,API Gateway,10,5,15,8,#dae8fc,mxgraph.aws4.api_gateway
DB,Database,10,20,15,8,#f8cecc,mxgraph.aws4.rds
```

### Full (Complete Style Control)

Add `drawio_style` for full customization:

```csv
name,label,x,y,w,h,drawio_style
API,API,10,5,15,8,"shape=mxgraph.aws4.api_gateway;fillColor=#dae8fc;rounded=1"
```

## Style Mapping Examples

### boxesandarrows → draw.io

| boxesandarrows | draw.io equivalent |
|----------------|-------------------|
| `fill_color: #dae8fc` | `fillColor=#dae8fc` |
| `shape: rectangle` | `shape=rectangle;rounded=0` |
| `shape: ellipse` | `shape=ellipse` |
| `shape: cylinder` | `shape=cylinder` |
| (no border) | `strokeColor=#000000;strokeWidth=1` |
| (no shadow) | `shadow=0` |

### Edge Styles

| boxesandarrows | draw.io equivalent |
|----------------|-------------------|
| straight line | `edgeStyle=none` |
| orthogonal | `edgeStyle=orthogonalEdgeStyle` |
| arrow | `endArrow=classic` |
| label | `value=Label Text` |

## CSV Format: Source-Aware Design

**Philosophy**: Don't hardcode what libraries/templates exist. Let users specify the SOURCE of their styles/icons.

### Core Columns (Existing)
```csv
name,label,x,y,w,h,fill_color,shape
API,Gateway,10,5,15,8,#dae8fc,rectangle
```

### Extension Columns (Optional, Added Later)

**Icon with Library Source:**
```csv
name,label,x,y,w,h,icon_library,icon_name
Lambda,Function,10,5,15,8,aws4,lambda_function
```
→ Resolves to `mxgraph.aws4.lambda_function`

**Template with Source File:**
```csv
name,label,x,y,w,h,template_source,template_name
API,Gateway,10,5,15,8,styles/aws.yaml,api_gateway
```
→ Loads from `styles/aws.yaml`, looks up `api_gateway` template

**Full Style Passthrough:**
```csv
name,label,x,y,w,h,drawio_style
Custom,Special,10,5,20,10,"shape=cloud;fillColor=#e1d5e7;shadow=1;"
```

### YAML Configuration Format

**styles/aws.yaml** (user-created when needed):
```yaml
library: aws4
prefix: mxgraph.aws4
templates:
  lambda_function:
    icon: lambda_function  # Combines with prefix → mxgraph.aws4.lambda_function
    fillColor: "#FF9900"
    width: 78
    height: 78
  
  api_gateway:
    icon: api_gateway
    fillColor: "#8C4FFF"
```

**styles/custom.yaml** (user-created for company-specific):
```yaml
library: custom
templates:
  my_service:
    shape: rectangle
    rounded: true
    fillColor: "#company-blue"
    strokeColor: "#company-dark"
```

## Implementation Phases

### Phase 1: MVP (Core Rendering) ✅ **START HERE**

**Goal**: Generate .drawio files from existing CSV with no changes required.

**Scope:**
- [ ] Install `@open-pencil/drawio` dependency
- [ ] Create `DrawioBuilder` with basic node/edge support
- [ ] Create `DrawioRenderer` extending `RendererBase`
- [ ] Add `-r drawio` option to CLI
- [ ] Map basic shapes: rectangle, ellipse, cylinder
- [ ] Map fill colors (hex)
- [ ] Map edge connections and labels
- [ ] Test: Generate .drawio from existing CSV
- [ ] Verify: Open in draw.io desktop app

**CSV Support**: Existing format only
```csv
name,label,x,y,w,h,fill_color,shape
```

**No new columns needed!**

**Deliverable**: Basic .drawio output with rectangles, colors, and edges that works TODAY.

---

### Phase 2: Icon Library Support (When You Discover What You Need)

**Goal**: Add draw.io icon support with flexible library sourcing.

**Scope:**
- [ ] Add `icon_library` and `icon_name` column parsing
- [ ] Create icon resolver: `{library}.{icon}` → `mxgraph.{library}.{icon}`
- [ ] Support common libraries: aws4, azure, gcp2, network
- [ ] Generate icon gallery tool (visual reference)
- [ ] Documentation: how to find icon names

**CSV Extension:**
```csv
name,label,x,y,w,h,icon_library,icon_name
Lambda,Process,10,5,15,8,aws4,lambda_function
```

**Deliverable**: Icon-enriched diagrams using draw.io native shapes.

---

### Phase 3: Template System (When You Want Reusability)

**Goal**: Allow users to define reusable style templates.

**Scope:**
- [ ] YAML template loader
- [ ] Add `template_source` and `template_name` column support
- [ ] Template inheritance/composition
- [ ] Template validation
- [ ] Example template libraries (AWS, Azure, etc.)

**CSV Extension:**
```csv
name,label,x,y,w,h,template_source,template_name
API,Gateway,10,5,15,8,styles/aws.yaml,api_gateway
```

**Deliverable**: DRY style definitions, company-wide consistency.

---

### Phase 4: Advanced Styling (Power User Features)

**Goal**: Full draw.io style control for edge cases.

**Scope:**
- [ ] Support `drawio_style` column for verbatim styles
- [ ] Support gradients, shadows, effects
- [ ] Edge routing options (orthogonal, curved, straight)
- [ ] Custom arrow styles
- [ ] Multi-line labels with formatting

**CSV Extension:**
```csv
name,label,x,y,w,h,drawio_style
Special,Node,10,5,20,10,"shape=cloud;fillColor=#e1d5e7;gradientColor=#9673a6;shadow=1;"
```

**Deliverable**: Full draw.io styling capabilities for complex diagrams.

---

### Phase 5: Polish & Tools

**Goal**: Developer experience improvements.

**Scope:**
- [ ] CLI: `--list-icons <library>` command
- [ ] Tool: Generate icon gallery .drawio files
- [ ] Tool: Extract icons from existing .drawio
- [ ] Tool: Validate templates
- [ ] Comprehensive documentation
- [ ] Integration tests
- [ ] Performance optimization

**Deliverable**: Production-ready, well-documented system.

## Open Questions

1. **Icon Library Distribution**
   - Are draw.io icons embedded in the file format?
   - Or are they references that require draw.io to render?
   - Do we need to bundle icon assets?

2. **Style Compatibility**
   - Can we round-trip: CSV → .drawio → edit in draw.io → export → still matches?
   - What styles are preserved vs. modified when users edit?

3. **Multi-Page Support**
   - Should we support multiple pages in one .drawio?
   - Use case: different views of same system?

4. **Layer Support**
   - draw.io supports layers (like Photoshop)
   - Use case: show/hide infrastructure layers?

5. **Collaboration Workflow**
   - User edits .drawio in draw.io, adds annotations
   - How do we handle updates to source CSV?
   - Version control strategy for .drawio files?

## Success Criteria

1. ✅ Generate .drawio files from existing CSV definitions
2. ✅ Files open correctly in draw.io desktop app
3. ✅ Nodes positioned exactly as in SVG output
4. ✅ Edges connect correctly between nodes
5. ✅ Colors and shapes match boxesandarrows intent
6. ✅ Team members can edit and re-export files
7. ✅ No manual XML editing required
8. ✅ Documentation clear enough for new users

## Dependencies

```json
{
  "dependencies": {
    "@open-pencil/drawio": "^0.17.0"
  }
}
```

## References

- **@open-pencil/drawio**: https://www.npmjs.com/package/@open-pencil/drawio
- **draw.io Desktop**: https://github.com/jgraph/drawio-desktop
- **mxGraph Documentation**: https://jgraph.github.io/mxgraph/
- **draw.io Shape Libraries**: Check draw.io's "More Shapes" menu

## Notes

- draw.io uses mxGraph format (XML-based)
- Files are human-readable when uncompressed
- Supports embedding images as data URIs
- Has extensive shape library beyond basic primitives
- Used by many organizations (AWS, Azure architecture diagrams)
