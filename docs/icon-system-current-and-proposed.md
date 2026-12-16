# Icon System: Current Implementation and Text Proposal

## Current Implementation (SVG & DrawIO)

### YAML Format
```yaml
---
type: node
name: icon_github
hide_label: true
label_below: GitHub
x: 5
y: 10
width: 3
height: 3
shape: custom          # Required for icon nodes
fill: none             # Transparent background
stroke: none           # No border
svg_shape: <image href="./icons/github.svg" width="3" height="3" />
```

### Key Pattern
- **shape**: Must be `custom`
- **svg_shape**: Contains XML-style image tag with `href` attribute
- **href**: Path to external SVG file (relative to working directory)
- Both **SVG** and **DrawIO** renderers parse this pattern

### How It Works

**SVG Renderer** (`src/renderers/svg-renderer.js:326-384`):
1. Checks if `node.shape === 'custom'` and `node.svg_shape` exists
2. Extracts href: `node.svg_shape.match(/href=["']([^"']+)["']/)`
3. Reads SVG file: `fs.readFileSync(svgPath, 'utf8')`
4. Extracts inner SVG content between `<svg>` tags
5. Applies transform/scale to fit node dimensions
6. Embeds as `<g transform="...">...</g>`

**DrawIO Renderer** (`src/renderers/drawio-renderer.js`):
- Same pattern: extracts href, reads SVG, embeds

### Real-World Usage

From `/Users/dav717/Library/CloudStorage/OneDrive-CSIRO/Documents/boxes/ai-roadmap/diagram-definitions/`:
- `gateway-icons.yaml` - 16 icon nodes
- `harnesses-icons.yaml` - 24 icon nodes

All follow identical pattern:
```yaml
shape: custom
fill: none
stroke: none
svg_shape: <image href="./icons/[name].svg" width="3" height="3" />
```

## Proposed Addition for Text Rendering

### Option A: Add `text_shape` Field (Parallel to svg_shape)

```yaml
---
type: node
name: icon_github
hide_label: true
label_below: GitHub
x: 5
y: 10
width: 3
height: 3
shape: custom
fill: none
stroke: none
svg_shape: <image href="./icons/github.svg" width="3" height="3" />
text_shape: ■              # NEW: Unicode character for text rendering
```

**Pros:**
- Parallel naming: `svg_shape` / `text_shape`
- Minimal change to existing files
- Clear separation

### Option B: Structured Icon Field (YAML nested)

```yaml
---
type: node
name: icon_github
hide_label: true
label_below: GitHub
x: 5
y: 10
width: 3
height: 3
shape: custom
fill: none
stroke: none
icon:                      # NEW: Structured icon field
  svg: ./icons/github.svg
  text: ■
  position: center
```

**Pros:**
- Cleaner structure
- Extensible (can add more properties)
- Removes XML-in-YAML

**Cons:**
- Breaking change (need migration)
- Different from current pattern

### Option C: Add text_shape, Keep svg_shape (Recommended)

**Backward Compatible - No Breaking Changes:**

```yaml
---
type: node
name: icon_github
hide_label: true
label_below: GitHub
x: 5
y: 10
width: 3
height: 3
shape: custom
fill: none
stroke: none
svg_shape: <image href="./icons/github.svg" width="3" height="3" />
text_shape: ■
```

**Implementation:**

```javascript
// src/renderers/text-renderer.js
renderNodeIcon(node) {
    // Only render icons for nodes with shape: custom
    if (node.shape !== 'custom') {
        return;
    }
    
    // Check for text_shape field
    const iconChar = node.text_shape;
    
    if (!iconChar) {
        // No text icon specified - skip
        return;
    }
    
    // Validate it's a safe 1-column character
    if (!this.isSafeTextChar(iconChar)) {
        console.warn(`Icon "${iconChar}" for node ${node.name} not safe for text rendering`);
        return;
    }
    
    // Calculate center position
    const iconRow = node.row + Math.floor(node.height / 2);
    const iconCol = node.col + Math.floor(node.width / 2);
    
    // Place character (1-column, no ANSI needed)
    this.canvas.setText(iconRow, iconCol, iconChar);
}

isSafeTextChar(char) {
    // Load from verified character list
    const SAFE_CHARS = require('./text-safe-characters');
    return SAFE_CHARS.includes(char);
}
```

## Migration Path

### Phase 1: Add text_shape Support (Backward Compatible)
- Add `text_shape` field to node schema
- Text renderer checks for `text_shape` on `shape: custom` nodes
- Existing files work without changes
- New files can add `text_shape` optionally

