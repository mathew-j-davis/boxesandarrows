# Text Icon Characters - What Works

## The Solution: Geometric Shapes with ANSI Cursor Control

**Discovery**: ANSI save/restore cursor codes work perfectly with 1-column geometric shapes!

```javascript
const icon = `\x1B[s★\x1B[u\x1B[1C`;  // Save, write star, restore, move 1 col
```

## Verified Working Characters (1-column width)

### Already In Use
- `▲` U+25B2 - Up arrow (we use this)
- `▼` U+25BC - Down arrow (we use this)
- `◀` U+25C0 - Left arrow (we use this)
- `▶` U+25B6 - Right arrow (we use this)
- `●` U+25CF - Black circle (we use this)
- `○` U+25CB - White circle (we use this)
- `·` U+00B7 - Middle dot (we use this for dotted lines)

### Available for Icons (TESTED - WORK!)
- `✓` U+2713 - Check mark ✅
- `●` U+25CF - Black circle ✅
- `★` U+2605 - Black star ✅
- `◆` U+25C6 - Black diamond ✅

### Additional Safe Geometric Shapes
- `✗` U+2717 - Ballot X (error/failure)
- `☆` U+2606 - White star (outline)
- `◇` U+25C7 - White diamond (outline)
- `■` U+25A0 - Black square
- `□` U+25A1 - White square
- `▸` U+25B8 - Right-pointing triangle
- `◂` U+25C2 - Left-pointing triangle
- `▴` U+25B4 - Up-pointing triangle
- `▾` U+25BE - Down-pointing triangle
- `◉` U+25C9 - Fisheye (circle with dot)
- `◎` U+25CE - Bullseye
- `⬢` U+2B22 - Hexagon
- `⬡` U+2B21 - Hexagon outline

### Math/Technical Symbols
- `×` U+00D7 - Multiplication (error)
- `+` U+002B - Plus (add)
- `−` U+2212 - Minus (remove)
- `≈` U+2248 - Almost equal (approx)
- `∞` U+221E - Infinity
- `Σ` U+03A3 - Summation
- `π` U+03C0 - Pi

### Card Suits
- `♠` U+2660 - Spade
- `♥` U+2665 - Heart
- `♦` U+2666 - Diamond
- `♣` U+2663 - Club

## Does NOT Work (2+ column width)

### Emoji (all fail)
- `🖥️` Computer emoji - 2 columns, visual overflow
- `💾` Floppy disk - 2 columns, visual overflow
- `👤` Person - 2 columns, visual overflow
- `🔴` Red circle - 2 columns, visual overflow
- `📦` Package - 2 columns, visual overflow
- `⚡` Lightning - 2 columns, visual overflow (varies by terminal)

**All emoji fail** because they render wider than their cursor position.

## Implementation with ANSI

```javascript
class TextCanvas {
    setIconChar(row, col, icon) {
        // For 1-column geometric shapes that work
        const savePos = '\x1B[s';
        const restorePos = '\x1B[u';
        const forward1 = '\x1B[1C';
        
        // Sequence: save position, write icon, restore, move 1 forward
        const sequence = `${savePos}${icon}${restorePos}${forward1}`;
        
        this.setText(row, col, sequence);
    }
}
```

## CSV Integration

```csv
name,x,y,width,height,shape,label,icon
server,0,0,3,2,rectangle,Server,★
database,5,0,3,2,rectangle,Database,◆
error,0,3,3,2,rectangle,Error,✗
success,5,3,3,2,rectangle,Success,✓
```

## Character Categories by Use Case

### Status Indicators
- ✓ Success
- ✗ Failure
- ● In progress
- ○ Pending
- ◉ Active
- ◎ Selected

### Priority/Importance
- ★ High priority
- ☆ Low priority
- ▲ Urgent
- ▼ Deferred

### Node Types
- ◆ Database
- ■ Server
- ◇ Service
- □ Cache
- ⬢ Container

### Directions
- ▶ Right/Next
- ◀ Left/Previous
- ▲ Up/Parent
- ▼ Down/Child
- ▸ Forward
- ◂ Back

## Recommendation

**Use geometric shapes, NOT emoji** for grid-based text rendering.

Advantages:
- ✓ Reliable 1-column width across terminals
- ✓ ANSI cursor control works perfectly
- ✓ Grid alignment preserved
- ✓ Large selection available
- ✓ Already proven to work

Disadvantages vs emoji:
- Less colorful (monochrome)
- Fewer options (but still plenty)
- Less "fun" looking

But for professional diagram rendering, geometric shapes are the ONLY reliable choice.
