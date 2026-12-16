# Icon System Design - Unified Input for SVG, DrawIO, and Text

## Goal
Single CSV/YAML input file that specifies icons for all three rendering formats:
- **SVG**: External SVG files or embedded shapes
- **DrawIO**: Images or shapes
- **Text**: Unicode characters (1-column verified symbols)

## Proposed CSV Schema

### Option 1: Separate Columns (Explicit)

```csv
name,x,y,width,height,shape,label,icon_svg,icon_text
server,0,0,3,2,rectangle,Server,./icons/server.svg,■
database,5,0,3,2,rectangle,Database,./icons/database.svg,◆
cache,10,0,3,2,rectangle,Cache,./icons/cache.svg,◇
queue,0,3,3,2,rectangle,Queue,./icons/queue.svg,□
error,5,3,3,2,rectangle,Error,./icons/error.svg,✗
success,10,3,3,2,rectangle,Success,./icons/check.svg,✓
```

**Columns:**
- `icon_svg` - Path to SVG file for SVG/DrawIO rendering
- `icon_text` - Unicode character for text rendering

### Option 2: Single Icon Column with Format Detection

```csv
name,x,y,width,height,shape,label,icon
server,0,0,3,2,rectangle,Server,./icons/server.svg|■
database,5,0,3,2,rectangle,Database,./icons/database.svg|◆
cache,10,0,3,2,rectangle,Cache,./icons/cache.svg|◇
```

**Format:** `icon_svg|icon_text` (pipe-separated)
- Before `|` = SVG path
- After `|` = Text character

### Option 3: Icon Mapping File (Centralized)

**nodes.csv:**
```csv
name,x,y,width,height,shape,label,icon_name
server,0,0,3,2,rectangle,Server,server
database,5,0,3,2,rectangle,Database,database
cache,10,0,3,2,rectangle,Cache,cache
```

**icon-map.json:**
```json
{
  "server": {
    "svg": "./icons/server.svg",
    "text": "■",
    "description": "Server node"
  },
  "database": {
    "svg": "./icons/database.svg",
    "text": "◆",
    "description": "Database storage"
  },
  "cache": {
    "svg": "./icons/cache.svg",
    "text": "◇",
    "description": "Cache layer"
  }
}
```

## YAML Schema (Recommended)

```yaml
nodes:
  - name: server
    x: 0
    y: 0
    width: 3
    height: 2
    shape: rectangle
    label: Server
    icon:
      svg: ./icons/server.svg
      text: ■
      position: center  # top, center, bottom
      
  - name: database
    x: 5
    y: 0
    width: 3
    height: 2
    shape: rectangle
    label: Database
    icon:
      svg: ./icons/database.svg
      text: ◆
      position: center
```

## Implementation in Renderers

### SVG Renderer (Existing Pattern)

```javascript
// src/renderers/svg-renderer.js
renderNode(node) {
    // Check for icon (priority order)
    const iconPath = node.icon?.svg || node.icon_svg || node.svg_shape;
    
    if (iconPath) {
        // Load and embed SVG icon
        const svgContent = fs.readFileSync(iconPath, 'utf8');
        // ... existing SVG embedding logic
    }
}
```

### Text Renderer (New)

```javascript
// src/renderers/text-renderer.js
renderNodeIcon(node) {
    // Check for text icon (priority order)
    const iconChar = node.icon?.text || node.icon_text || node.text_char;
    
    if (iconChar) {
        // Validate it's a safe 1-column character
        if (this.isSafeTextChar(iconChar)) {
            const iconRow = node.row + Math.floor(node.height / 2);
            const iconCol = node.col + Math.floor(node.width / 2);
            
            // For 1-column chars, no ANSI needed
            this.canvas.setText(iconRow, iconCol, iconChar);
        } else {
            console.warn(`Icon "${iconChar}" not safe for text rendering`);
        }
    }
}

isSafeTextChar(char) {
    // Check against verified 1-column character list
    const safeChars = '─│┌┐└┘▲▼◀▶●○■□◆◇★☆✓✗...'; // Full list
    return safeChars.includes(char);
}
```

### DrawIO Renderer

```javascript
// src/renderers/drawio-renderer.js
renderNode(node) {
    const iconPath = node.icon?.svg || node.icon_svg;
    
    if (iconPath) {
        // DrawIO image embedding
        // ... similar to SVG
    }
}
```

## Icon Position Options

```yaml
icon:
  position: center  # Where in the node to place icon
  # Options: top, center, bottom, top-left, top-right, etc.
```

