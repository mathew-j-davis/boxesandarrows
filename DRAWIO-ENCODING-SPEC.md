# Draw.io Portable Library Encoding Specification

**Definitive guide to creating custom shape libraries for draw.io desktop app**

---

## Overview

Draw.io portable libraries use a triple-encoded format where shape definitions (stencils) are compressed, encoded, and embedded within mxGraphModel XML, which is itself compressed and encoded.

This document describes the **EXACT** encoding requirements discovered through systematic debugging.

---

## File Format Structure

### Top Level: mxlibrary XML

```xml
<mxlibrary>[
  {
    "xml": "<base64-encoded-compressed-data>",
    "w": 100,
    "h": 100,
    "aspect": "fixed",
    "title": "Shape Name",
    "tags": "optional search tags"
  }
]</mxlibrary>
```

**Requirements:**
- Must have `<mxlibrary>` wrapper tags
- Contains a JSON array of shape entries
- Each entry MUST have `xml`, `w`, `h` fields
- `aspect` should be `"fixed"` for most custom shapes
- `title` is displayed in the library panel

---

## Encoding Process

### Level 1: Shape XML → Stencil Encoding

**Input:** Raw shape XML
```xml
<shape name="cross" w="100" h="100" aspect="fixed" strokewidth="inherit">
  <connections>...</connections>
  <background>...</background>
  <foreground>...</foreground>
</shape>
```

**Process:**
1. **Deflate** using raw deflate (no zlib header/footer)
   ```javascript
   const deflated = zlib.deflateRawSync(Buffer.from(shapeXml, 'utf-8'));
   ```

2. **Base64 encode** the deflated data
   ```javascript
   const base64 = deflated.toString('base64');
   ```

3. **Minimal URL encode** - CRITICAL: Only encode problematic characters
   ```javascript
   // Leave +, /, = UNENCODED
   // Only encode characters that break URLs
   const stencilEncoded = base64.replace(/[^A-Za-z0-9+/=]/g, function(c) {
     return '%' + c.charCodeAt(0).toString(16).toUpperCase();
   });
   ```

**Output:** Stencil string like `hZHdDsIg...` (not `hZHdDsIg%2B...`)

---

### Level 2: mxGraphModel → Library Entry

**Input:** mxGraphModel with embedded stencil
```xml
<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="2" value="" style="shape=stencil(STENCIL_HERE);" vertex="1" parent="1"><mxGeometry width="100" height="100" as="geometry"/></mxCell></root></mxGraphModel>
```

**Process:**
1. **Full URL encode** the entire mxGraphModel string
   ```javascript
   const modelUrlEncoded = encodeURIComponent(mxGraphModel);
   ```

2. **Deflate** the URL-encoded string
   ```javascript
   const modelDeflated = zlib.deflateRawSync(Buffer.from(modelUrlEncoded, 'utf-8'));
   ```

3. **Base64 encode** the deflated data
   ```javascript
   const modelBase64 = modelDeflated.toString('base64');
   ```

**Output:** Goes into the `"xml"` field of the library entry

---

## Critical Encoding Differences

### ❌ WRONG: Standard encodeURIComponent()

```javascript
// This encodes TOO MUCH and breaks draw.io
const stencilEncoded = encodeURIComponent(base64);
// Result: "hZHdDsIg%2B%2FwA%3D"  ← Wrong! + and = are encoded
```

### ✅ CORRECT: Minimal URL encoding

```javascript
// Only encode problematic characters, leave base64-safe chars alone
const stencilEncoded = base64.replace(/[^A-Za-z0-9+/=]/g, function(c) {
  return '%' + c.charCodeAt(0).toString(16).toUpperCase();
});
// Result: "hZHdDsIg+/wA="  ← Correct! + and = are NOT encoded
```

**Why this matters:** Draw.io's decoder expects base64-safe characters (`+`, `/`, `=`) to remain unencoded in the stencil value. Full URL encoding causes the shape to render as a box.

---

## Shape XML Structure

### Required Structure

```xml
<shape name="shapename" w="100" h="100" aspect="fixed" strokewidth="inherit">
  <connections>
    <!-- Connection points (optional but recommended) -->
    <constraint x="0.5" y="0" perimeter="0" name="N"/>
    <constraint x="1" y="0.5" perimeter="0" name="E"/>
    <constraint x="0.5" y="1" perimeter="0" name="S"/>
    <constraint x="0" y="0.5" perimeter="0" name="W"/>
  </connections>
  
  <background>
    <!-- Main shape geometry - defines the outline -->
    <path>
      <move x="40" y="0"/>
      <line x="60" y="0"/>
      <line x="60" y="40"/>
      <line x="100" y="40"/>
      <!-- ... more lines ... -->
      <close/>  <!-- REQUIRED to close the path -->
    </path>
  </background>
  
  <foreground>
    <!-- Rendering commands - REQUIRED -->
    <fillstroke/>
    <!-- Optional: additional decorations -->
  </foreground>
</shape>
```

