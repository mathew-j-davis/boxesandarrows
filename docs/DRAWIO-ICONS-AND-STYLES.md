# Draw.io Icons and Styles Reference

## Overview

This document describes how draw.io handles icons, shapes, and styles, and how we can leverage them in boxesandarrows.

## Icon Libraries

### How draw.io Icons Work

Draw.io includes **hundreds of built-in icon libraries** referenced by name in the style string:

```
style="shape=mxgraph.{library}.{icon_name};fillColor=#FF9900;"
```

**Example:**
```
shape=mxgraph.aws4.lambda_function
shape=mxgraph.aws4.rds_instance
shape=mxgraph.azure.storage_blob
shape=mxgraph.gcp2.compute_engine
```

### Available Icon Libraries

Draw.io ships with these icon collections:

#### Cloud Providers

| Library | Prefix | Examples |
|---------|--------|----------|
| AWS 4 | `mxgraph.aws4.*` | lambda_function, s3, rds_instance, ec2, api_gateway, dynamodb, sqs, sns |
| AWS 3 | `mxgraph.aws3.*` | (older AWS icons) |
| Azure | `mxgraph.azure.*` | storage_blob, vm, sql_database, functions, app_service |
| GCP 2 | `mxgraph.gcp2.*` | compute_engine, cloud_storage, bigquery, cloud_functions |

#### Technology & Infrastructure

| Library | Prefix | Examples |
|---------|--------|----------|
| Networking | `mxgraph.network.*` | router, switch, firewall, server, workstation |
| Cisco | `mxgraph.cisco.*` | router, switch, firewall |
| Kubernetes | `mxgraph.kubernetes.*` | pod, service, deployment |
| Docker | `mxgraph.docker.*` | container, image |

#### Basic Shapes

| Shape | Style |
|-------|-------|
| Rectangle | `shape=rectangle` |
| Rounded Rectangle | `shape=rectangle;rounded=1` |
| Ellipse | `shape=ellipse` |
| Circle | `shape=ellipse;aspect=fixed` |
| Diamond | `shape=rhombus` |
| Parallelogram | `shape=parallelogram` |
| Hexagon | `shape=hexagon` |
| Triangle | `shape=triangle` |
| Cylinder | `shape=cylinder` |
| Cloud | `shape=cloud` |
| Actor | `shape=umlActor` |
| Component | `shape=component` |

### Icon Discovery Methods

#### Method 1: Inspect Existing Files

Create a diagram in draw.io with icons, save it, then read the XML:

```bash
grep -o 'shape=mxgraph\.[^;]*' diagram.drawio
```

#### Method 2: draw.io Desktop "More Shapes" Menu

1. Open draw.io
2. File → More Shapes...
3. Browse categories (AWS, Azure, GCP, Networking, etc.)
4. Enable libraries you want
5. Create test diagram with icons
6. Save and inspect XML to see shape names

#### Method 3: Generate Icon Gallery

We can create a tool to generate a `.drawio` file with all common icons labeled:

```bash
node tools/generate-icon-gallery.js --library aws4 -o gallery-aws.drawio
```

This creates a visual reference you can open in draw.io.

## Style Format

### Style String Structure

Draw.io styles are semicolon-separated `key=value` pairs:

```
style="key1=value1;key2=value2;key3=value3;"
```

### Common Style Properties

#### Node (Vertex) Styles

| Property | Values | Description |
|----------|--------|-------------|
| `shape` | `rectangle`, `ellipse`, `mxgraph.aws4.*`, etc. | Shape or icon |
| `fillColor` | `#RRGGBB` | Fill color (hex) |
| `strokeColor` | `#RRGGBB` | Border color |
| `strokeWidth` | `1`, `2`, `3`, etc. | Border thickness |
| `rounded` | `0`, `1` | Rounded corners |
| `dashed` | `0`, `1` | Dashed border |
| `shadow` | `0`, `1` | Drop shadow |
| `glass` | `0`, `1` | Glass effect |
| `gradientColor` | `#RRGGBB` | Gradient end color |
| `gradientDirection` | `north`, `south`, `east`, `west` | Gradient direction |
| `opacity` | `0-100` | Transparency |
| `fontSize` | `12`, `14`, etc. | Label font size |
| `fontColor` | `#RRGGBB` | Label text color |
| `fontStyle` | `0` (normal), `1` (bold), `2` (italic), `4` (underline) | Text style |
| `align` | `left`, `center`, `right` | Horizontal text align |
| `verticalAlign` | `top`, `middle`, `bottom` | Vertical text align |
| `whiteSpace` | `wrap`, `nowrap` | Text wrapping |
| `html` | `0`, `1` | HTML formatting in label |