**Text Rendering:**
```javascript
calculateIconPosition(node, position) {
    const baseRow = node.row;
    const baseCol = node.col;
    
    switch(position) {
        case 'top':
            return { row: baseRow + 1, col: baseCol + Math.floor(node.width / 2) };
        case 'center':
            return { row: baseRow + Math.floor(node.height / 2), 
                     col: baseCol + Math.floor(node.width / 2) };
        case 'bottom':
            return { row: baseRow + node.height - 2, 
                     col: baseCol + Math.floor(node.width / 2) };
        case 'top-left':
            return { row: baseRow + 1, col: baseCol + 1 };
        // ... etc
    }
}
```

## Fallback Strategy

### When Icon Not Available

```yaml
icon:
  svg: ./icons/server.svg
  text: ■
  fallback_text: S  # ASCII fallback if ■ not supported
  fallback_svg: ./icons/generic.svg  # Generic icon if specific not found
```

```javascript
renderNodeIcon(node) {
    let iconChar = node.icon?.text;
    
    // Try primary text icon
    if (iconChar && this.isSafeTextChar(iconChar)) {
        this.canvas.setText(row, col, iconChar);
        return;
    }
    
    // Try fallback
    iconChar = node.icon?.fallback_text;
    if (iconChar && this.isSafeTextChar(iconChar)) {
        this.canvas.setText(row, col, iconChar);
        return;
    }
    
    // No icon - just label
}
```

## Migration Strategy

### Phase 1: Backward Compatible (Immediate)
Support existing patterns:
- `svg_shape` → reads as `icon.svg`
- Add `icon_text` → reads as `icon.text`
- Add `text_char` → reads as `icon.text`

### Phase 2: New Format (Recommended)
Encourage YAML with structured `icon` block:
```yaml
icon:
  svg: path/to/icon.svg
  text: ◆
  position: center
```

### Phase 3: Icon Library
Provide built-in icon mappings:
```csv
name,x,y,width,height,shape,label,icon_name
server,0,0,3,2,rectangle,Server,@server
```

Where `@server` looks up in built-in library:
```json
{
  "@server": { "svg": "builtin://server.svg", "text": "■" },
  "@database": { "svg": "builtin://database.svg", "text": "◆" },
  "@cache": { "svg": "builtin://cache.svg", "text": "◇" }
}
```

## Recommended Icon Characters by Category

```javascript
const ICON_LIBRARY = {
    // Infrastructure
    server: '■',
    database: '◆',
    cache: '◇',
    queue: '□',
    storage: '▪',
    network: '◈',
    
    // Status
    success: '✓',
    error: '✗',
    warning: '⚠',
    info: '◉',
    pending: '◎',
    
    // Actions
    start: '▶',
    stop: '■',
    pause: '▮',
    next: '▸',
    previous: '◂',
    
    // Priority
    high: '★',
    medium: '☆',
    low: '·',
    
    // Data flow
    input: '▼',
    output: '▲',
    process: '◆',
    decision: '◇',
    
    // User/Entity
    user: '●',
    group: '◉',
    external: '○',
    
    // Math/Logic
    sum: 'Σ',
    delta: 'Δ',
    infinite: '∞',
    function: 'ƒ'
};
```

## Example: Complete Diagram

**diagram.yaml:**
```yaml
metadata:
  title: System Architecture
  renderer_options:
    text:
      show_icons: true
      icon_position: center
    svg:
      icon_size: 24
      
nodes:
  - name: web
    x: 0
    y: 0
    width: 3
    height: 2
    shape: rectangle
    label: Web Server
    icon:
      svg: ./icons/server.svg
      text: ■
      
  - name: db
    x: 5
    y: 0
    width: 3
    height: 2
    shape: rectangle
    label: Database
    icon:
      svg: ./icons/database.svg
      text: ◆
      
  - name: cache
    x: 10
    y: 0
    width: 3
    height: 2
    shape: rectangle
    label: Redis Cache
    icon:
      svg: ./icons/cache.svg
      text: ◇

edges:
  - from: web
    to: db
    label: Query
    end_arrow: arrow
  - from: web
    to: cache
    label: Get/Set
    end_arrow: arrow
```

**Output:**

**SVG:** Icons from `./icons/*.svg` files
**Text:** 
```
┌─────────┐    ┌─────────┐    ┌─────────┐
│         │    │         │    │         │
│Web■Server───▶Database◆│───▶Redis◇Cache│
│         │    │         │    │         │
└─────────┘    └─────────┘    └─────────┘
```

## Decision Matrix

| Approach | Pros | Cons | Recommendation |
|----------|------|------|----------------|
| Separate columns | Simple, explicit | More columns | ✓ CSV format |
| Pipe-separated | Compact | Parsing complexity | Medium |
| Mapping file | Centralized, reusable | Extra file | ✓ Large projects |
| YAML nested | Clean structure | YAML only | ✓ Best for new |

## Recommendation

**For CSV:** Use separate columns (`icon_svg`, `icon_text`)
**For YAML:** Use nested structure (`icon: { svg, text }`)
**For compatibility:** Support all formats with priority order

This gives maximum flexibility while keeping each format clean and readable.
