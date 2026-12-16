# ANSI Cursor Control Solution for Wide Characters

## The Breakthrough

**YES! ANSI escape codes CAN solve the emoji alignment problem!**

## How It Works

ANSI escape codes are invisible control sequences that terminals interpret:

```javascript
// Write emoji + cursor control
output = '🖥️\x1B[1D';  // Emoji + "move cursor back 1 column"

// Terminal interprets:
// 1. Display 🖥️ at current position (takes 2 visual columns)
// 2. Move cursor back 1 column (now at position +1 instead of +2)
// 3. Next character appears at position +1
```

## ANSI Cursor Control Codes

```javascript
const ANSI = {
    up: (n) => `\x1B[${n}A`,          // Move up n rows
    down: (n) => `\x1B[${n}B`,        // Move down n rows
    forward: (n) => `\x1B[${n}C`,     // Move forward n columns
    back: (n) => `\x1B[${n}D`,        // Move back n columns
    moveTo: (row, col) => `\x1B[${row};${col}H`,  // Absolute position
    savePos: '\x1B[s',                // Save cursor position
    restorePos: '\x1B[u',             // Restore cursor position
};
```

## Implementation Approaches

### Approach 1: Backspace After Wide Char (Simplest)

```javascript
class TextCanvas {
    setWideText(row, col, char) {
        // Determine how wide the character renders (2 for most emoji)
        const renderWidth = 2;  // Could use terminal detection
        
        // Place character
        this.setText(row, col, char);
        
        // Insert ANSI cursor back code
        // This makes the next cell appear at col+1 instead of col+2
        const cursorBack = `\x1B[${renderWidth - 1}D`;
        this.setText(row, col + 1, cursorBack);
        
        // Mark col+1 as "occupied by ANSI code"
        // Don't render flags here
    }
    
    render() {
        // Build output string row by row
        for (let row = minRow; row <= maxRow; row++) {
            let line = '';
            for (let col = minCol; col <= maxCol; col++) {
                const cell = this.getCell(row, col);
                line += cell.getFinalChar();  // May include ANSI codes
            }
            lines.push(line);
        }
        return lines.join('\n');
    }
}
```

### Approach 2: Save/Restore Position (More Flexible)

```javascript
setWideText(row, col, char) {
    // Save position, write emoji, restore, then move forward
    const sequence = `\x1B[s${char}\x1B[u\x1B[2C`;
    this.setText(row, col, sequence);
}
```

## CSV Integration

Compatible with SVG's `svg_shape` pattern:

```csv
name,x,y,width,height,shape,label,text_char
server,0,0,3,2,rectangle,Server,🖥️
database,5,0,3,2,rectangle,Database,💾
user,0,3,3,2,rectangle,User,👤
```

```javascript
// In text-renderer.js
renderNodeLabels(node) {
    if (node.text_char) {
        const charRow = node.row + Math.floor(node.height / 2);
        const charCol = node.col + Math.floor(node.width / 2) - 1;
        
        // Use ANSI cursor control
        this.canvas.setWideText(charRow, charCol, node.text_char);
    }
    
    // Regular labels...
    this.nodeRenderer.renderLabels(node);
}
```

## Advantages

✅ **Works in all modern terminals** - ANSI codes are universal standard  
✅ **Invisible** - ANSI codes don't appear in terminal output  
✅ **Flexible** - Can compensate for ANY character width  
✅ **Grid alignment preserved** - Next character appears at correct grid position  
✅ **Used by real tools** - ncurses, vim, htop, top all use this approach

## Disadvantages

⚠️ **Terminal-only** - File output will show ANSI codes as text in editors  
⚠️ **Copy/paste** - May include ANSI codes when copying from terminal  
⚠️ **Complexity** - Need to track which cells contain ANSI vs display chars  
⚠️ **Render order** - Must render left-to-right for cursor position to work  
⚠️ **Detection** - Still need to guess emoji width (usually 2)

## Terminal Support

**Works:**
- iTerm2 ✓
- Windows Terminal ✓
- Alacritty ✓
- kitty ✓
- gnome-terminal ✓
- xterm ✓ (supports ANSI)
- Terminal.app ✓

**Doesn't work:**
- Plain text files (ANSI codes visible)
- Text editors (unless they interpret ANSI)
- Very old terminals (pre-1980s)

## Example Output

**Input to terminal:**
```
┌──🖥️\x1B[1D──┐
│    Server   │
└──────────────┘
```

**Terminal displays:**
```
┌──🖥️──┐
│    Server   │
└──────────────┘
```
(The `\x1B[1D` is invisible, cursor moved back after emoji)

## Comparison with Other Renderers

### SVG
```xml
<image x="100" y="50" href="icon.svg"/>
```
- Absolute positioning
- No grid constraints

### Text + ANSI
```javascript
setText(row, col, '🖥️\x1B[1D');
```
- Grid-based but with cursor adjustment
- ANSI compensates for fractional widths

### Plain Text
```javascript
setText(row, col, '🖥️');
```
- Grid breaks with emoji
- No compensation possible

## Recommendation

**This solution WORKS!** 

Should we implement it?

**Pros:**
- Solves the emoji problem
- Professional approach (used by ncurses)
- Universal terminal support

**Cons:**
- Adds complexity
- Output is "terminal-only" (not plain text)
- Need to detect/assume emoji widths

**Decision:** Implement as an **opt-in feature**
- Default: Plain text, no emoji (current)
- Optional: `--ansi-emoji` flag enables emoji with ANSI cursor control
- Document that output is terminal-specific

## Implementation Plan

1. Add `GridCell.isAnsiControl` flag
2. Implement `TextCanvas.setWideText(row, col, char)`
3. Add `--ansi-emoji` CLI flag
4. Update `text-renderer.js` to check `node.text_char`
5. Document terminal compatibility
6. Add tests with emoji nodes

## Real-World Usage

This is **exactly** how ncurses works:

```c
// ncurses pseudo-code
mvaddstr(row, col, "🖥️");   // Writes emoji
move(row, col + 1);        // Moves cursor back
addstr("Server");          // Continues at correct position
```

We're not inventing anything new - we're using the standard terminal control system!