#### Edge Styles

| Property | Values | Description |
|----------|--------|-------------|
| `edgeStyle` | `orthogonalEdgeStyle`, `elbowEdgeStyle`, `entityRelationEdgeStyle`, `none` | Routing algorithm |
| `curved` | `0`, `1` | Curved edges |
| `rounded` | `0`, `1` | Rounded corners |
| `orthogonalLoop` | `0`, `1` | Loop for orthogonal edges |
| `jettySize` | `auto`, `10`, `20`, etc. | Orthogonal edge jut distance |
| `startArrow` | `none`, `classic`, `block`, `diamond`, `oval`, `open` | Source arrow |
| `endArrow` | `none`, `classic`, `block`, `diamond`, `oval`, `open` | Target arrow |
| `strokeColor` | `#RRGGBB` | Line color |
| `strokeWidth` | `1`, `2`, etc. | Line thickness |
| `dashed` | `0`, `1` | Dashed line |
| `dashPattern` | `1 2`, `5 5`, etc. | Dash pattern |

### Example Style Strings

#### Basic Rectangle
```
shape=rectangle;fillColor=#dae8fc;strokeColor=#6c8ebf;rounded=0;whiteSpace=wrap;html=1;
```

#### AWS Lambda Icon
```
shape=mxgraph.aws4.lambda_function;fillColor=#FF9900;strokeColor=none;
```

#### Database Cylinder
```
shape=cylinder;fillColor=#f8cecc;strokeColor=#b85450;whiteSpace=wrap;html=1;
```

#### Rounded Box with Shadow
```
shape=rectangle;rounded=1;fillColor=#fff2cc;strokeColor=#d6b656;shadow=1;glass=1;
```

#### Gradient Cloud
```
shape=cloud;fillColor=#e1d5e7;gradientColor=#9673a6;strokeColor=#9673a6;
```

#### Orthogonal Edge with Arrow
```
edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;endArrow=classic;
```

#### Dashed Edge
```
edgeStyle=orthogonalEdgeStyle;rounded=0;dashed=1;dashPattern=5 5;strokeWidth=2;endArrow=open;
```

## Integration Strategies

### Strategy 1: CSV Extension (Icon Column)

Add `icon` column to nodes.csv:

```csv
name,label,x,y,w,h,fill_color,icon
Lambda,Process,10,5,15,8,#FF9900,mxgraph.aws4.lambda_function
RDS,Database,10,20,15,12,#3B48CC,mxgraph.aws4.rds_instance
S3,Storage,30,5,15,8,#569A31,mxgraph.aws4.s3
```

**Pros:**
- Explicit and clear
- Full control per node
- Easy to understand

**Cons:**
- Requires knowing icon names
- More verbose CSV

### Strategy 2: Style Templates

Define reusable style templates:

```yaml
# styles/icons.yaml
templates:
  aws_lambda:
    shape: mxgraph.aws4.lambda_function
    fillColor: "#FF9900"
    width: 78  # AWS icons have specific aspect ratios
    height: 78
  
  aws_rds:
    shape: mxgraph.aws4.rds_instance
    fillColor: "#3B48CC"
    width: 78
    height: 78
  
  basic_service:
    shape: rectangle
    rounded: true
    fillColor: "#dae8fc"
    strokeColor: "#6c8ebf"
```

Then in CSV:

```csv
name,label,x,y,template
Lambda,Process,10,5,aws_lambda
RDS,Database,10,20,aws_rds
API,Gateway,30,5,basic_service
```

