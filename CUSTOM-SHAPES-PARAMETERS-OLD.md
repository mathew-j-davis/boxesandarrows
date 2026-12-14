# Custom Shape Parameters - Cross-Format Syntax Guide

This document describes how to pass parameters to custom shapes in a way that works across CSV, YAML, and JSON formats.

## Shape Naming Convention

**Format:** `custom.shape-name`

| Format | Syntax | Example |
|--------|--------|---------|
| **CSV** | `shape,custom.rounded-cross` | ✅ Works |
| **YAML** | `shape: custom.rounded-cross` | ✅ Works |
| **JSON** | `"shape": "custom.rounded-cross"` | ✅ Works |
| **Draw.io** | `mxgraph.custom.rounded_cross` | ✅ Works |

**Components:**
- **Namespace:** `custom`
- **Separator:** `.` (dot)
- **Shape name:** `kebab-case` (e.g., `rounded-cross`, `arrow-block`, `badge`)

**Benefits:**
- ✅ Universal - works in CSV, YAML, JSON, XML
- ✅ Clear namespace separation
- ✅ Easy to parse: `shape.startsWith('custom.')`
- ✅ No escaping needed in any format
- ✅ Readable and familiar

---

## Parameter Syntax by Format

### CSV: String-Based Parameters

Use a dedicated `custom_params` column with `key=value` pairs:

```csv
name,label,shape,x,y,w,h,custom_params
web,Web Server,custom.rounded-cross,0,0,2,1,thickness=0.3
sponsor,Sponsor Logo,custom.badge,2,0,1,1,sponsor=fred;color=blue;size=large
db,Database,custom.cylinder,0,1,2,1,topRatio=0.2;depth=0.15
```

**Format:** `param1=value1;param2=value2;param3=value3`
- **Separator:** `;` (semicolon) between parameters
- **Assignment:** `=` (equals) for key-value
- **No spaces** around `=` or `;` (avoids parsing issues)

---

### YAML: Nested Object

YAML supports structured data, so use a nested object:

```yaml
nodes:
  - name: web
    label: Web Server
    shape: custom.rounded-cross
    x: 0
    y: 0
    w: 2
    h: 1
    custom_params:
      thickness: 0.3
      
  - name: sponsor
    label: Sponsor Logo
    shape: custom.badge
    x: 2
    y: 0
    w: 1
    h: 1
    custom_params:
      sponsor: fred        # String value
      color: blue          # String value
      size: large          # String value (enum)
      
  - name: db
    label: Database
    shape: custom.cylinder
    x: 0
    y: 1
    w: 2
    h: 1
    custom_params:
      topRatio: 0.2        # Numeric value
      depth: 0.15          # Numeric value
      showShadow: true     # Boolean value
```

**Format:** Nested `custom_params` object with typed values

---

### JSON: Nested Object

JSON uses the same structure as YAML:

```json
{
  "nodes": [
    {
      "name": "web",
      "label": "Web Server",
      "shape": "custom.rounded-cross",
      "x": 0,
      "y": 0,
      "w": 2,
      "h": 1,
      "custom_params": {
        "thickness": 0.3
      }
    },
    {
      "name": "sponsor",
      "label": "Sponsor Logo",
      "shape": "custom.badge",
      "x": 2,
      "y": 0,
      "w": 1,
      "h": 1,
      "custom_params": {
        "sponsor": "fred",
        "color": "blue",
        "size": "large"
      }
    },
    {
      "name": "db",
      "label": "Database",
      "shape": "custom.cylinder",
      "x": 0,
      "y": 1,
      "w": 2,
      "h": 1,
      "custom_params": {
        "topRatio": 0.2,
        "depth": 0.15,
        "showShadow": true
      }
    }
  ]
}
```

---

## Parameter Value Types

### Automatic Type Detection

The parser automatically detects types from CSV string format:

```javascript
function parseCustomParams(paramsString) {
    const params = {};
    
    if (!paramsString) return params;
    
    // Split by semicolon
    const pairs = paramsString.split(';');
    
    for (const pair of pairs) {
        const [key, value] = pair.split('=').map(s => s.trim());
        if (!key || value === undefined) continue;
        
        // Auto-detect type
        if (value === 'true') {
            params[key] = true;
        } else if (value === 'false') {
            params[key] = false;
        } else if (!isNaN(value) && value !== '') {
            params[key] = parseFloat(value);
        } else {
            params[key] = value; // String
        }
    }
    
    return params;
}
```

**Examples:**

```javascript
parseCustomParams('thickness=0.3')
// → { thickness: 0.3 }

parseCustomParams('sponsor=fred;color=blue;size=large')
// → { sponsor: "fred", color: "blue", size: "large" }

parseCustomParams('topRatio=0.2;depth=0.15;showShadow=true')
// → { topRatio: 0.2, depth: 0.15, showShadow: true }
```

