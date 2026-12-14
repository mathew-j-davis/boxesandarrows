# Visual Output Testing

**Location:** `test-output/VISUAL-OUTPUT.txt`  
**Auto-generated:** Every test run  
**Last Updated:** Auto-updated with timestamp

---

## Purpose

This file contains comprehensive visual examples of all text rendering features, regenerated automatically whenever tests run. Use this file to visually verify that the rendering output is correct.

---

## How to Generate

### Option 1: Run All Tests (includes visual output)
```bash
npm test
```

### Option 2: Generate Visual Output Only
```bash
npm run test:visual
```

### Option 3: Run Specific Test
```bash
npm test -- tests/unit/text-visual-output.test.js
```

---

## What's Included

The visual output file contains 9 comprehensive tests:

1. **Basic Nodes** - Light and heavy rectangular nodes
2. **Solid Edges** - Horizontal and vertical solid edges (light/heavy)
3. **Dashed Edges** - Horizontal and vertical dashed edges (light/heavy)
4. **Edge Intersections** - All crossing patterns (solid×solid, solid×dashed, dashed×dashed)
5. **Nodes Connected by Edges** - Multi-node diagrams with various edge types
6. **Edge Crossing Node** - Edges rendering on top of filled nodes
7. **Mixed Weight Junctions** - Light and heavy lines meeting (shows ┪ ┩ ┨ ┠ ┷ ┯)
8. **Complex Multi-Style Diagram** - API → DB → Cache with all features
9. **Label Positions** - Above, inside, below with alignment options

---

## How to Review

1. **Open the file:** `test-output/VISUAL-OUTPUT.txt`
2. **Use a monospace font** (Courier, Consolas, Monaco, etc.)
3. **Check each test section:**
   - Do the box-drawing characters align properly?
   - Are junctions using the correct Unicode characters?
   - Do dashed edges show alternating patterns?
   - Do mixed-weight junctions look correct where light meets heavy?

---

## Character Reference

### Solid Characters
```
Light: ─ │ ┌ ┐ └ ┘ ├ ┤ ┬ ┴ ┼
Heavy: ━ ┃ ┏ ┓ ┗ ┛ ┣ ┫ ┳ ┻ ╋
```

### Dashed Pattern Characters
```
Light: ╴ ╵ ╶ ╷ (single-direction stubs)
Heavy: ╸ ╹ ╺ ╻ (heavy single-direction stubs)
```

### Mixed Weight Characters
```
╂ ╪ ┪ ┩ ┨ ┠ ┷ ┯ (light + heavy combinations)
```

---

## Expected Patterns

### Dashed Edge Pattern
```
Horizontal: ─╴─╴─╴─╴─╴─
Vertical:   │
            ╵
            │
            ╵
```

### Junction Examples
```
Solid × Solid:        ┼
Solid × Dashed:       ┴ or ┼ (depends on position)
Light × Heavy:        ╂ ╪ ┪ ┩ etc.
```

---

## Troubleshooting

### Characters Don't Align
- **Solution:** Ensure you're using a true monospace font
- **Check:** All characters should be the same width

### Dashed Lines Look Solid
- **Cause:** Checkerboard pattern might not be visible at certain positions
- **Expected:** Some variation in pattern (╴ ─ ╴ ─) or (│ ╵ │ ╵)

### Missing Characters (□ or ?)
- **Cause:** Font doesn't support Unicode box-drawing characters
- **Solution:** Use a font with full Unicode support (DejaVu Sans Mono, Source Code Pro, etc.)

---

## Maintenance

The visual output generator test (`tests/unit/text-visual-output.test.js`) is designed to:

1. **Run automatically** with every test suite execution
2. **Overwrite existing file** to always show latest rendering
3. **Include timestamp** to verify freshness
4. **Cover all features** systematically

### To Add New Test Scenarios:

Edit `tests/unit/text-visual-output.test.js` and add a new section:

```javascript
// Test N: Your Feature
sections.push('═'.repeat(64));
sections.push('TEST N: Your Feature Description');
sections.push('═'.repeat(64));
{
    const canvas = new TextCanvas();
    // ... your rendering code
    sections.push(canvas.render());
}
sections.push('');
```

---

## Comparison with Test Assertions

**Visual Output:** Shows WHAT it renders (human verification)  
**Unit Tests:** Verify THAT it works correctly (automated verification)

**Both are essential:**
- Unit tests catch regressions automatically
- Visual output lets you see spatial/aesthetic issues

---

## File Location

```
boxesandarrows/
├── test-output/
│   └── VISUAL-OUTPUT.txt      ⭐ Generated output here
├── tests/
│   └── unit/
│       └── text-visual-output.test.js  ← Generator
└── package.json               ← npm run test:visual
```

---

## Integration with CI/CD

The visual output file can be:
- **Committed to git** - Track visual changes over time
- **Artifact in CI** - Download and review after CI runs
- **Compared with baselines** - Detect unintended visual changes

**Current Status:** File is generated but not automatically committed (`.gitignore` determines if tracked)

---

**Always review test-output/VISUAL-OUTPUT.txt after making rendering changes!** ✅
