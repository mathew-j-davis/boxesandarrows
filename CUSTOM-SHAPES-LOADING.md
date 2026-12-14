# How to Load Custom Shapes into Draw.io

## Summary of Findings

### Key Discovery
✅ Custom JavaScript shapes with `customProperties` work  
✅ They must be wrapped in `Draw.loadPlugin(function(ui) { ... })`  
⚠️ Plugins **only work in the web version** (app.diagrams.net)  
❌ Desktop app and embedded JavaScript in .drawio files don't work

## Updated Plugin File

**Location:** `custom-shapes/rounded-cross-plugin.js`

This file now has the correct structure:
```javascript
Draw.loadPlugin(function(ui) {
    // Shape definition
    function mxShapeCustomRoundedCross(bounds, fill, stroke, strokewidth) { ... }
    
    // Custom properties
    mxShapeCustomRoundedCross.prototype.customProperties = [
        {name: 'thickness', dispName: 'Arm Thickness', type: 'float', min: 0.1, max: 0.5, defVal: 0.3}
    ];
    
    // Registration
    mxCellRenderer.registerShape('mxgraph.custom.rounded_cross', mxShapeCustomRoundedCross);
});
```

## How to Load (Web Version Only)

### Method 1: URL Parameter (Requires hosting)

1. **Host the plugin file** somewhere accessible (GitHub, your server, etc.)
   
2. **Get the raw URL** - For GitHub:
   ```
   https://raw.githubusercontent.com/YOUR_USER/YOUR_REPO/main/rounded-cross-plugin.js
   ```

3. **URL-encode the plugin URL**:
   ```
   https%3A%2F%2Fraw.githubusercontent.com%2FYOUR_USER%2FYOUR_REPO%2Fmain%2Frounded-cross-plugin.js
   ```

4. **Open draw.io with the plugin**:
   ```
   https://app.diagrams.net/?splash=0&p=https%3A%2F%2Fraw.githubusercontent.com%2FYOUR_USER%2FYOUR_REPO%2Fmain%2Frounded-cross-plugin.js
   ```

### Method 2: Built-in Plugin Dialog (Requires hosting)

1. Open https://app.diagrams.net/
2. **Extras → Plugins → Add**
3. Enter the **raw URL** to your plugin file
4. Click **Apply**
5. Reload the browser tab

### Method 3: Local Testing (What we need)

**This is the missing piece!** We need to test how to:
- Load a local .js file as a plugin
- Or use a data URI
- Or use localhost

## What You Should Test

### Step 1: Create a simple diagram

In draw.io web version:
1. Draw a rectangle manually
2. Right-click → Edit Style
3. Change `shape=rectangle` to `shape=mxgraph.custom.rounded_cross;thickness=0.3`
4. This will show as a rectangle (shape not loaded yet)
5. **Save this file** - we'll use it after loading the plugin

### Step 2: Try loading the plugin

**Option A: Paste JavaScript in Browser Console?**
1. Open browser DevTools (F12)
2. Try pasting the plugin code?
3. See if it registers?

**Option B: Host locally**
1. Run a simple HTTP server:
   ```bash
   cd custom-shapes
   python3 -m http.server 8000
   ```
2. Load plugin from:
   ```
   https://app.diagrams.net/?p=http://localhost:8000/rounded-cross-plugin.js
   ```

**Option C: Data URI?**
Could we encode the entire plugin as a data URI in the URL?

## Expected Result

Once the plugin loads successfully:
1. The rectangle should transform into a cross
2. Clicking it should show "Arm Thickness" slider in Format Panel
3. Adjusting the slider should change the arm width
4. You can add new crosses from the sidebar under "Custom"

## What to Document

After you successfully load it, please save:
1. **.drawio file with the custom shape** - I'll examine how it's stored
2. **Screenshot showing the properties panel** with the thickness slider
3. **Which loading method worked** for you

Then I can:
- Update our embedding approach
- Document the working method
- Possibly automate the hosting step

## Current Status

✅ Plugin file created with correct structure  
✅ Shape definition follows draw.io patterns  
✅ customProperties defined  
⬜ **Need to test loading method**  
⬜ **Need example .drawio file from you**  

Ready for your testing! 🎯