### Phase 2: Update Existing Icon Files
Add `text_shape` to existing icon YAML files:

```yaml
# Before
svg_shape: <image href="./icons/github.svg" width="3" height="3" />

# After (add one line)
svg_shape: <image href="./icons/github.svg" width="3" height="3" />
text_shape: ■
```

### Phase 3: Icon Mapping Library (Optional)
Create centralized icon mappings:

```javascript
// src/renderers/icon-library.js
const ICON_LIBRARY = {
    'github': { svg: './icons/github.svg', text: '■' },
    'database': { svg: './icons/database.svg', text: '◆' },
    'cache': { svg: './icons/cache.svg', text: '◇' },
    'server': { svg: './icons/server.svg', text: '■' },
    // ... etc
};
```

Then allow shorthand:
```yaml
shape: custom
icon: github  # Looks up in library
```

## CSV Format

For CSV files, add `text_shape` column:

```csv
name,x,y,width,height,shape,fill,stroke,svg_shape,text_shape,hide_label,label_below
icon_github,5,10,3,3,custom,none,none,"<image href=""./icons/github.svg"" width=""3"" height=""3"" />",■,true,GitHub
icon_database,10,10,3,3,custom,none,none,"<image href=""./icons/database.svg"" width=""3"" height=""3"" />",◆,true,Database
```

## Recommended Character Mappings

Based on verified 1-column characters:

```javascript
const ICON_MAPPINGS = {
    // Tech/Infrastructure
    'github': '■',
    'server': '■',
    'database': '◆',
    'cache': '◇',
    'queue': '□',
    'api': '▣',
    'mcp': '◈',
    'storage': '▪',
    
    // Tools
    'cog': '⚙',  // If available, else '●'
    'tools': '◆',
    'procedure': '◇',
    'process': '◈',
    
    // Actions
    'check': '✓',
    'error': '✗',
    'warning': '⚠',
    'info': '◉',
    
    // Security
    'padlock': '◆',
    'auth': '◆',
    'policy': '■',
    
    // Data
    'jack': '◇',      // connectors
    'cluster': '◈',   // models
    'chat': '◉',      // prompts
    'book': '■',      // skills/docs
    'rag': '◆',
    
    // Languages/Platforms
    'python': 'π',
    'vscode': '◇',
    'cursor': '◆',
    'claudecode': '■',
    'codex': '◇',
    'langchain': '◈',
    
    // Cloud
    'azure': '◇',
    'apigee': '◆',
    'finops': '$',
    'dlp': '◆',
    'monitoring': '◎',
};
```

## Example: Updated gateway-icons.yaml

```yaml
# Before (works with SVG/DrawIO only)
---
type: node
name: icon_github
hide_label: true
label_below: GitHub
shape: custom
fill: none
stroke: none
svg_shape: <image href="./icons/github.svg" width="3" height="3" />

# After (works with SVG/DrawIO/Text)
---
type: node
name: icon_github
hide_label: true
label_below: GitHub
shape: custom
fill: none
stroke: none
svg_shape: <image href="./icons/github.svg" width="3" height="3" />
text_shape: ■
```

## Implementation Checklist

- [ ] Add `text_shape` field to node schema
- [ ] Update text renderer to check `shape: custom` nodes
- [ ] Add `isSafeTextChar()` validation
- [ ] Load safe character list from `text-safe-characters.md`
- [ ] Add icon position calculation (center by default)
- [ ] Handle missing/invalid `text_shape` gracefully
- [ ] Update documentation
- [ ] Add `text_shape` to example files
- [ ] Create icon mapping reference
- [ ] Add CLI flag: `--show-text-icons` (default: true)

## Questions for Decision

1. **Field name:** `text_shape` (parallel to `svg_shape`) or `text_icon` or `icon_text`?
2. **Required vs Optional:** Should `text_shape` be required when `shape: custom`? Or optional (skip icon if missing)?
3. **Position:** Always center? Or support `icon_position` field?
4. **Fallback:** What if `text_shape` character not safe? Skip icon? Use ASCII fallback?
5. **Migration:** Update existing 40+ icon nodes in ai-roadmap immediately? Or gradually?

## Recommendation

**Use `text_shape` field** (Option C):
- Minimal change, maximum compatibility
- Parallel naming with `svg_shape`
- Optional (backward compatible)
- Easy to add to existing files
- Text renderer handles gracefully if missing

**Next Steps:**
1. Implement text renderer icon support
2. Create character mapping guide
3. Update one example file to test
4. If works well, update ai-roadmap icon files