---

## Special Characters in Values

### CSV: Use URL Encoding

```csv
# Value with space: "My Company"
custom_params,sponsor=My%20Company;color=blue

# Value with semicolon: "fred;bob"
custom_params,sponsor=fred%3Bbob;color=blue

# Value with equals: "key=value"
custom_params,note=key%3Dvalue;color=blue
```

**Encoding table:**
- Space → `%20`
- `;` → `%3B`
- `=` → `%3D`
- `&` → `%26`

### YAML: Use Quotes

```yaml
custom_params:
  sponsor: "My Company"
  note: "Contains: special; chars"
  formula: "key=value"
```

### JSON: Automatic Escaping

```json
{
  "custom_params": {
    "sponsor": "My Company",
    "note": "Contains: special; chars",
    "formula": "key=value"
  }
}
```

---

## Complete Example: Custom Badge with Sponsor

### Shape Definition (`custom.badge`)

```javascript
mxShapeCustomBadge.prototype.customProperties = [
    {
        name: 'sponsor',
        dispName: 'Sponsor Name',
        type: 'string',
        defVal: ''
    },
    {
        name: 'color',
        dispName: 'Badge Color',
        type: 'enum',
        defVal: 'blue',
        enumList: [
            {val: 'blue', dispName: 'Blue'},
            {val: 'red', dispName: 'Red'},
            {val: 'green', dispName: 'Green'},
            {val: 'gold', dispName: 'Gold'}
        ]
    },
    {
        name: 'size',
        dispName: 'Badge Size',
        type: 'enum',
        defVal: 'medium',
        enumList: [
            {val: 'small', dispName: 'Small'},
            {val: 'medium', dispName: 'Medium'},
            {val: 'large', dispName: 'Large'}
        ]
    }
];
```

### Usage in CSV

```csv
name,label,shape,x,y,w,h,custom_params
fred_badge,Sponsor,custom.badge,0,0,1,1,sponsor=fred;color=gold;size=large
acme_badge,Sponsor,custom.badge,2,0,1,1,sponsor=ACME%20Corp;color=blue;size=medium
```

### Usage in YAML

```yaml
nodes:
  - name: fred_badge
    label: Sponsor
    shape: custom.badge
    x: 0
    y: 0
    w: 1
    h: 1
    custom_params:
      sponsor: fred
      color: gold
      size: large
      
  - name: acme_badge
    label: Sponsor
    shape: custom.badge
    x: 2
    y: 0
    w: 1
    h: 1
    custom_params:
      sponsor: "ACME Corp"
      color: blue
      size: medium
```

### Usage in JSON

```json
{
  "nodes": [
    {
      "name": "fred_badge",
      "label": "Sponsor",
      "shape": "custom.badge",
      "x": 0,
      "y": 0,
      "w": 1,
      "h": 1,
      "custom_params": {
        "sponsor": "fred",
        "color": "gold",
        "size": "large"
      }
    },
    {
      "name": "acme_badge",
      "label": "Sponsor",
      "shape": "custom.badge",
      "x": 2,
      "y": 0,
      "w": 1,
      "h": 1,
      "custom_params": {
        "sponsor": "ACME Corp",
        "color": "blue",
        "size": "medium"
      }
    }
  ]
}
```

---

## Alternative CSV Syntax Options

### Option 1: Semicolon-Separated (RECOMMENDED)

```csv
name,label,shape,custom_params
sponsor,Logo,custom.badge,sponsor=fred;color=gold;size=large
```

**Pros:**
- ✅ Simple and flexible
- ✅ Human-readable
- ✅ Easy to edit

**Cons:**
- ⚠️ Limited to flat key-value pairs
- ⚠️ Special characters need URL encoding

---

### Option 2: JSON in CSV Cell

```csv
name,label,shape,custom_params
sponsor,Logo,custom.badge,"{""sponsor"":""fred"",""color"":""gold""}"
```

**Pros:**
- ✅ Structured
- ✅ Supports nesting

**Cons:**
- ❌ Requires escaping quotes
- ❌ Harder to read/edit

---

### Option 3: Multiple Columns

```csv
name,label,shape,param.sponsor,param.color,param.size
sponsor,Logo,custom.badge,fred,gold,large
```

**Pros:**
- ✅ Clear
- ✅ Easy to edit in spreadsheet

**Cons:**
- ❌ Need column for each parameter
- ❌ Not flexible for varying parameters

---

## Unified Parser Implementation

