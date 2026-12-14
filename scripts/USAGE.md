# Quick Start Guide

## Using the Scripts in VS Code

### Method 1: Command Palette (Recommended)

1. Open a shape XML file or library XML file in the editor
2. Press `Cmd+Shift+P` (macOS) or `Ctrl+Shift+P` (Windows/Linux)
3. Type "Tasks: Run Task"
4. Select one of:
   - **Encode draw.io shape** - Encodes current file, saves as `*-library.xml`
   - **Encode draw.io shape (to stdout)** - Shows encoded output in terminal
   - **Decode draw.io library** - Decodes current file, shows output in terminal
   - **Decode draw.io library (to files)** - Decodes to `decoded-shapes/` directory

### Method 2: Terminal

```bash
# In VS Code, open Terminal (View → Terminal) or Cmd+`

# Encode a shape
node scripts/encode-shape.js path/to/shape.xml path/to/output-library.xml

# Decode a library
node scripts/decode-shape.js path/to/library.xml

# Decode to files
node scripts/decode-shape.js path/to/library.xml path/to/output-dir/
```

## Workflow Examples

### Creating a New Custom Shape

1. Create a shape XML file (e.g., `my-shape.xml`):
   ```xml
   <shape name="myshape" w="100" h="100" aspect="fixed" strokewidth="inherit">
     <connections>
       <constraint x="0.5" y="0" perimeter="0" name="N"/>
       <constraint x="0.5" y="1" perimeter="0" name="S"/>
     </connections>
     <background>
       <path>
         <move x="0" y="0"/>
         <line x="100" y="0"/>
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

2. Encode it:
   ```bash
   node scripts/encode-shape.js my-shape.xml my-library.xml
   ```

3. Load `my-library.xml` in draw.io:
   - Open draw.io Desktop
   - File → Open Library from → File System
   - Select `my-library.xml`

### Reverse-Engineering an Existing Shape

1. Find a working library (e.g., `sample-stencils-libd.xml`)

2. Decode it:
   ```bash
   node scripts/decode-shape.js sample-stencils-libd.xml decoded-shapes/
   ```

3. Edit the decoded XML files

4. Re-encode:
   ```bash
   node scripts/encode-shape.js decoded-shapes/server-rack.xml my-library.xml
   ```

### Debugging a Shape That Shows as a Box

1. Decode your library to verify the stencil XML:
   ```bash
   node scripts/decode-shape.js problem-library.xml
   ```

2. Compare with a working shape:
   ```bash
   node scripts/decode-shape.js test-output/sample-stencils-libd.xml
   ```

3. Check for differences in:
   - `aspect` attribute (should be `"fixed"` for most shapes)
   - Path commands (must have `<close/>` to close the path)
   - Foreground section (needs `<fillstroke/>`)

## Common Issues

### Shape shows as a box/rectangle

**Possible causes:**
- Missing `<close/>` in path
- Incorrect `aspect` attribute
- Path coordinates outside 0-100 range (unless w/h adjusted)
- Missing `<fillstroke/>` in foreground

**Solution:** Decode a working shape and compare the structure.

### "Invalid file data" error in draw.io

**Cause:** The library file format is incorrect.

**Solution:** Ensure the output has `<mxlibrary>[...]</mxlibrary>` wrapper.

### Script fails with encoding error

**Cause:** Shape XML contains invalid characters or is malformed.

**Solution:** Validate the XML structure, ensure all tags are properly closed.

## File Naming Conventions

- Shape definitions: `*-shape.xml` (e.g., `cross-shape.xml`)
- Encoded libraries: `*-library.xml` (e.g., `cross-library.xml`)
- Decoded outputs: `decoded-shapes/*.xml`

## See Also

- `README.md` - Full documentation
- `../test-output/sample-stencils-libd.xml` - Working examples
- https://github.com/jgraph/drawio/wiki/Shapes-and-Stencils - Official docs