### Critical Requirements

1. **aspect="fixed"** - Most custom shapes should use this
2. **strokewidth="inherit"** - Allows user to control stroke width
3. **`<close/>`** - MUST close all paths in `<background>`
4. **`<fillstroke/>`** - REQUIRED in `<foreground>` to render the shape
5. **Coordinates** - Use 0-100 range (normalized to w/h)

### Path Commands

| Command | Usage | Example |
|---------|-------|---------|
| `<move x="50" y="0"/>` | Move to position without drawing | Start point |
| `<line x="100" y="50"/>` | Draw line to position | Straight edge |
| `<close/>` | Close path back to start | End of path |
| `<arc rx="7" ry="7" ... x="100" y="32"/>` | Draw arc (SVG-style) | Curved edge |

### Shape Commands (in `<background>` or `<foreground>`)

| Command | Usage | Example |
|---------|-------|---------|
| `<rect x="0" y="0" w="100" h="100"/>` | Rectangle | Box shape |
| `<roundrect x="0" y="0" w="100" h="100" arcsize="6"/>` | Rounded rectangle | Rounded box |
| `<ellipse x="35" y="35" w="30" h="30"/>` | Ellipse/circle | Decoration |

### Rendering Commands (in `<foreground>`)

| Command | Purpose |
|---------|---------|
| `<fillstroke/>` | Fill and stroke the shape (REQUIRED) |
| `<stroke/>` | Stroke only (for decorations) |
| `<fill/>` | Fill only |
| `<dashed dashed="1"/>` | Set dashed line style |

---

## Common Mistakes & Solutions

### Shape Renders as a Box/Rectangle

**Causes:**
1. ❌ Used full `encodeURIComponent()` on stencil value
2. ❌ Missing `<close/>` in path
3. ❌ Missing `<fillstroke/>` in foreground
4. ❌ Used `aspect="variable"` instead of `aspect="fixed"`
5. ❌ Incorrect encoding order (must be deflate→base64→urlencode for stencil)

**Solution:** Use the exact encoding process documented above

### "Invalid file data" Error

**Causes:**
1. ❌ Missing `<mxlibrary>` wrapper tags
2. ❌ Invalid JSON in the array
3. ❌ Missing required fields (`xml`, `w`, `h`)

**Solution:** Validate the JSON structure and wrapper tags

### Shape Loads but Doesn't Show Geometry

**Causes:**
1. ❌ Path commands use wrong coordinate system
2. ❌ Missing `<close/>` tag
3. ❌ Empty `<background>` section

**Solution:** Ensure paths use 0-100 coordinate range and are properly closed

---

## Working Examples

### Simple Triangle

**Shape XML:**
```xml
<shape name="triangle" w="100" h="100" aspect="fixed" strokewidth="inherit">
  <connections>
    <constraint x="0.5" y="0" perimeter="0"/>
    <constraint x="0" y="1" perimeter="0"/>
    <constraint x="1" y="1" perimeter="0"/>
  </connections>
  <background>
    <path>
      <move x="50" y="0"/>
      <line x="100" y="100"/>
      <line x="0" y="100"/>
      <close/>
    </path>
  </background>
  <foreground>
    <fillstroke/>
  </foreground>
</shape>
```

**Result:** Clean triangle shape with 3 connection points

### Cross Shape

**Shape XML:**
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

**Result:** Plus/cross shape with 4 cardinal connection points

### Diamond with Center Circle

**Shape XML:**
```xml
<shape name="gateway" w="100" h="100" aspect="fixed" strokewidth="inherit">
  <connections>
    <constraint x="0.5" y="0" perimeter="0"/>
    <constraint x="1" y="0.5" perimeter="0"/>
    <constraint x="0.5" y="1" perimeter="0"/>
    <constraint x="0" y="0.5" perimeter="0"/>
  </connections>
  <background>
    <path>
      <move x="50" y="0"/>
      <line x="100" y="50"/>
      <line x="50" y="100"/>
      <line x="0" y="50"/>
      <close/>
    </path>
  </background>
  <foreground>
    <fillstroke/>
    <ellipse x="35" y="35" w="30" h="30"/>
    <stroke/>
  </foreground>
</shape>
```

**Result:** Diamond outline with filled circle decoration in center

---

## Verification Process

### Encode → Decode → Compare

To verify your encoding is correct:

1. **Encode your shape:**
   ```bash
   node scripts/encode-shape.js my-shape.xml my-library.xml
   ```

2. **Decode it back:**
   ```bash
   node scripts/decode-shape.js my-library.xml
   ```

