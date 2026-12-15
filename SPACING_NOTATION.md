# Spacing Notation for Text Rendering

## Overview

Text rendering supports flexible spacing notation for both node padding (CSV) and grid padding (JSON). Values can be specified in **grid units** (scaled by renderer) or **explicit characters** (not scaled).

## Three Formats

### 1. **Grid Units** (integer or decimal)

Values in grid units are scaled by the text renderer's scale configuration.

```csv
padding
1           → 1.0 grid units
0.5         → 0.5 grid units
2.3         → 2.3 grid units
```

**Example with scale = 10 chars/unit:**
- `1` → `1 × 10 = 10` characters
- `0.5` → `0.5 × 10 = 5` characters
- `0.4` → `0.4 × 10 = 4` characters

---

### 2. **Fractional Grid Units** (whole + fraction)

Precise fractional values using `whole numerator:denominator` notation.

```csv
padding
1 2:4       → 1.5 grid units (1 + 2/4 = 1.5)
0 2:5       → 0.4 grid units (0 + 2/5 = 0.4)
0 3:10      → 0.3 grid units (0 + 3/10 = 0.3)
1 1:2       → 1.5 grid units (1 + 1/2 = 1.5)
```

**Example with scale = 10 chars/unit:**
- `0 2:5` → `0.4 × 10 = 4` characters
- `1 2:4` → `1.5 × 10 = 15` characters
- `0 1:3` → `0.333... × 10 ≈ 3` characters

---

### 3. **Explicit Characters** (integer + 'c' suffix)

Values with `c` suffix are **not scaled** - they represent exact character counts.

```csv
padding
2c          → 2 characters (exact, not scaled)
4c          → 4 characters (exact, not scaled)
10c         → 10 characters (exact, not scaled)
```

**Example regardless of scale:**
- `2c` → `2` characters (even if scale = 100)
- `4c` → `4` characters (always)
- `10c` → `10` characters (always)

---

## Usage in CSV Files

### Node Padding

The `padding` column uses spacing notation:

```csv
name,x,y,width,height,padding,shape,...
cloud,0,0,5,4,0 2:5,rectangle,...      # 0.4 grid units → 4 chars @ scale=10
region,0,0,2,4,0 3:10,rectangle,...    # 0.3 grid units → 3 chars @ scale=10
vpc,0,0,2,2,2c,rectangle,...           # 2 chars (explicit)
subnet,0,0,1,1,4c,rectangle,...        # 4 chars (explicit)
```

**Result with text scale = 10 chars/unit:**
- `cloud` padding: `4` characters total (`2` per side)
- `region` padding: `3` characters total (`1.5` per side, rounds to `1` or `2`)
- `vpc` padding: `2` characters exact
- `subnet` padding: `4` characters exact

---

## Usage in JSON Style Files

### Text Scale Configuration

Define how grid units convert to characters:

```json
{
  "page": {
    "scale": {
      "position": { "x": 80, "y": 80 },
      "size": { "w": 80, "h": 80 }
    },
    "text": {
      "scale": {
        "position": { "x": 10, "y": 5 },
        "size": { "w": 10, "h": 5 }
      }
    }
  }
}
```

**What this means:**
- **Position scale:** `10` characters per grid unit horizontally, `5` lines per grid unit vertically
- **Size scale:** `10` characters per grid unit width, `5` lines per grid unit height

### Grid Padding Configuration

Grid padding can use any spacing notation:

```json
{
  "page": {
    "text": {
      "grid": {
        "padding": {
          "horizontal": "2c",        // 2 characters (explicit)
          "vertical": "1c"           // 1 line (explicit)
        }
      }
    }
  }
}
```

**Or use grid units:**

```json
{
  "page": {
    "text": {
      "grid": {
        "padding": {
          "horizontal": "0 1:2",     // 0.5 grid units → 5 chars @ scale=10
          "vertical": "0 1:3"        // 0.333 grid units → 1-2 lines @ scale=5
        }
      }
    }
  }
}
```

**Or plain numbers:**

```json
{
  "page": {
    "text": {
      "grid": {
        "padding": {
          "horizontal": 0.5,         // 0.5 grid units → 5 chars @ scale=10
          "vertical": 0.2            // 0.2 grid units → 1 line @ scale=5
        }
      }
    }
  }
}
```

---

## Complete Example

### Style File: `text-style.json`

```json
{
  "page": {
    "scale": {
      "position": { "x": 80, "y": 80 },
      "size": { "w": 80, "h": 80 }
    },
    "grid": {
      "padding": {
        "horizontal": 0.5,
        "vertical": 0.5
      }
    },
    "text": {
      "scale": {
        "position": { "x": 10, "y": 5 },
        "size": { "w": 10, "h": 5 }
      },
      "grid": {
        "padding": {
          "horizontal": "2c",
          "vertical": "1c"
        }
      }
    }
  }
}
```

### Node File: `nodes.csv`

```csv
name,x,y,width,height,padding,shape,label
outer,0,0,4,3,0 2:5,rectangle,Outer Container
inner,0,0,2,1,2c,rectangle,Inner Box
label,1,1,1,1,0,none,Text Label
```

### Rendering Behavior

**SVG Renderer:**
- Uses `page.scale` and `page.grid.padding`
- `outer` padding: `0.4 × 80 = 32` pixels (`16` per side)
- Grid padding: `0.5 × 80 = 40` pixels

**Text Renderer:**
- Uses `page.text.scale` and `page.text.grid.padding`
- `outer` padding: `0.4 × 10 = 4` characters (`2` per side)
- `inner` padding: `2` characters exact (`1` per side)
- Grid padding: `2` characters horizontal, `1` line vertical

**Result:** Same CSV produces appropriate spacing for both renderers!

---

## Implementation

The spacing notation parser is in `src/geometry/spacing-notation.js`:

```javascript
const { parseSpacing } = require('./geometry/spacing-notation');

// Parse a value
const spacing = parseSpacing("0 2:5");  // or "2c" or 0.4

// Get result in characters
const chars = spacing.toCharacters(10);  // scale = 10 chars/unit

// Check if explicit
if (spacing.isExplicit()) {
    console.log("This is an explicit character value");
}
```

---

## Comparison

| Notation | Input | Grid Units | @ scale=10 | @ scale=5 | Explicit? |
|----------|-------|------------|------------|-----------|-----------|
| Decimal | `0.4` | 0.4 | 4 chars | 2 chars | No |
| Fractional | `0 2:5` | 0.4 | 4 chars | 2 chars | No |
| Fractional | `1 2:4` | 1.5 | 15 chars | 7.5 chars | No |
| Explicit | `2c` | - | 2 chars | 2 chars | Yes |
| Explicit | `4c` | - | 4 chars | 4 chars | Yes |

---

## Benefits

1. **Renderer-agnostic CSV files:** Same CSV works for SVG and text
2. **Precise control:** Use fractions for exact ratios (`2:5` = 0.4)
3. **Explicit override:** Use `c` suffix when you need exact character counts
4. **Clear intent:** Notation shows whether value should scale or not
5. **Backward compatible:** Plain decimals still work

---

## Validation

Invalid formats are rejected with clear error messages:

```javascript
parseSpacing("2x")     // Error: Only "c" suffix is supported
parseSpacing("1 2")    // Error: Expected "numerator:denominator"
parseSpacing("abc")    // Error: Invalid character value
parseSpacing("1 2:0")  // Error: Denominator must be non-zero
```