```javascript
class CustomShapeParser {
    /**
     * Parse node from any format (CSV, YAML, JSON)
     */
    static parseNode(node) {
        const result = {
            name: node.name,
            label: node.label,
            shape: node.shape,
            x: node.x,
            y: node.y,
            w: node.w,
            h: node.h,
            customParams: {}
        };
        
        // Check if custom shape
        if (node.shape && node.shape.startsWith('custom.')) {
            result.customShapeName = node.shape.substring(7);
            result.isCustom = true;
        }
        
        // Parse parameters based on input type
        if (typeof node.custom_params === 'string') {
            // CSV format: "key=value;key2=value2"
            result.customParams = this.parseParamString(node.custom_params);
        } else if (typeof node.custom_params === 'object') {
            // YAML/JSON format: already an object
            result.customParams = node.custom_params || {};
        }
        
        return result;
    }
    
    /**
     * Parse CSV parameter string
     */
    static parseParamString(str) {
        const params = {};
        if (!str) return params;
        
        const pairs = str.split(';');
        for (const pair of pairs) {
            const [key, value] = pair.split('=').map(s => s.trim());
            if (!key || value === undefined) continue;
            
            // Type detection
            if (value === 'true') {
                params[key] = true;
            } else if (value === 'false') {
                params[key] = false;
            } else if (!isNaN(value) && value !== '') {
                params[key] = parseFloat(value);
            } else {
                // Decode URL encoding
                params[key] = decodeURIComponent(value);
            }
        }
        
        return params;
    }
    
    /**
     * Convert to draw.io shape ID
     */
    static toDrawioShapeId(shapeName) {
        // custom.rounded-cross → mxgraph.custom.rounded_cross
        return `mxgraph.${shapeName.replace(/-/g, '_')}`;
    }
}

// Example usage with CSV
const csvNode = {
    name: 'sponsor',
    shape: 'custom.badge',
    custom_params: 'sponsor=fred;color=gold;size=large'
};

const parsed = CustomShapeParser.parseNode(csvNode);
// → {
//     customShapeName: 'badge',
//     isCustom: true,
//     customParams: { sponsor: 'fred', color: 'gold', size: 'large' }
//   }

// Example usage with YAML/JSON
const yamlNode = {
    name: 'sponsor',
    shape: 'custom.badge',
    custom_params: {
        sponsor: 'fred',
        color: 'gold',
        size: 'large'
    }
};

const parsedYaml = CustomShapeParser.parseNode(yamlNode);
// → Same result as CSV!

// Convert to draw.io
const shapeId = CustomShapeParser.toDrawioShapeId('custom.badge');
// → 'mxgraph.custom.badge'
```

---

## Summary & Recommendations

### Shape Naming

| Element | Syntax | Example |
|---------|--------|---------|
| **Shape format** | `custom.shape-name` | `custom.rounded-cross` |
| **Namespace** | `custom` | Required prefix |
| **Separator** | `.` (dot) | Universal separator |
| **Name style** | `kebab-case` | `arrow-block`, `badge` |

### Parameters

| Format | Syntax | Example |
|--------|--------|---------|
| **CSV** | `key=value;key2=value2` | `sponsor=fred;color=gold` |
| **YAML** | Nested object | `custom_params: {sponsor: fred}` |
| **JSON** | Nested object | `"custom_params": {"sponsor": "fred"}` |

### Type Detection

| Value | Detected Type | Example |
|-------|---------------|---------|
| `0.3`, `123` | Number | `thickness=0.3` → `0.3` |
| `true`, `false` | Boolean | `showShadow=true` → `true` |
| Any other | String | `sponsor=fred` → `"fred"` |

### Special Characters

| Format | Handling | Example |
|--------|----------|---------|
| **CSV** | URL encode | `My%20Company`, `fred%3Bbob` |
| **YAML** | Use quotes | `sponsor: "My Company"` |
| **JSON** | Auto-escaped | `"sponsor": "My Company"` |

---

## Quick Reference

**CSV Example:**
```csv
name,label,shape,x,y,w,h,custom_params
web,Server,custom.rounded-cross,0,0,2,1,thickness=0.3
sponsor,Logo,custom.badge,2,0,1,1,sponsor=fred;color=gold;size=large
```

**YAML Example:**
```yaml
shape: custom.badge
custom_params:
  sponsor: fred
  color: gold
  size: large
```

**JSON Example:**
```json
{
  "shape": "custom.badge",
  "custom_params": {
    "sponsor": "fred",
    "color": "gold",
    "size": "large"
  }
}
```

**Parse in JavaScript:**
```javascript
// Detect custom shape
if (node.shape.startsWith('custom.')) {
    const shapeName = node.shape.substring(7);
    // Use shapeName...
}

// Parse parameters
const params = typeof node.custom_params === 'string'
    ? parseParamString(node.custom_params)
    : node.custom_params || {};
```

This syntax provides maximum compatibility and readability across all three formats! ✅