3. **Compare:** The decoded XML should match your original exactly

4. **Test in draw.io:**
   - File → Open Library from → File System
   - Select your library file
   - Drag shape onto canvas

### Debug Process

If a shape doesn't work:

1. **Decode a working shape** to see the correct structure
2. **Compare your encoding** byte-by-byte with working examples
3. **Verify URL encoding** - check that `+`, `/`, `=` are NOT encoded in stencil
4. **Check shape XML** - ensure `<close/>`, `<fillstroke/>`, and `aspect="fixed"`
5. **Test progressively** - start with simple shapes (triangle), then add complexity

---

## Implementation Reference

### Complete Encoding Function

```javascript
const zlib = require('zlib');

function encodeShapeToLibrary(shapeXml, title, width, height, aspect = 'fixed') {
  // Step 1: Encode the stencil
  const deflated = zlib.deflateRawSync(Buffer.from(shapeXml, 'utf-8'));
  const base64 = deflated.toString('base64');
  
  // CRITICAL: Minimal URL encoding only
  const stencilEncoded = base64.replace(/[^A-Za-z0-9+/=]/g, function(c) {
    return '%' + c.charCodeAt(0).toString(16).toUpperCase();
  });

  // Step 2: Create mxGraphModel with stencil
  const mxGraphModel = `<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="2" value="" style="shape=stencil(${stencilEncoded});" vertex="1" parent="1"><mxGeometry width="${width}" height="${height}" as="geometry"/></mxCell></root></mxGraphModel>`;

  // Step 3: Encode the mxGraphModel
  const modelUrlEncoded = encodeURIComponent(mxGraphModel);
  const modelDeflated = zlib.deflateRawSync(Buffer.from(modelUrlEncoded, 'utf-8'));
  const modelBase64 = modelDeflated.toString('base64');

  // Step 4: Create library entry
  const entry = {
    xml: modelBase64,
    w: width,
    h: height,
    aspect: aspect,
    title: title
  };

  // Step 5: Wrap in mxlibrary format
  return `<mxlibrary>${JSON.stringify([entry], null, 2)}</mxlibrary>\n`;
}
```

### Complete Decoding Function

```javascript
const zlib = require('zlib');

function decodeLibraryToShape(libraryXml) {
  // Step 1: Extract JSON from mxlibrary wrapper
  const jsonMatch = libraryXml.match(/<mxlibrary>([\s\S]+)<\/mxlibrary>/);
  const entries = JSON.parse(jsonMatch[1]);
  const entry = entries[0];

  // Step 2: Decode mxGraphModel
  const buffer1 = Buffer.from(entry.xml, 'base64');
  const inflated1 = zlib.inflateRawSync(buffer1);
  const mxGraphModel = decodeURIComponent(inflated1.toString('utf-8'));

  // Step 3: Extract stencil value
  const stencilMatch = mxGraphModel.match(/shape=stencil\(([^)]+)\)/);
  const stencilEncoded = stencilMatch[1];

  // Step 4: Decode stencil
  const stencilUrlDecoded = decodeURIComponent(stencilEncoded);
  const buffer2 = Buffer.from(stencilUrlDecoded, 'base64');
  const inflated2 = zlib.inflateRawSync(buffer2);
  const shapeXml = inflated2.toString('utf-8');

  return shapeXml;
}
```

---

## Tools

This project includes complete encoding/decoding scripts:

- `scripts/encode-shape.js` - Encode shape XML → library
- `scripts/decode-shape.js` - Decode library → shape XML
- `.vscode/tasks.json` - VS Code task integration

**Usage:**
```bash
# Encode
node scripts/encode-shape.js my-shape.xml my-library.xml

# Decode
node scripts/decode-shape.js my-library.xml

# VS Code: Cmd+Shift+P → "Tasks: Run Task"
```

---

## Key Takeaways

1. ✅ **Use minimal URL encoding** for stencil values (leave `+`, `/`, `=` unencoded)
2. ✅ **Use full URL encoding** for mxGraphModel (use standard `encodeURIComponent()`)
3. ✅ **Close all paths** with `<close/>` in `<background>`
4. ✅ **Include `<fillstroke/>`** in `<foreground>`
5. ✅ **Use `aspect="fixed"`** for custom shapes
6. ✅ **Test progressively** from simple to complex shapes
7. ✅ **Decode working shapes** to learn the correct structure

---

## References

- Official docs: https://github.com/jgraph/drawio/wiki/Shapes-and-Stencils
- Working examples: `test-output/sample-stencils-libd.xml`
- Debug progression: `test-output/debug-01-*.xml` through `debug-05-*.xml`

---

**Version:** 1.0  
**Last Updated:** 2026-12-10  
**Verified Working:** draw.io Desktop 24.7.17
