# Custom Shape Parameters - Cross-Format Syntax (Revised)

## Overview

This approach gives each custom parameter its own **column in CSV** (better for spreadsheet editing) while maintaining clean structure in YAML and JSON.

---

## Shape Naming Convention

**Shape column:** `custom.shape-name`

```csv
shape
custom.badge
custom.rounded-cross
custom.arrow-block
rectangle
```

---

## Parameter Syntax by Format

### CSV: Dot-Prefixed Columns

Each custom parameter gets its own column with `custom.` prefix:

```csv
name,label,shape,x,y,w,h,custom.sponsor,custom.delivery-team,custom.color,custom.size
sponsor1,Platinum,custom.badge,0,0,1,1,fred,risk team,gold,large
sponsor2,Gold,custom.badge,2,0,1,1,acme,platform team,blue,medium
web,Server,custom.rounded-cross,0,2,2,1,,,#e3f2fd,
db,Database,custom.cylinder,0,3,2,1,,,#e1f5fe,
api,Gateway,rectangle,2,3,2,1,,,,
```

**Benefits:**
- ✅ Each parameter is a **separate column** (easy to edit in Excel/Sheets)
- ✅ Empty cells when parameter not used
- ✅ Column headers clearly show available parameters
- ✅ Can sort/filter by any parameter
- ✅ No parsing needed - direct column access

---

### YAML: Nested Under `custom`

```yaml
nodes:
  - name: sponsor1
    label: Platinum
    shape: custom.badge
    x: 0
    y: 0
    w: 1
    h: 1
    custom:
      sponsor: fred
      delivery-team: risk team
      color: gold
      size: large
      
  - name: sponsor2
    label: Gold
    shape: custom.badge
    x: 2
    y: 0
    w: 1
    h: 1
    custom:
      sponsor: acme
      delivery-team: platform team
      color: blue
      size: medium
      
  - name: web
    label: Server
    shape: custom.rounded-cross
    x: 0
    y: 2
    w: 2
    h: 1
    custom:
      color: "#e3f2fd"
      
  - name: api
    label: Gateway
    shape: rectangle
    x: 2
    y: 3
    w: 2
    h: 1
    # No custom section for standard shapes
```

---

### JSON: Nested Under `custom`

```json
{
  "nodes": [
    {
      "name": "sponsor1",
      "label": "Platinum",
      "shape": "custom.badge",
      "x": 0,
      "y": 0,
      "w": 1,
      "h": 1,
      "custom": {
        "sponsor": "fred",
        "delivery-team": "risk team",
        "color": "gold",
        "size": "large"
      }
    },
    {
      "name": "sponsor2",
      "label": "Gold",
      "shape": "custom.badge",
      "x": 2,
      "y": 0,
      "w": 1,
      "h": 1,
      "custom": {
        "sponsor": "acme",
        "delivery-team": "platform team",
        "color": "blue",
        "size": "medium"
      }
    },
    {
      "name": "web",
      "label": "Server",
      "shape": "custom.rounded-cross",
      "x": 0,
      "y": 2,
      "w": 2,
      "h": 1,
      "custom": {
        "color": "#e3f2fd"
      }
    },
    {
      "name": "api",
      "label": "Gateway",
      "shape": "rectangle",
      "x": 2,
      "y": 3,
      "w": 2,
      "h": 1
    }
  ]
}
```

---

## CSV Column Naming

### Parameter Name Mapping

CSV column names use kebab-case with `custom.` prefix:

| CSV Column | YAML/JSON Key | Example Value |
|------------|---------------|---------------|
| `custom.sponsor` | `sponsor` | `fred` |
| `custom.delivery-team` | `delivery-team` | `risk team` |
| `custom.color` | `color` | `gold` |
| `custom.size` | `size` | `large` |
| `custom.thickness` | `thickness` | `0.3` |
| `custom.top-ratio` | `top-ratio` | `0.2` |
| `custom.show-shadow` | `show-shadow` | `true` |

