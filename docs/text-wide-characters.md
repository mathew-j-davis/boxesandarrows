# Wide Character Support in Text Rendering

## Problem
Emojis and some Unicode characters have display width of 2 columns in monospace terminals, breaking grid alignment.

## Solution Architecture

### 1. Character Width Detection
```javascript
// src/renderers/text-char-width.js
function getCharWidth(char) {
    // Most emojis are 2 columns wide
    // Basic ASCII is 1 column
    // Some combining chars are 0 width
    
    const codePoint = char.codePointAt(0);
    
    // Emoji ranges (most common)
    if (codePoint >= 0x1F300 && codePoint <= 0x1F9FF) return 2; // Emojis
    if (codePoint >= 0x2600 && codePoint <= 0x26FF) return 2;   // Misc symbols
    if (codePoint >= 0x2700 && codePoint <= 0x27BF) return 2;   // Dingbats
    
    // CJK characters (Chinese, Japanese, Korean)
    if (codePoint >= 0x4E00 && codePoint <= 0x9FFF) return 2;   // CJK Unified
    if (codePoint >= 0x3400 && codePoint <= 0x4DBF) return 2;   // CJK Extension A
    
    // Combining characters (zero width)
    if (codePoint >= 0x0300 && codePoint <= 0x036F) return 0;   // Combining diacriticals
    
    // Default to 1 for ASCII and most chars
    return 1;
}
```

### 2. GridCell Enhancement
```javascript
class GridCell {
    constructor(registry = null) {
        this.flagLayers = new Map();
        this.row = 0;
        this.col = 0;
        this.text = null;
        
        // NEW: Track if this cell is a wide character continuation
        this.isWideCharContinuation = false;
        this.wideCharOrigin = null; // {row, col} of the actual character
        
        this.registry = registry || defaultRegistry;
    }
    
    getFinalChar() {
        // If this is a continuation cell, render as space
        if (this.isWideCharContinuation) {
            return '';  // Empty string - the wide char from origin will overflow here
        }
        
        // Priority 1: Text overlay
        if (this.text !== null) {
            return this.text;
        }
        
        // Priority 2: Use registry
        return this.registry.selectCharacter(this.flagLayers, this.row, this.col);
    }
}
```

### 3. TextCanvas Wide Character Method
```javascript
class TextCanvas {
    /**
     * Set wide character (emoji, CJK) that occupies multiple columns
     * @param {number} row - Row position
     * @param {number} col - Column position (leftmost)
     * @param {string} char - Wide character to place
     */
    setWideText(row, col, char) {
        const width = getCharWidth(char);
        
        if (width === 1) {
            // Normal character, use regular setText
            this.setText(row, col, char);
            return;
        }
        
        // Place the character at origin
        const originCell = this._getCell(row, col);
        originCell.setText(char);
        
        // Mark continuation cells
        for (let i = 1; i < width; i++) {
            const contCell = this._getCell(row, col + i);
            contCell.isWideCharContinuation = true;
            contCell.wideCharOrigin = { row, col };
            contCell.setText(null); // Clear any text
            contCell.flagLayers.clear(); // Clear any flags
        }
    }
}
```

### 4. CSV Integration (like SVG's svg_shape)
```csv
name,x,y,width,height,shape,label,text_char
server,0,0,3,2,rectangle,Server,🖥️
database,5,0,3,2,rectangle,Database,💾
user,0,3,3,2,rectangle,User,👤
```

### 5. Node Rendering with Emoji
```javascript
// In text-renderer.js
renderNodeLabels(node) {
    // Check for text_char property (like SVG's svg_shape)
    if (node.text_char) {
        const charRow = node.row + Math.floor(node.height / 2);
        const charCol = node.col + Math.floor(node.width / 2) - 1; // Center, offset for wide char
        
        this.canvas.setWideText(charRow, charCol, node.text_char);
    }
    
    // Regular label rendering...
    this.nodeRenderer.renderLabels(node);
}
```

## Comparison with SVG/Drawio

### SVG (absolute positioning)
```javascript
// svg-renderer.js line 326-378
case 'custom':
    if (node.svg_shape) {
        const hrefMatch = node.svg_shape.match(/href=["']([^"']+)["']/);
        // Reads external SVG file, embeds with transform
        // No grid constraints
    }
```

### Text (grid positioning)
```javascript
// text-renderer.js (proposed)
if (node.text_char) {
    // Must respect grid + track wide char spans
    this.canvas.setWideText(row, col, node.text_char);
}
```

## Limitations & Trade-offs

### ✅ What Works
- 2-column emojis render correctly
- Grid alignment preserved
- Existing flags/lines don't overlap
- Compatible with node/edge labels

### ⚠️ What's Tricky
- **Font inconsistency**: Terminal fonts render emoji widths differently
  - Some terminals: emoji = 2 cols
  - Some terminals: emoji = 1 col (broken)
  - Some terminals: emoji = 1.5 cols (really broken)
  
- **Solution**: Document that text output with emojis requires a terminal with proper emoji width support (most modern terminals)

### ❌ Known Issues
- Cannot guarantee perfect alignment across all terminals
- Wide characters at edges may cause line wrapping
- Combining characters (accents) may not render correctly

## Recommended Approach

**For now:** Use simple ASCII art or box-drawing characters only (what we currently do)
**Future:** Implement `setWideText()` with clear documentation about terminal requirements

## Alternative: Placeholder System
Instead of embedding emojis directly, use placeholders:

```csv
name,x,y,width,height,shape,label,icon
server,0,0,3,2,rectangle,Server,[💻]
```

Then in rendering:
```javascript
if (node.icon) {
    // Render as text: "[💻]" (always 4 chars)
    // User can manually replace with emoji later
}
```

This guarantees alignment but requires post-processing.

## Variable-Width Spaces - Do They Help?

**Short answer: NO**

Unicode provides variable-width spaces:
- U+2002 EN SPACE (~0.5 em)
- U+2004 THREE-PER-EM SPACE (~0.33 em)
- U+2009 THIN SPACE (~0.2 em)
- U+200A HAIR SPACE (~0.1 em)

**Why they don't solve the problem:**

1. **Terminal-dependent rendering**
   - These spaces ALSO have font/terminal-dependent widths
   - They're not guaranteed to be exact fractions
   - Many terminals render them identically to normal spaces

2. **Cannot query actual widths**
   - No API to ask "how wide did you render that emoji?"
   - Cannot calculate compensating space needed
   - Different terminals = different emoji widths + different space widths

3. **Example of failure:**
   ```
   Terminal A: 🖥️ (1.7 col) + THIN (0.2 col) = 1.9 col ≠ 2.0 col
   Terminal B: 🖥️ (1.8 col) + THIN (0.15 col) = 1.95 col ≠ 2.0 col
   Terminal C: 🖥️ (2.1 col) + THIN (0.25 col) = 2.35 col ≠ 2.0 col
   ```

4. **HTML/CSS can do this, terminals cannot**
   - HTML: `<span style="width: 1.7ch">🖥️</span>` (exact control)
   - Terminal: no width control, font dictates everything

**Conclusion:** Variable-width spaces are ALSO fractional and unpredictable, so they cannot compensate for fractional emoji widths. The fundamental problem remains unsolvable in terminal text rendering.
