# Draw.io Shape Encoding/Decoding Scripts

Utilities for encoding and decoding draw.io portable library shapes.

## Scripts

### encode-shape.js

Converts a shape XML definition into a portable draw.io library file.

**Usage:**
```bash
node encode-shape.js <shape-xml-file> [output-library-file]
```

**Examples:**
```bash
# Create a library file
node encode-shape.js my-shape.xml my-library.xml

# Output to stdout
node encode-shape.js my-shape.xml

# Pipe to file
node encode-shape.js my-shape.xml > my-library.xml
```

**Input Format:**

The shape XML should be a single `<shape>` element:

```xml
<shape name="cross" w="100" h="100" aspect="fixed" strokewidth="inherit">
  <connections>
    <constraint x="0.5" y="0" perimeter="0" name="N"/>
    <constraint x="1" y="0.5" perimeter="0" name="E"/>
    <constraint x="0.5" y="1" perimeter="0" name="S"/>
    <constraint x="0" y="0.5" perimeter="0" name="W"/>
  </connections>
  <background>
    <path>
      <move x="40" y="0"/>
      <line x="60" y="0"/>
      <line x="60" y="40"/>
      <line x="100" y="40"/>
      <line x="100" y="60"/>
      <line x="60" y="60"/>
      <line x="60" y="100"/>
      <line x="40" y="100"/>
      <line x="40" y="60"/>
      <line x="0" y="60"/>
      <line x="0" y="40"/>
      <line x="40" y="40"/>
      <close/>
    </path>
  </background>
  <foreground>
    <fillstroke/>
  </foreground>
</shape>
```

**Output Format:**

Creates an `<mxlibrary>` file that can be imported into draw.io desktop:

```xml
<mxlibrary>[
  {
    "xml": "jVLZjptAEPwap...",
    "w": 100,
    "h": 100,
    "aspect": "fixed",
    "title": "cross"
  }
]</mxlibrary>
```

### decode-shape.js

Extracts shape XML definitions from a portable draw.io library file.

**Usage:**
```bash
node decode-shape.js <library-file> [output-directory]
```

**Examples:**
```bash
# Output to stdout
node decode-shape.js my-library.xml

# Save to files in a directory
node decode-shape.js my-library.xml decoded-shapes/

# Pipe to file
node decode-shape.js my-library.xml > decoded.txt
```

**Output:**

When outputting to a directory, creates one `.xml` file per shape containing the decoded stencil XML.

When outputting to stdout, displays all shapes with metadata.

## Shape XML Structure

### Basic Elements

- `<shape>` - Root element with attributes:
  - `name` - Shape identifier
  - `w`, `h` - Default width and height
  - `aspect` - `"fixed"` or `"variable"`
  - `strokewidth` - Usually `"inherit"`

- `<connections>` - Connection points (constraints)
  - `<constraint>` - Single connection point with `x`, `y` (0-1 normalized), `perimeter`, `name`

- `<background>` - Main shape geometry (outline)

- `<foreground>` - Additional decorations, fills, strokes

### Drawing Commands

**Path commands** (in `<path>` element):
- `<move x="..." y="..."/>` - Move to position
- `<line x="..." y="..."/>` - Draw line to position
- `<arc rx="..." ry="..." x-axis-rotation="..." large-arc-flag="..." sweep-flag="..." x="..." y="..."/>` - Draw arc
- `<close/>` - Close path

**Shape commands:**
- `<rect x="..." y="..." w="..." h="..."/>` - Rectangle
- `<roundrect x="..." y="..." w="..." h="..." arcsize="..."/>` - Rounded rectangle
- `<ellipse x="..." y="..." w="..." h="..."/>` - Ellipse

**Rendering commands:**
- `<fillstroke/>` - Fill and stroke the previous path/shape
- `<stroke/>` - Stroke only
- `<fill/>` - Fill only
- `<dashed dashed="1"/>` - Set dashed line style

## Encoding Format

The portable library format uses triple encoding:

1. **Shape XML** → deflate → base64 → urlencode → **stencil value**
2. **mxGraphModel** (containing `shape=stencil(...)`) → urlencode → deflate → base64 → **xml field**
3. **Library entry** (JSON with xml field) → `<mxlibrary>[...]</mxlibrary>`

## VS Code Integration

See `.vscode/tasks.json` for configured tasks:

- **Tasks: Run Task** → "Encode draw.io shape"
- **Tasks: Run Task** → "Decode draw.io library"

## Examples

See `../test-output/` for example files:
- `sample-stencils-libd.xml` - Working library with server rack and diamond shapes
- `cross-*.xml` - Various cross shape attempts
