# Custom Parameterized Shapes for Draw.io

This directory contains custom shape definitions with adjustable parameters that can be used in draw.io exports from boxesandarrows.

## What are Parameterized Shapes?

Parameterized shapes are custom shapes that have user-adjustable properties. When exported to draw.io, users can:
- Adjust parameters via the shape properties panel
- Use interactive drag handles to modify the shape
- Create variations without editing code

## How It Works

1. **Define the shape** - JavaScript file defines the shape geometry and parameters
2. **Reference in CSV** - Use `shape=custom:myshape` and add parameters
3. **Export to draw.io** - Shape definitions are embedded in the .drawio file
4. **Edit in draw.io** - Users can adjust parameters in the properties panel

## Example Usage

### In CSV File

```csv
name,label,shape,x,y,w,h,custom_params
box1,Server,custom:rounded_cross,0,0,2,1,thickness=0.3
box2,Database,custom:adjustable_cylinder,0,1,2,1,topRatio=0.8;depth=0.2
```

### Custom Parameters Format

Parameters are passed as `key=value` pairs separated by semicolons:
- `thickness=0.5` - Single parameter
- `dx=0.3;dy=0.4` - Multiple parameters
- `angle=45;size=large` - Mixed types

## Available Parameter Types

1. **Float** - Numeric values with min/max bounds
   ```javascript
   {name: 'thickness', dispName: 'Line Thickness', type: 'float', min:0, max:1, defVal:0.5}
   ```

2. **Boolean** - True/false toggles
   ```javascript
   {name: 'showBorder', dispName: 'Show Border', type: 'bool', defVal: true}
   ```

3. **Enum** - Dropdown selections
   ```javascript
   {name: 'style', dispName: 'Fill Style', type: 'enum', defVal:'solid',
       enumList:[
           {val: 'solid', dispName: 'Solid'},
           {val: 'dashed', dispName: 'Dashed'},
           {val: 'dotted', dispName: 'Dotted'}
       ]}
   ```

4. **String** - Text input
   ```javascript
   {name: 'pattern', dispName: 'Pattern Data', type: 'string', defVal: '[]'}
   ```

## Creating Custom Shapes

See the example shapes in this directory:
- `rounded-cross.js` - Cross with adjustable thickness
- `adjustable-cylinder.js` - Cylinder with adjustable depth and top ratio
- `arrow-block.js` - Arrow with adjustable head size

Each shape file contains:
1. Shape class definition
2. `customProperties` array defining parameters
3. `paintVertexShape()` method using parameters
4. Optional drag handles for visual adjustment

## Shape Registration

Custom shapes are automatically loaded from this directory when:
1. A CSV references `shape=custom:shapename`
2. The shape file exists: `custom-shapes/shapename.js`
3. The shape is exported to draw.io with embedded definition

## Best Practices

1. **Use normalized values** - Use 0-1 range for proportional parameters (e.g., `max:1` for thickness)
2. **Provide sensible defaults** - Choose `defVal` that works for most cases
3. **Add display names** - Use clear `dispName` values for the UI
4. **Document parameters** - Add comments explaining what each parameter does
5. **Test in draw.io** - Export and test parameter adjustment in the draw.io app

## Limitations

- Custom shapes require JavaScript definitions (can't use XML stencils)
- Parameters are stored in the shape's style string
- Complex shapes may impact draw.io performance
- Interactive handles are optional but improve UX

## Resources

- [Draw.io Custom Shapes Documentation](https://www.drawio.com/doc/faq/custom-shapes)
- [mxGraph Shape API](https://jgraph.github.io/mxgraph/docs/js-api/files/shape/mxShape-js.html)
- Example shapes in this directory