**Pros:**
- DRY (don't repeat yourself)
- Consistent styling
- Easy to update all instances

**Cons:**
- Requires maintaining template library
- Less obvious from CSV alone

### Strategy 3: Shape-to-Icon Mapping

Automatic mapping based on shape names:

```javascript
// In DrawioStyleHandler
const shapeIconMap = {
  'lambda': 'mxgraph.aws4.lambda_function',
  'database': 'mxgraph.aws4.rds_instance',
  'storage': 'mxgraph.aws4.s3',
  'api': 'mxgraph.aws4.api_gateway',
  'queue': 'mxgraph.aws4.sqs'
};
```

CSV stays simple:

```csv
name,label,x,y,w,h,shape
Lambda,Process,10,5,15,8,lambda
RDS,Database,10,20,15,12,database
```

**Pros:**
- Minimal CSV changes
- Semantic naming
- Easy to extend

**Cons:**
- Limited to predefined mappings
- Need conventions

### Strategy 4: Full Style Passthrough

Add `drawio_style` column for complete control:

```csv
name,label,x,y,w,h,drawio_style
Lambda,Process,10,5,15,8,"shape=mxgraph.aws4.lambda_function;fillColor=#FF9900;"
RDS,Database,10,20,15,12,"shape=mxgraph.aws4.rds_instance;fillColor=#3B48CC;"
```

**Pros:**
- Maximum flexibility
- No mapping needed
- Direct control

**Cons:**
- Verbose
- Requires knowing draw.io style syntax
- Error-prone

## Recommended Approach

**Hybrid Strategy:**

1. **Default**: Use basic shapes with colors (current CSV format works)
2. **Template**: Support `template` column for common patterns
3. **Icon**: Support `icon` column for explicit icon references
4. **Passthrough**: Support `drawio_style` for full customization

**Priority order** (first match wins):
```
1. drawio_style (if present) → use verbatim
2. icon (if present) → build style with icon
3. template (if present) → load from template library
4. shape + fill_color → map to draw.io basic shape
```

**Example CSV:**

```csv
name,label,x,y,w,h,fill_color,shape,icon,template,drawio_style
Lambda,Lambda,10,5,15,8,,,aws_lambda,,
RDS,Database,10,20,15,12,,cylinder,,,
API,API,30,5,15,8,#dae8fc,rectangle,,,
Custom,Special,50,5,20,10,,,,,shape=cloud;fillColor=#e1d5e7;shadow=1;
```

## Implementation: DrawioStyleHandler

```javascript
class DrawioStyleHandler {
  constructor(options = {}) {
    this.templates = loadTemplates(options.templatePath);
    this.shapeMap = loadShapeMap(options.shapeMapPath);
  }
  
  buildNodeStyle(node) {
    // Priority 1: Explicit draw.io style
    if (node.drawio_style) {
      return node.drawio_style;
    }
    
    // Priority 2: Template reference
    if (node.template && this.templates[node.template]) {
      return this._templateToStyle(this.templates[node.template]);
    }
    
    // Priority 3: Explicit icon
    if (node.icon) {
      return this._iconToStyle(node);
    }
    
    // Priority 4: Shape mapping
    if (node.shape && this.shapeMap[node.shape]) {
      return this._shapeToStyle(node);
    }
    
    // Fallback: Basic rectangle
    return this._basicStyle(node);
  }
  
  _iconToStyle(node) {
    const parts = [
      `shape=${node.icon}`,
      node.fill_color ? `fillColor=${node.fill_color}` : null,
      `strokeColor=none`,
      `html=1`
    ].filter(Boolean);
    
    return parts.join(';') + ';';
  }
  
  _templateToStyle(template) {
    // Convert template object to style string
    return Object.entries(template)
      .filter(([k]) => !['width', 'height'].includes(k))
      .map(([k, v]) => `${k}=${v}`)
      .join(';') + ';';
  }
  
  _shapeToStyle(node) {
    const icon = this.shapeMap[node.shape];
    if (icon) {
      return this._iconToStyle({ ...node, icon });
    }
    return this._basicStyle(node);
  }
  
  _basicStyle(node) {
    const parts = [
      `shape=${node.shape || 'rectangle'}`,
      `rounded=${node.rounded || '0'}`,
      `whiteSpace=wrap`,
      `html=1`
    ];
    
    if (node.fill_color) {
      parts.push(`fillColor=${node.fill_color}`);
    }
    if (node.stroke_color) {
      parts.push(`strokeColor=${node.stroke_color}`);
    }
    
    return parts.join(';') + ';';
  }
}
```

## Icon Library Files

We should create reference files for common icon libraries:

### icons/aws4.yaml
```yaml
# AWS4 Icon Library
# Extracted from draw.io AWS4 stencil
library: mxgraph.aws4
icons:
  # Compute
  lambda_function: { name: "Lambda", category: "Compute", colors: ["#FF9900"] }
  ec2_instance: { name: "EC2", category: "Compute", colors: ["#FF9900"] }
  
  # Storage
  s3: { name: "S3", category: "Storage", colors: ["#569A31"] }
  s3_bucket: { name: "S3 Bucket", category: "Storage", colors: ["#569A31"] }
  
  # Database
  rds_instance: { name: "RDS", category: "Database", colors: ["#3B48CC"] }
  dynamodb: { name: "DynamoDB", category: "Database", colors: ["#3B48CC"] }
  
  # Networking
  api_gateway: { name: "API Gateway", category: "Networking", colors: ["#8C4FFF"] }
  elb: { name: "Load Balancer", category: "Networking", colors: ["#8C4FFF"] }
  
  # Messaging
  sqs: { name: "SQS", category: "Messaging", colors: ["#FF4F8B"] }
  sns: { name: "SNS", category: "Messaging", colors: ["#FF4F8B"] }
```

### icons/azure.yaml
```yaml
library: mxgraph.azure
icons:
  vm: { name: "Virtual Machine", category: "Compute" }
  functions: { name: "Functions", category: "Compute" }
  storage_blob: { name: "Blob Storage", category: "Storage" }
  sql_database: { name: "SQL Database", category: "Database" }
  app_service: { name: "App Service", category: "Web" }
```

## Tools to Build

### 1. Icon Gallery Generator

```bash
node tools/generate-icon-gallery.js \
  --library aws4 \
  --output gallery-aws4.drawio

node tools/generate-icon-gallery.js \
  --library azure \
  --output gallery-azure.drawio
```

Generates a `.drawio` file with all icons in a grid, labeled, that you can open in draw.io as a visual reference.

### 2. Icon Extractor

```bash
node tools/extract-icons.js \
  --input my-diagram.drawio \
  --output icons-used.txt

# Output:
# mxgraph.aws4.lambda_function
# mxgraph.aws4.s3
# mxgraph.aws4.rds_instance
```

Extracts all icon shapes from an existing `.drawio` file.

### 3. Style Inspector

```bash
node tools/inspect-styles.js --input my-diagram.drawio

# Output:
# Node: Lambda
#   Style: shape=mxgraph.aws4.lambda_function;fillColor=#FF9900;
#   
# Node: Database
#   Style: shape=cylinder;fillColor=#f8cecc;strokeColor=#b85450;
```

Shows all styles used in a diagram.

## Testing Strategy

### Manual Test Process

1. **Create test CSV** with various icon types
2. **Generate .drawio** using DrawioRenderer
3. **Open in draw.io** desktop app
4. **Verify:**
   - Icons render correctly
   - Positions match SVG output
   - Colors are correct
   - Edges connect properly
5. **Edit in draw.io** (move nodes, change colors)
6. **Re-export** as SVG/PNG from draw.io
7. **Compare** with original SVG from boxesandarrows

### Automated Tests

```javascript
// tests/drawio-renderer.test.js
describe('DrawioRenderer', () => {
  it('should map basic shapes to draw.io styles', () => {
    const node = { shape: 'rectangle', fill_color: '#dae8fc' };
    const style = styleHandler.buildNodeStyle(node);
    expect(style).toContain('shape=rectangle');
    expect(style).toContain('fillColor=#dae8fc');
  });
  
  it('should handle AWS icons', () => {
    const node = { icon: 'mxgraph.aws4.lambda_function' };
    const style = styleHandler.buildNodeStyle(node);
    expect(style).toContain('shape=mxgraph.aws4.lambda_function');
  });
  
  it('should load templates', () => {
    const node = { template: 'aws_lambda' };
    const style = styleHandler.buildNodeStyle(node);
    expect(style).toContain('mxgraph.aws4.lambda_function');
  });
});
```

## Questions for Discussion

1. **Template Library Scope**
   - Should we include comprehensive AWS/Azure/GCP templates?
   - Or keep it minimal and let users define their own?

2. **Icon Discovery UX**
   - Is generating visual galleries sufficient?
   - Or do we need interactive CLI tool?

3. **Style Override Precedence**
   - Is the proposed priority order (drawio_style > icon > template > shape) correct?

4. **CSV Complexity**
   - Are we adding too many columns?
   - Should some be in separate config files?

5. **Icon Versioning**
   - AWS has aws3 and aws4 libraries
   - How do we handle library evolution?

6. **Custom Icons**
   - Should we support embedding custom images?
   - draw.io supports `shape=image;image=data:image/svg+xml,...`

7. **Style Validation**
   - Should we validate style strings before writing?
   - Or let draw.io handle invalid styles?

## Next Steps

1. **Review this document** and decide on integration strategy
2. **Choose icon libraries** to support initially (AWS4? Azure? Both?)
3. **Define template format** (YAML? JSON? JavaScript?)
4. **Prototype DrawioStyleHandler** with basic shape mapping
5. **Create sample .drawio files** manually to test icon rendering
6. **Test icon references** (do they work without internet?)
7. **Build icon gallery generator** as first tool
8. **Implement DrawioRenderer** with style support

## References

- **mxGraph Style Reference**: https://jgraph.github.io/mxgraph/docs/js-api/files/util/mxConstants-js.html
- **draw.io Shape Libraries**: Check "More Shapes" in draw.io desktop
- **AWS Icon Guide**: AWS Architecture Icons (official)
- **Azure Icon Guide**: Azure Architecture Icons (official)
