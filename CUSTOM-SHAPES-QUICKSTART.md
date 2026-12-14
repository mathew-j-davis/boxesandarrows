# Custom Parameterized Shapes - Quick Start

## What You Get

Custom parameterized shapes allow users to adjust shape properties **after** exporting to draw.io:

✅ **Adjustable thickness** on crosses  
✅ **Variable depth** on 3D shapes  
✅ **Configurable arrow heads**  
✅ **Interactive drag handles** in draw.io  
✅ **Property panels** for numeric input  

## Example Shapes Provided

1. **`rounded-cross`** - Cross with adjustable arm thickness (0.1-0.5)
2. **`adjustable-cylinder`** - 3D cylinder with adjustable top ratio and depth
3. **`arrow-block`** - Block arrow with adjustable head size and tail notch

## Quick Example

### CSV Input

```csv
name,label,shape,x,y,w,h,custom.thickness,custom.top-ratio,custom.depth
web,Web Server,custom.rounded-cross,0,0,2,1,0.3,,
db,Database,custom.cylinder,0,1,2,1,,0.2,0.15
```

### In Draw.io

1. Open the generated `.drawio` file
2. Select the shape
3. See adjustable parameters in Format Panel:
   - **Web Server**: Arm Thickness slider (0.1-0.5)
   - **Database**: Top Ellipse Height + 3D Depth sliders
4. Drag the **blue handles** on the shape to adjust visually
5. Changes are live - no need to regenerate!

## Parameter Syntax

### CSV: One Column Per Parameter
```csv
custom.thickness,custom.top-ratio,custom.depth
0.3,,
,0.2,0.15
```

### YAML: Nested Under `custom`
```yaml
custom:
  thickness: 0.3
```

### Multiple Parameters
```yaml
custom:
  top-ratio: 0.2
  depth: 0.15
```

## Available Parameters

### Rounded Cross (`custom.rounded-cross`)
- `custom.thickness` - Arm thickness (0.1 to 0.5, default: 0.3)

### Adjustable Cylinder (`custom.cylinder`)
- `custom.top-ratio` - Top ellipse height ratio (0.1 to 1.0, default: 0.2)
- `custom.depth` - 3D depth/perspective (0.05 to 0.5, default: 0.15)

### Arrow Block (`custom.arrow-block`)
- `custom.head-size` - Arrow head size (0.1 to 0.5, default: 0.3)
- `custom.notch-depth` - Tail notch depth (0 to 0.4, default: 0.2)
- `custom.direction` - Arrow direction (right, left, up, down, default: right)

## Creating Your Own Shape

### 1. Create Shape File

Create `custom-shapes/my-shape.js`:

```javascript
function mxShapeCustomMyShape(bounds, fill, stroke, strokewidth)
{
    mxShape.call(this);
    this.bounds = bounds;
    this.fill = fill;
    this.stroke = stroke;
    this.strokewidth = (strokewidth != null) ? strokewidth : 1;
    this.myParam = 0.5; // Default value
};

mxUtils.extend(mxShapeCustomMyShape, mxActor);

mxShapeCustomMyShape.prototype.cst = {
    MY_SHAPE: 'mxgraph.custom.my_shape'
};

// Define parameters
mxShapeCustomMyShape.prototype.customProperties = [
    {
        name: 'myParam',
        dispName: 'My Parameter',
        type: 'float',
        min: 0,
        max: 1,
        defVal: 0.5
    }
];

// Draw the shape
mxShapeCustomMyShape.prototype.paintVertexShape = function(c, x, y, w, h)
{
    c.translate(x, y);
    
    var myParam = parseFloat(
        mxUtils.getValue(this.style, 'myParam', this.myParam)
    );
    
    // Use myParam in drawing...
    c.begin();
    c.rect(0, 0, w * myParam, h);
    c.fillAndStroke();
};

// Register
mxCellRenderer.registerShape(
    mxShapeCustomMyShape.prototype.cst.MY_SHAPE,
    mxShapeCustomMyShape
);
```

