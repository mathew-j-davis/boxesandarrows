# Draw.io Stencil Format - Multiple Shapes Solution

**Date:** 2026-12-11  
**Status:** ✅ SOLVED

---

## The Problem

Dynamic shapes with multiple paths (e.g., stacked boxes) were only rendering the first path in draw.io.

**Symptoms:**
- Stack of 3 boxes → Only 1 box visible
- Stack of 5 boxes → Only 1 box visible
- All paths present in XML, but draw.io ignored all except the first

---

## The Solution

**Correct XML Structure:**

```xml
<shape name="stacked-boxes" w="100" h="100" aspect="fixed" strokewidth="inherit">
  <connections>
    <!-- connection points -->
  </connections>
  
  <background></background>
  
  <foreground>
    <path>
      <!-- box 1 geometry -->
    </path>
    <fillstroke/>
    
    <path>
      <!-- box 2 geometry -->
    </path>
    <fillstroke/>
    
    <path>
      <!-- box 3 geometry -->
    </path>
    <fillstroke/>
  </foreground>
</shape>
```

**Key Points:**
1. ✅ Empty `<background>` section
2. ✅ ALL paths in `<foreground>` section
3. ✅ Individual `<fillstroke/>` after EACH path
4. ✅ Each path gets independently filled and stroked

---

## What We Tried (Failed Approaches)

### ❌ Attempt 1: Separate Background/Foreground Pairs
```xml
<background><path>...</path></background>
<foreground><fillstroke/></foreground>
<background><path>...</path></background>
<foreground><fillstroke/></foreground>
```
**Result:** Invalid XML structure, draw.io ignored

### ❌ Attempt 2: All Paths in Background
```xml
<background>
  <path>...</path>
  <path>...</path>
  <path>...</path>
</background>
<foreground><fillstroke/></foreground>
```
**Result:** Only first path rendered

### ✅ Attempt 3: All Paths in Foreground (WORKS!)
```xml
<background></background>
<foreground>
  <path>...</path>
  <fillstroke/>
  <path>...</path>
  <fillstroke/>
</foreground>
```
**Result:** All paths rendered! ✅

---

## Comparison with Working Examples

### Server Rack Example (from sample-stencils-libd.xml)

```xml
<background>
  <roundrect x="0" y="0" w="80" h="120" arcsize="6"/>
</background>
<foreground>
  <fillstroke/>
  <path>
    <move x="10" y="30"/>
    <line x="70" y="30"/>
    <move x="10" y="60"/>
    <line x="70" y="60"/>
    <move x="10" y="90"/>
    <line x="70" y="90"/>
  </path>
  <stroke/>
</foreground>
```

**Key Insight:**
- Background has the MAIN shape (roundrect)
- Foreground has DECORATIVE lines (not filled, just stroked)
- ONE fillstroke for the background shape
- Multiple move commands in ONE path for lines

**Our case is different:**
- We have multiple INDEPENDENT filled shapes (boxes)
- Each needs its own fillstroke
- Solution: Multiple paths in foreground, each with fillstroke

---

## Implementation in GeometryToXml

**File:** `src/renderers/geometry-to-xml.js`

```javascript
// Convert commands to path elements
// Put all paths in FOREGROUND with individual fillstrokes
xml += '<background></background>';
xml += '<foreground>';

for (const pathData of commands) {
    xml += '<path>';

    for (const cmd of pathData.commands) {
        switch (cmd.type) {
            case 'move':
                xml += `<move x="${cmd.x}" y="${cmd.y}"/>`;
                break;
            case 'line':
                xml += `<line x="${cmd.x}" y="${cmd.y}"/>`;
                break;
            // ... other command types
        }
    }

    xml += '</path>';
    // Each path gets its own fillstroke
    xml += '<fillstroke/>';
}

xml += '</foreground>';
```

---

## Testing Process

### Test 1: Circles
Changed stacked-boxes to draw circles instead of rectangles to verify geometry was being processed.

**Result:** Only one circle rendered → confirmed draw.io was ignoring additional paths

### Test 2: Paths in Foreground
Moved all paths to foreground with individual fillstrokes.

**Result:** All circles rendered! ✅

### Test 3: Back to Rectangles
Changed circles back to rectangles with the working structure.

**Result:** All boxes rendered! ✅

---

## Working Examples

### Stacked Boxes (2, 3, 5)

**CSV:**
```csv
name,drawio.shape,drawio.shape.type,custom.count,custom.spacing
stack2,custom-shapes-js/stacked-boxes.js,dynamic,2,0.2
stack3,custom-shapes-js/stacked-boxes.js,dynamic,3,0.1
stack5,custom-shapes-js/stacked-boxes.js,dynamic,5,0.05
```

**Result:**
- stack2: 2 boxes vertically stacked
- stack3: 3 boxes vertically stacked
- stack5: 5 boxes vertically stacked

### Rounded Boxes (Variable Radius)

**CSV:**
```csv
name,drawio.shape,drawio.shape.type,custom.radius
round1,custom-shapes-js/rounded-box.js,dynamic,0.05
round2,custom-shapes-js/rounded-box.js,dynamic,0.15
round3,custom-shapes-js/rounded-box.js,dynamic,0.3
```

**Result:**
- Different corner radii correctly rendered

---

## Generated Files

**Working Examples:**
- `test-output/dynamic-shapes-working.drawio` - Showcase with 6 shapes
- `test-output/dynamic-shapes-with-edges-working.drawio` - With connections
- `test-output/dynamic-shapes-foreground.drawio` - Final test with circles

**Test Files:**
- `test-output/dynamic-shapes-circles.drawio` - Circle test (only 1 rendered)
- `test-output/dynamic-shapes-fixed.drawio` - Attempt 2 (failed)
- `test-output/dynamic-shapes-final.drawio` - Attempt 2 (failed)

---

## Key Lessons

1. **Draw.io only renders first path in `<background>`**
   - Multiple paths in background → only first visible
   
2. **Foreground can have multiple paths with separate fillstrokes**
   - Each path + fillstroke pair renders independently
   
3. **Empty background is valid**
   - `<background></background>` works fine
   
4. **Testing strategy matters**
   - Switching to circles made the issue immediately obvious
   - Different geometries for visual confirmation

---

## Documentation Updated

- ✅ `src/renderers/geometry-to-xml.js` - Correct implementation
- ✅ `DYNAMIC-SHAPES-WORKING.md` - Updated with correct structure
- ✅ `DRAWIO-STENCIL-FORMAT-SOLUTION.md` - This document

---

## Success Criteria: ALL MET ✅

- ✅ Multiple paths render in draw.io
- ✅ Each path independently filled/stroked
- ✅ Stacked boxes show all boxes
- ✅ Works with custom anchors
- ✅ Works with edges
- ✅ Parameterized shapes generate correct output

---

**Status:** ✅ **SOLVED AND WORKING**  
**Solution:** Paths in `<foreground>` with individual `<fillstroke/>` commands  
**Verified:** All test cases render correctly in draw.io Desktop