**Rules:**
- Multi-word parameters: use kebab-case (`delivery-team`, not `delivery_team`)
- Always prefix with `custom.` in CSV columns
- In YAML/JSON: drop the `custom.` prefix (it's implied by the `custom` section)

---

## Complete Examples

### Example 1: Badge with Sponsor

**CSV:**
```csv
name,label,shape,x,y,w,h,fill,stroke,custom.sponsor,custom.delivery-team,custom.color,custom.size
fred_badge,Platinum Sponsor,custom.badge,0,0,1.5,1.2,#fff9c4,#f9a825,fred,risk team,gold,large
acme_badge,Gold Sponsor,custom.badge,2,0,1.5,1.2,#e3f2fd,#1976d2,acme,platform team,blue,medium
```

**YAML:**
```yaml
nodes:
  - name: fred_badge
    label: Platinum Sponsor
    shape: custom.badge
    x: 0
    y: 0
    w: 1.5
    h: 1.2
    fill: "#fff9c4"
    stroke: "#f9a825"
    custom:
      sponsor: fred
      delivery-team: risk team
      color: gold
      size: large
      
  - name: acme_badge
    label: Gold Sponsor
    shape: custom.badge
    x: 2
    y: 0
    w: 1.5
    h: 1.2
    fill: "#e3f2fd"
    stroke: "#1976d2"
    custom:
      sponsor: acme
      delivery-team: platform team
      color: blue
      size: medium
```

**JSON:**
```json
{
  "nodes": [
    {
      "name": "fred_badge",
      "label": "Platinum Sponsor",
      "shape": "custom.badge",
      "x": 0,
      "y": 0,
      "w": 1.5,
      "h": 1.2,
      "fill": "#fff9c4",
      "stroke": "#f9a825",
      "custom": {
        "sponsor": "fred",
        "delivery-team": "risk team",
        "color": "gold",
        "size": "large"
      }
    },
    {
      "name": "acme_badge",
      "label": "Gold Sponsor",
      "shape": "custom.badge",
      "x": 2,
      "y": 0,
      "w": 1.5,
      "h": 1.2,
      "fill": "#e3f2fd",
      "stroke": "#1976d2",
      "custom": {
        "sponsor": "acme",
        "delivery-team": "platform team",
        "color": "blue",
        "size": "medium"
      }
    }
  ]
}
```

---

### Example 2: Mixed Shapes with Different Parameters

**CSV:**
```csv
name,label,shape,x,y,w,h,custom.thickness,custom.top-ratio,custom.depth,custom.head-size,custom.direction
cross1,Thin,custom.rounded-cross,0,0,1,1,0.2,,,
cross2,Thick,custom.rounded-cross,2,0,1,1,0.4,,,
db1,Database,custom.cylinder,0,2,1.5,1.5,,0.15,0.2,,
db2,Cache,custom.cylinder,2,2,1.5,1.5,,0.25,0.1,,
arrow1,Flow,custom.arrow-block,0,4,2,0.8,,,0.3,right
arrow2,Return,custom.arrow-block,2,4,2,0.8,,,0.35,left
```

**YAML:**
```yaml
nodes:
  - name: cross1
    label: Thin
    shape: custom.rounded-cross
    x: 0
    y: 0
    w: 1
    h: 1
    custom:
      thickness: 0.2
      
  - name: cross2
    label: Thick
    shape: custom.rounded-cross
    x: 2
    y: 0
    w: 1
    h: 1
    custom:
      thickness: 0.4
      
  - name: db1
    label: Database
    shape: custom.cylinder
    x: 0
    y: 2
    w: 1.5
    h: 1.5
    custom:
      top-ratio: 0.15
      depth: 0.2
      
  - name: db2
    label: Cache
    shape: custom.cylinder
    x: 2
    y: 2
    w: 1.5
    h: 1.5
    custom:
      top-ratio: 0.25
      depth: 0.1
      
  - name: arrow1
    label: Flow
    shape: custom.arrow-block
    x: 0
    y: 4
    w: 2
    h: 0.8
    custom:
      head-size: 0.3
      direction: right
      
  - name: arrow2
    label: Return
    shape: custom.arrow-block
    x: 2
    y: 4
    w: 2
    h: 0.8
    custom:
      head-size: 0.35
      direction: left
```

---

## Parser Implementation

### CSV Parser

```javascript
function parseCSVRow(row) {
    const node = {
        name: row.name,
        label: row.label,
        shape: row.shape,
        x: parseFloat(row.x),
        y: parseFloat(row.y),
        w: parseFloat(row.w),
        h: parseFloat(row.h),
        custom: {}
    };
    
    // Extract all custom.* columns
    for (const [key, value] of Object.entries(row)) {
        if (key.startsWith('custom.') && value) {
            // Remove 'custom.' prefix to get parameter name
            const paramName = key.substring(7);
            
            // Auto-detect type
            if (value === 'true') {
                node.custom[paramName] = true;
            } else if (value === 'false') {
                node.custom[paramName] = false;
            } else if (!isNaN(value) && value !== '') {
                node.custom[paramName] = parseFloat(value);
            } else {
                node.custom[paramName] = value;
            }
        }
    }
    
    // Remove empty custom object
    if (Object.keys(node.custom).length === 0) {
        delete node.custom;
    }
    
    return node;
}

// Example
const csvRow = {
    name: 'sponsor1',
    shape: 'custom.badge',
    x: '0',
    y: '0',
    w: '1',
    h: '1',
    'custom.sponsor': 'fred',
    'custom.delivery-team': 'risk team',
    'custom.color': 'gold',
    'custom.size': 'large'
};

const parsed = parseCSVRow(csvRow);
// {
//   name: 'sponsor1',
//   shape: 'custom.badge',
//   x: 0, y: 0, w: 1, h: 1,
//   custom: {
//     sponsor: 'fred',
//     'delivery-team': 'risk team',
//     color: 'gold',
//     size: 'large'
//   }
// }
```

### YAML/JSON Parser

```javascript
function parseNode(node) {
    // YAML/JSON already has correct structure
    // Just validate and return
    const result = {
        name: node.name,
        label: node.label,
        shape: node.shape,
        x: node.x,
        y: node.y,
        w: node.w,
        h: node.h
    };
    
    // Copy custom parameters if present
    if (node.custom && Object.keys(node.custom).length > 0) {
        result.custom = { ...node.custom };
    }
    
    return result;
}
```

### Unified Parser

```javascript
class CustomShapeParser {
    /**
     * Parse node from any format
     */
    static parse(input) {
        // Check if CSV format (has custom.* properties)
        const hasCustomColumns = Object.keys(input).some(k => k.startsWith('custom.'));
        
        if (hasCustomColumns) {
            return this.parseCSV(input);
        } else {
            return this.parseStructured(input);
        }
    }
    
    static parseCSV(row) {
        const node = {
            name: row.name,
            label: row.label,
            shape: row.shape,
            x: parseFloat(row.x),
            y: parseFloat(row.y),
            w: parseFloat(row.w),
            h: parseFloat(row.h),
            custom: {}
        };
        
        // Extract custom.* columns
        for (const [key, value] of Object.entries(row)) {
            if (key.startsWith('custom.') && value) {
                const paramName = key.substring(7);
                node.custom[paramName] = this.parseValue(value);
            }
        }
        
        if (Object.keys(node.custom).length === 0) {
            delete node.custom;
        }
        
        return node;
    }
    
    static parseStructured(node) {
        // YAML/JSON format - already structured
        return {
            ...node,
            custom: node.custom || {}
        };
    }
    
    static parseValue(value) {
        if (value === 'true') return true;
        if (value === 'false') return false;
        if (!isNaN(value) && value !== '') return parseFloat(value);
        return value;
    }
    
    /**
     * Check if node uses custom shape
     */
    static isCustomShape(node) {
        return node.shape && node.shape.startsWith('custom.');
    }
    
    /**
     * Get custom shape name
     */
    static getShapeName(node) {
        if (!this.isCustomShape(node)) return null;
        return node.shape.substring(7); // Remove 'custom.'
    }
}
```

---

## CSV Editing in Spreadsheets

### Column Organization

Organize columns for easy editing:

```csv
name,label,shape,x,y,w,h,fill,stroke,custom.sponsor,custom.delivery-team,custom.color,custom.size,custom.thickness
```

**Tips:**
- Group standard columns first (`name`, `label`, `shape`, `x`, `y`, `w`, `h`)
- Group styling columns next (`fill`, `stroke`, `opacity`)
- Group all `custom.*` columns together at the end
- Use empty cells for unused parameters
- Spreadsheet formulas work on custom columns!

### Example in Excel/Sheets

| name | label | shape | x | y | w | h | custom.sponsor | custom.delivery-team | custom.color | custom.size |
|------|-------|-------|---|---|---|---|----------------|---------------------|--------------|-------------|
| sponsor1 | Platinum | custom.badge | 0 | 0 | 1 | 1 | fred | risk team | gold | large |
| sponsor2 | Gold | custom.badge | 2 | 0 | 1 | 1 | acme | platform team | blue | medium |
| web | Server | custom.rounded-cross | 0 | 2 | 2 | 1 | | | #e3f2fd | |

**Advantages:**
- Each parameter has its own sortable/filterable column
- Empty cells are visually clear
- Can use spreadsheet formulas: `=IF(custom.sponsor="fred", "gold", "blue")`
- Copy-paste friendly between rows
- No special character escaping needed

---

## Summary

### Quick Reference

**CSV Format:**
```csv
name,label,shape,x,y,w,h,custom.sponsor,custom.delivery-team
sponsor1,Platinum,custom.badge,0,0,1,1,fred,risk team
```

**YAML Format:**
```yaml
- name: sponsor1
  shape: custom.badge
  custom:
    sponsor: fred
    delivery-team: risk team
```

**JSON Format:**
```json
{
  "name": "sponsor1",
  "shape": "custom.badge",
  "custom": {
    "sponsor": "fred",
    "delivery-team": "risk team"
  }
}
```

### Benefits

✅ **CSV:** Each parameter = one column (spreadsheet-friendly)  
✅ **YAML/JSON:** Clean nested structure under `custom`  
✅ **Universal:** `custom.param-name` works everywhere  
✅ **Type-safe:** Automatic detection (string/number/boolean)  
✅ **No escaping:** Spaces and special chars work in all formats  

This is the **recommended approach** for custom shape parameters across all three formats!