### 2. Use in CSV

```csv
name,label,shape,x,y,w,h,custom.my-param
test,Test,custom.my-shape,0,0,2,1,0.7
```

### 3. Generate & Test

```bash
npm run build
# Open output/*.drawio in draw.io
```

## Parameter Types

### Float (Numeric)
```javascript
{
    name: 'size',
    dispName: 'Size',
    type: 'float',
    min: 0,
    max: 1,
    defVal: 0.5
}
```

### Boolean (Checkbox)
```javascript
{
    name: 'showBorder',
    dispName: 'Show Border',
    type: 'bool',
    defVal: true
}
```

### Enum (Dropdown)
```javascript
{
    name: 'style',
    dispName: 'Style',
    type: 'enum',
    defVal: 'solid',
    enumList: [
        {val: 'solid', dispName: 'Solid'},
        {val: 'dashed', dispName: 'Dashed'}
    ]
}
```

### String (Text Input)
```javascript
{
    name: 'pattern',
    dispName: 'Pattern',
    type: 'string',
    defVal: ''
}
```

## Interactive Handles

Add draggable handles to adjust parameters visually:

```javascript
Graph.handleFactory[mxShapeCustomMyShape.prototype.cst.MY_SHAPE] = function(state)
{
    return [Graph.createHandle(state, ['myParam'], 
        function(bounds)  // Get handle position
        {
            var param = parseFloat(
                mxUtils.getValue(this.state.style, 'myParam', 0.5)
            );
            return new mxPoint(bounds.x + bounds.width * param, bounds.y);
        }, 
        function(bounds, pt)  // Update from drag
        {
            var param = (pt.x - bounds.x) / bounds.width;
            this.state.style['myParam'] = Math.max(0, Math.min(1, param));
        }
    )];
};
```

## Files Overview

```
boxesandarrows/
├── custom-shapes/                      # Shape definitions
│   ├── README.md                      # Full documentation
│   ├── rounded-cross.js               # Example shape 1
│   ├── adjustable-cylinder.js         # Example shape 2
│   └── arrow-block.js                 # Example shape 3
│
├── examples/
│   └── custom-shapes-example.csv      # Usage examples
│
├── CUSTOM-SHAPES-DESIGN.md            # Implementation design
└── CUSTOM-SHAPES-QUICKSTART.md        # This file
```

## Common Issues

### Shape Not Found
```
❌ Custom shape not found: my-shape
```
**Fix:** Ensure `custom-shapes/my-shape.js` exists

### Parameter Not Working
```
Parameter 'size' not updating in draw.io
```
**Fix:** Check parameter name matches exactly in:
1. `customProperties` array
2. `mxUtils.getValue()` call
3. CSV `custom_params` column

### Shape Not Rendering
```
Shape appears as rectangle
```
**Fix:** Check JavaScript syntax and ensure:
1. Shape class extends `mxActor`
2. `paintVertexShape()` is defined
3. Shape is registered with `mxCellRenderer.registerShape()`

## Next Steps

1. ✅ **Try examples** - Use `examples/custom-shapes-example.csv`
2. ✅ **Modify parameters** - Change values in CSV, regenerate
3. ✅ **Test in draw.io** - Open `.drawio` file, adjust parameters
4. ✅ **Create your own** - Follow the template above
5. ✅ **Share shapes** - Contribute back to the library!

## Resources

- **Full docs**: `custom-shapes/README.md`
- **Design doc**: `CUSTOM-SHAPES-DESIGN.md`
- **Example shapes**: `custom-shapes/*.js`
- **Example CSV**: `examples/custom-shapes-example.csv`
- **Draw.io docs**: https://www.drawio.com/doc/faq/custom-shapes

## Status

**Current Status**: ✅ Design complete, examples created  
**Implementation**: ⬜ Not yet integrated into draw.io export pipeline  
**Next**: Implement `CustomShapeLoader` and modify `DrawioBuilder`

To implement, follow the steps in `CUSTOM-SHAPES-DESIGN.md`.
