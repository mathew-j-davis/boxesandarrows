# Text Icon Rendering Feature

## Overview

The `icon_text` feature allows you to place Unicode characters or text strings inside nodes when rendering diagrams in text format. This is compatible with the same input files used for SVG and DrawIO rendering.

## Usage

### CSV Format

```csv
name,x,y,width,height,shape,label_above,icon_text,icon_text_x_offset,icon_text_y_offset
server,0,0,10,3,rectangle,Server,■,1,1
database,12,0,10,3,rectangle,Database,◆,5c,1c
cache,24,0,10,3,rectangle,Cache,◇,9,1
```

### YAML Format

```yaml
nodes:
  - name: server
    x: 0
    y: 0
    width: 10
    height: 3
    shape: rectangle
    label_above: Server
    icon_text: ■
    icon_text_x_offset: 1
    icon_text_y_offset: 1
    
  - name: database
    x: 12
    y: 0
    width: 10
    height: 3
    shape: rectangle
    label_above: Database
    icon_text: ◆
    icon_text_x_offset: 5c
    icon_text_y_offset: 1c
```

## Fields

### `icon_text`
The character or text string to display as an icon.

**Examples:**
- Single Unicode character: `■`, `◆`, `◇`, `★`, `●`, `○`
- Multi-character string: `[API]`, `[DB]`, `</>`, `{}`
- ASCII fallback: `S`, `D`, `C`, `*`

### `icon_text_x_offset`
Horizontal position of the icon within the node.

**Formats:**
- **Numeric**: Distance in characters from left edge
  - `0` = left edge
  - `1` = one character from left
  - `5` = five characters from left
  
- **Centered**: Use `Nc` where N is any number (the number is ignored, 'c' means center)
  - `1c`, `5c`, `10c` all mean horizontally centered
  - Multi-character strings are centered as a whole

**Default:** Centered if not specified

### `icon_text_y_offset`
Vertical position of the icon within the node.

**Formats:**
- **Numeric**: Distance in rows from top edge
  - `0` = top edge
  - `1` = one row from top
  - `3` = three rows from top
  
- **Centered**: Use `Nc` where N is any number (the number is ignored, 'c' means center)
  - `1c`, `2c`, `5c` all mean vertically centered

**Default:** Centered if not specified

## Positioning Examples

### Top-Left Corner
```csv
icon_text,icon_text_x_offset,icon_text_y_offset
■,1,1
```

### Centered
```csv
icon_text,icon_text_x_offset,icon_text_y_offset
◆,5c,2c
```
or omit offsets entirely:
```csv
icon_text,icon_text_x_offset,icon_text_y_offset
◆,,
```

### Top-Right Area
```csv
icon_text,icon_text_x_offset,icon_text_y_offset
◇,9,1
```

### Bottom-Center
```csv
icon_text,icon_text_x_offset,icon_text_y_offset
★,5c,4
```

## Multi-Character Icons

The system automatically counts character length and adjusts positioning:

```csv
icon_text,icon_text_x_offset,icon_text_y_offset
[API],5c,1c
```

**Result:** The entire string `[API]` is centered as a unit, not just the first character.

## Character Width

**Important:** The system does NOT validate character width. You are responsible for using characters that render correctly in monospace fonts.

### Recommended 1-Column Characters

**Geometric Shapes:**
- Triangles: `▲` `▼` `◀` `▶` `△` `▽` `◁` `▷`
- Circles: `●` `○` `◉` `◎` `•` `·`
- Squares: `■` `□` `▪` `▫`
- Diamonds: `◆` `◇` `◈`
- Stars: `★` `☆`

**Symbols:**
- Check/Cross: `✓` `✔` `✗` `✘`
- Arrows: `←` `→` `↑` `↓` `⇐` `⇒`
- Math: `×` `÷` `±` `≈` `≠` `∞` `Σ` `Δ` `π`

**Card Suits:** `♠` `♥` `♦` `♣`

**Currency:** `$` `€` `£` `¥` `₹`

**Greek:** `α` `β` `γ` `δ` `θ` `λ` `μ` `π` `σ` `φ` `ω`

See `docs/text-safe-characters.md` for the complete verified list.

### Characters to Avoid

- Emoji (🖥️ 💾 👤) - fractional width, breaks alignment
- CJK characters (漢 字 日本) - 2 columns in terminal, broken in editors
- Powerline symbols - invisible without special fonts

## Icon Library Suggestions

### Infrastructure
```
Server:    ■  Bullet
Database:  ◆  Diamond
Cache:     ◇  Hollow Diamond
Queue:     □  Hollow Square
Storage:   ▪  Small Square
API:       ▣  Square with Fill
```

### Status
```
Success:   ✓  Check Mark
Error:     ✗  X Mark
Warning:   ⚠  Warning (if supported)
Info:      ◉  Circled Dot
Pending:   ◎  Bullseye
```

### Actions
```
Start:     ▶  Right Triangle
Stop:      ■  Filled Square
Next:      ▸  Small Right Triangle
Previous:  ◂  Small Left Triangle
Input:     ▼  Down Triangle
Output:    ▲  Up Triangle
```

### Priority
```
High:      ★  Filled Star
Medium:    ☆  Hollow Star
Low:       ·  Middle Dot
```

## Render Command

```bash
# Basic usage
node src/index.js -n nodes.csv -r text -o output.txt

# With edges
node src/index.js -n nodes.csv -e edges.csv -r text -o diagram.txt

# YAML input
node src/index.js -y diagram.yaml -r text -o output.txt
```

## Complete Example

**input.csv:**
```csv
name,x,y,width,height,shape,label_above,icon_text,icon_text_x_offset,icon_text_y_offset
frontend,0,0,10,3,rectangle,Frontend,▶,1,1
api,12,0,10,3,rectangle,API,[API],5c,1c
db,24,0,10,3,rectangle,Database,◆,9,1
cache,12,5,10,3,rectangle,Cache,◇,5c,1c
```

**Output:**
```
           Frontend                           API                        Database
┌──────────────┐              ┌──────────────┐              ┌──────────────┐
│▶             │              │              │              │          ◆   │
│              │              │    [API]     │              │              │
└──────────────┘              └──────────────┘              └──────────────┘




                                    Cache
                    ┌──────────────┐
                    │      ◇       │
                    │              │
                    └──────────────┘
```

## Integration with SVG/DrawIO

For the same input file to work across all three renderers:

**YAML (Recommended):**
```yaml
nodes:
  - name: server
    x: 0
    y: 0
    width: 10
    height: 3
    shape: custom
    label_above: Server
    svg_shape: <image href="./icons/server.svg" width="3" height="3" />
    icon_text: ■
    icon_text_x_offset: 1
    icon_text_y_offset: 1
```

- **SVG/DrawIO**: Uses `svg_shape` and embeds the external icon
- **Text**: Uses `icon_text` and renders the Unicode character
- Each field is ignored by renderers that don't support it

## Tips

1. **Test rendering**: Character width can vary by font - always test your output
2. **ASCII fallback**: For wide compatibility, use `[TAG]` style text instead of Unicode
3. **Positioning**: Use `1c` for center, specific numbers for corners
4. **Length matters**: Multi-character strings work but consume more space
5. **No validation**: The system won't warn if a character breaks alignment - preview is key

## Technical Details

- Icons are rendered BEFORE labels (icons appear first, labels can overlap)
- Multi-character icons are placed character-by-character left-to-right
- Centering (`Nc`) calculates: `startCol = nodeCol + floor((nodeWidth - iconLength) / 2)`
- Numeric offsets calculate: `position = nodePosition + offset`
- Empty nodes (no label) work perfectly with icons
