# Draw.io Label Handling Design

## Current Problem

**Input CSV/YAML:**
```yaml
name: icon_github
hide_label: true
label_below: GitHub
```

**Current Output:**
```xml
<mxCell id="node_icon_github" value="icon_github" ... />
```

**What we need:**
```xml
<!-- Icon node with no label -->
<mxCell id="node_icon_github" value="" ... />

<!-- Separate text element below -->
<mxCell id="label_below_icon_github" value="GitHub" 
       style="text;html=1;align=center;" ... >
  <mxGeometry x="680" y="190" width="60" height="20" as="geometry"/>
</mxCell>
```

## Three Properties to Handle

### 1. `hide_label` (boolean)
- **true**: Don't show the main label inside the node
- **false** (default): Show label in node

### 2. `label_above` (string)
- Text displayed ABOVE the node
- Positioned 10-20 units above node top
- Centered horizontally

### 3. `label_below` (string)
- Text displayed BELOW the node
- Positioned 10-20 units below node bottom
- Centered horizontally

## Usage Patterns

### Pattern 1: Icon with label below
```csv
name,label,hide_label,label_below
icon_github,,true,GitHub
```

Result: Empty node, "GitHub" text below

### Pattern 2: Group with label above
```csv
name,label,hide_label,label_above
super_enablement,Enterprise AI Access,true,"Enterprise AI Access"
```

Result: Box with no internal label, "Enterprise AI Access" text above

### Pattern 3: Normal node
```csv
name,label
group_code_mgmt,Code Management
```

Result: Box with label inside (default behavior)

## Implementation Plan

### Phase 1: Hide Label Support

**Update:** `drawio-renderer.js` → `_convertNodeToDrawio()`

```javascript
_convertNodeToDrawio(node) {
    // ... existing position/size calculation ...
    
    // Determine what label to show in the node itself
    let nodeLabel = node.label || node.name;
    
    // If hide_label is true, use empty string
    if (node.hide_label === true || node.hide_label === 'true') {
        nodeLabel = '';
    }
    
    return {
        id: node.name,
        label: nodeLabel,  // May be empty!
        x: x,
        y: y,
        width: width,
        height: height,
        fillColor: node.fill_color,
        strokeColor: node.edge_color,
        shape: node.shape || 'rectangle',
        rounded: node.rounded,
        cssClass: node.css_class,
        // Pass through for label generation
        labelAbove: node.label_above,
        labelBelow: node.label_below
    };
}
```

### Phase 2: Create Label Text Elements

**Update:** `drawio-builder.js` → `addNode()`

```javascript
addNode(node) {
    // Create main node (existing code)
    this._addNodeCell(node);
    
    // Create label_above if present
    if (node.labelAbove) {
        this._addLabelAbove(node);
    }
    
    // Create label_below if present
    if (node.labelBelow) {
        this._addLabelBelow(node);
    }
}

_addNodeCell(node) {
    // Existing node creation logic
    const cell = {
        id: `node_${node.id}`,
        parent: '1',
        kind: 'vertex',
        value: node.label,  // May be empty string
        style: { names: [], values: this._buildNodeStyle(node) },
        geometry: { x: node.x, y: node.y, width: node.width, height: node.height, ... },
        visible: true,
        source: null,
        target: null,
        attributes: {}
    };
    this.cells.push(cell);
}

_addLabelAbove(node) {
    const labelId = `label_above_${node.id}`;
    
    // Calculate position: centered above node
    const labelX = node.x + (node.width / 2);
    const labelY = node.y - 15;  // 15 units above
    const labelWidth = node.width;
    const labelHeight = 20;  // Fixed height for text
    
    const cell = {
        id: labelId,
        parent: '1',
        kind: 'vertex',
        value: node.labelAbove,
        style: {
            names: [],
            values: {
                text: '1',
                html: '1',
                align: 'center',
                verticalAlign: 'bottom',
                fontSize: '12',
                fontColor: '#666666'
            }
        },
        geometry: {
            x: labelX - (labelWidth / 2),  // Center horizontally
            y: labelY,
            width: labelWidth,
            height: labelHeight,
            relative: false,
            points: [],
            sourcePoint: null,
            targetPoint: null,
            offset: null
        },
        visible: true,
        source: null,
        target: null,
        attributes: {}
    };
    
    this.cells.push(cell);
}

_addLabelBelow(node) {
    const labelId = `label_below_${node.id}`;
    
    // Calculate position: centered below node
    const labelX = node.x + (node.width / 2);
    const labelY = node.y + node.height + 5;  // 5 units below
    const labelWidth = node.width;
    const labelHeight = 20;
    
    const cell = {
        id: labelId,
        parent: '1',
        kind: 'vertex',
        value: node.labelBelow,
        style: {
            names: [],
            values: {
                text: '1',
                html: '1',
                align: 'center',
                verticalAlign: 'top',
                fontSize: '12',
                fontColor: '#666666'
            }
        },
        geometry: {
            x: labelX - (labelWidth / 2),
            y: labelY,
            width: labelWidth,
            height: labelHeight,
            relative: false,
            points: [],
            sourcePoint: null,
            targetPoint: null,
            offset: null
        },
        visible: true,
        source: null,
        target: null,
        attributes: {}
    };
    
    this.cells.push(cell);
}
```

## Draw.io Text Cell Format

Text-only cells in draw.io use:

```xml
<mxCell id="text_1" 
       value="Label Text" 
       style="text;html=1;align=center;verticalAlign=middle;fontSize=12;" 
       vertex="1" 
       parent="1">
  <mxGeometry x="100" y="50" width="80" height="20" as="geometry"/>
</mxCell>
```

**Key style properties for text:**
- `text=1` - Marks as text element
- `html=1` - Enables HTML formatting
- `align=center|left|right` - Horizontal alignment
- `verticalAlign=top|middle|bottom` - Vertical alignment
- `fontSize=12` - Font size
- `fontColor=#666666` - Text color

## Testing Strategy

### Test Cases

1. **Icon with label below**
   - hide_label=true
   - label_below set
   - Expect: Empty node, text below

2. **Group with label above**
   - hide_label=true
   - label_above set
   - Expect: Empty node, text above

3. **Node with both**
   - label_above and label_below set
   - Expect: Normal label in node, text above and below

4. **Normal node**
   - No hide_label, no external labels
   - Expect: Label in node only

### Validation

```bash
# Generate diagram
node src/index.js -n nodes.csv -e edges.csv -r drawio -o output/test

# Check for label elements
grep 'label_above_\|label_below_' output/test.drawio

# Check hide_label worked
grep 'value=""' output/test.drawio
```

## Implementation Checklist

- [ ] Update `drawio-renderer.js` to pass label_above/below
- [ ] Update `drawio-renderer.js` to handle hide_label
- [ ] Add `_addLabelAbove()` to `drawio-builder.js`
- [ ] Add `_addLabelBelow()` to `drawio-builder.js`
- [ ] Update `addNode()` to call label functions
- [ ] Test with ai-roadmap data
- [ ] Verify in draw.io desktop
- [ ] Update documentation

## Future Enhancements

- **Styling from CSS classes**: Apply label styles from style JSON
- **Font customization**: Support font-family, weight, size from CSV
- **Multi-line labels**: Handle `\n` in label text
- **Label positioning**: Custom offsets via CSV columns
