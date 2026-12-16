# Documentation Index

Complete guide to Boxes and Arrows documentation.

## Getting Started

**New to Boxes and Arrows?** Start here:

1. **[README.md](README.md)** - Project overview and quick start
2. **[QUICK_REFERENCE.md](QUICK_REFERENCE.md)** - Command patterns and common examples
3. **[USAGE.md](USAGE.md)** - Comprehensive usage guide

## Core Documentation

### User Guides

| Document | Description | Use When |
|----------|-------------|----------|
| [README.md](README.md) | Project overview, features, quick start | First time using the tool |
| [USAGE.md](USAGE.md) | Complete usage guide with examples | Learning all features |
| [QUICK_REFERENCE.md](QUICK_REFERENCE.md) | Command patterns, CSV formats, examples | Need a quick lookup |

### Feature Documentation

| Document | Description |
|----------|-------------|
| [docs/icon-text-feature.md](docs/icon-text-feature.md) | Text renderer icon system (icon_text field) |
| [docs/text-safe-characters.md](docs/text-safe-characters.md) | Verified 1-column Unicode characters for text mode |
| [docs/TEXT-RENDERING-ARCHITECTURE.md](docs/TEXT-RENDERING-ARCHITECTURE.md) | Text renderer technical design |
| [docs/style-layering.md](docs/style-layering.md) | Multi-layer style system architecture |
| [docs/DRAWIO-ICONS-AND-STYLES.md](docs/DRAWIO-ICONS-AND-STYLES.md) | Draw.io icon and style features |
| [docs/DRAWIO-LABELS-DESIGN.md](docs/DRAWIO-LABELS-DESIGN.md) | Draw.io label positioning |
| [docs/DRAWIO-RENDERER-DESIGN.md](docs/DRAWIO-RENDERER-DESIGN.md) | Draw.io renderer architecture |
| [docs/DRAWIO-RENDERER-USAGE.md](docs/DRAWIO-RENDERER-USAGE.md) | Using the Draw.io renderer |

### Example Documentation

| Document | Description |
|----------|-------------|
| [examples/PADDING_PATTERNS.md](examples/PADDING_PATTERNS.md) | Nesting strategies and padding patterns |
| [examples/CURVED_EDGES.md](examples/CURVED_EDGES.md) | Bezier curve examples |
| [examples/EDGE_EXAMPLES.md](examples/EDGE_EXAMPLES.md) | Edge routing patterns |

### Component Documentation

| Document | Description |
|----------|-------------|
| [custom-shapes/README.md](custom-shapes/README.md) | Creating custom parameterized shapes for Draw.io |
| [scripts/README.md](scripts/README.md) | Draw.io shape encoding/decoding utilities |
| [utilities/README.md](utilities/README.md) | CSV column renaming tools |
| [tests/README.md](tests/README.md) | Running and writing tests |
| [play/README.md](play/README.md) | Exploration and POC files (archived) |

## By Task

### I want to...

#### Create a basic diagram
1. Read: [QUICK_REFERENCE.md](QUICK_REFERENCE.md) - "Simple Flow" pattern
2. Run: `node src/index.js -n nodes.csv -e edges.csv -r svg -o diagram.svg`

#### Add icons to text diagrams
1. Read: [docs/icon-text-feature.md](docs/icon-text-feature.md)
2. See: `examples/icon-demo-nodes.csv`
3. Check: [docs/text-safe-characters.md](docs/text-safe-characters.md) for safe characters

#### Create nested/container diagrams
1. Read: [examples/PADDING_PATTERNS.md](examples/PADDING_PATTERNS.md)
2. See: `examples/nested-per-side-padding.csv`, `examples/microservices-grid.csv`
3. Reference: [USAGE.md](USAGE.md) - "Nesting & Containers" section

#### Use different line styles
1. Read: [QUICK_REFERENCE.md](QUICK_REFERENCE.md) - "Styling" section
2. See: `examples/all-patterns-nodes.csv`, `examples/style-showcase-nodes.csv`
3. Reference: [USAGE.md](USAGE.md) - "Styling" section

#### Create curved edges
1. Read: [examples/CURVED_EDGES.md](examples/CURVED_EDGES.md)
2. See: `examples/curved-edges-nodes.csv`

#### Export to Draw.io
1. Read: [docs/DRAWIO-RENDERER-USAGE.md](docs/DRAWIO-RENDERER-USAGE.md)
2. Run: `node src/index.js -n nodes.csv -e edges.csv -r drawio -o diagram.drawio`

#### Create custom Draw.io shapes
1. Read: [custom-shapes/README.md](custom-shapes/README.md)
2. See: Example shapes in `custom-shapes/` directory

#### Understand the style system
1. Read: [docs/style-layering.md](docs/style-layering.md)
2. Reference: [USAGE.md](USAGE.md) - "Style Files" section

#### Run tests
1. Read: [tests/README.md](tests/README.md)
2. Run: `npm test`

## By Renderer

### LaTeX/TikZ
- **Main docs:** [README.md](README.md), [USAGE.md](USAGE.md)
- **Requirements:** LaTeX with TikZ/PGF, xcolor, standalone
- **Command:** `node src/index.js -n nodes.csv -e edges.csv -o diagram.tex`

### SVG
- **Main docs:** [USAGE.md](USAGE.md) - "Renderers" section
- **Features:** Web-ready scalable graphics
- **Command:** `node src/index.js -n nodes.csv -e edges.csv -r svg -o diagram.svg`

### Draw.io
- **Main docs:** [docs/DRAWIO-RENDERER-USAGE.md](docs/DRAWIO-RENDERER-USAGE.md)
- **Custom shapes:** [custom-shapes/README.md](custom-shapes/README.md)
- **Shape tools:** [scripts/README.md](scripts/README.md)
- **Command:** `node src/index.js -n nodes.csv -e edges.csv -r drawio -o diagram.drawio`

### Text (ASCII/Unicode)
- **Main docs:** [docs/TEXT-RENDERING-ARCHITECTURE.md](docs/TEXT-RENDERING-ARCHITECTURE.md)
- **Icons:** [docs/icon-text-feature.md](docs/icon-text-feature.md)
- **Safe characters:** [docs/text-safe-characters.md](docs/text-safe-characters.md)
- **Examples:** `examples/icon-demo-nodes.csv`, `examples/all-patterns-*.csv`
- **Command:** `node src/index.js -n nodes.csv -e edges.csv -r text -o diagram.txt`

## By Feature

### Positioning
- **Absolute:** [QUICK_REFERENCE.md](QUICK_REFERENCE.md) - "Positioning > Absolute"
- **Relative:** [USAGE.md](USAGE.md) - "Relative Positioning and Sizing"
- **Examples:** `examples/auto-anchor-grid.yaml`, `examples/horizontal-row-overlap.yaml`

### Nesting & Containers
- **Guide:** [examples/PADDING_PATTERNS.md](examples/PADDING_PATTERNS.md)
- **Usage:** [USAGE.md](USAGE.md) - "Nesting & Containers"
- **Examples:** `examples/nested-per-side-padding.csv`, `examples/deep-nested.csv`

### Edge Routing
- **Guide:** [examples/EDGE_EXAMPLES.md](examples/EDGE_EXAMPLES.md)
- **Usage:** [USAGE.md](USAGE.md) - "Edge Routing"
- **Examples:** `examples/routing-demo-*.csv`, `examples/curved-edges-*.csv`

### Styling
- **System:** [docs/style-layering.md](docs/style-layering.md)
- **Usage:** [USAGE.md](USAGE.md) - "Styling", "Style Files"
- **Quick ref:** [QUICK_REFERENCE.md](QUICK_REFERENCE.md) - "Styling"
- **Examples:** `examples/all-patterns-*.csv`, `examples/style-showcase-*.csv`

### Icons (Text Mode)
- **Complete guide:** [docs/icon-text-feature.md](docs/icon-text-feature.md)
- **Character list:** [docs/text-safe-characters.md](docs/text-safe-characters.md)
- **Quick ref:** [QUICK_REFERENCE.md](QUICK_REFERENCE.md) - "Text Renderer Specific > Icons"
- **Example:** `examples/icon-demo-nodes.csv`

### Custom Shapes (Draw.io)
- **Complete guide:** [custom-shapes/README.md](custom-shapes/README.md)
- **Shape encoding:** [scripts/README.md](scripts/README.md)
- **Examples:** Files in `custom-shapes/` directory

## Examples Directory

All working examples are in `examples/`:

**Basic:**
- `nodes.csv` + `edges.csv` - Simple diagram
- `mixed.yaml` - Full-featured YAML example

**Text Renderer:**
- `icon-demo-nodes.csv` - Icon examples
- `all-patterns-*.csv` - All line styles (solid/dashed/dotted, light/heavy)
- `style-showcase-*.csv` - Style combinations

**Routing:**
- `routing-demo-*.csv` - Arrow heads and routing
- `curved-edges-*.csv` - Curved Bezier paths
- `layer-test-*.csv` - Multi-layer edges

**Nesting:**
- `nested-per-side-padding.csv` - Per-side padding
- `deep-nested.csv` - 7-level hierarchy
- `spaced-nesting.csv` - Spacing patterns

**Complex:**
- `microservices-grid.csv` - Microservice architecture
- `data-pipeline.csv` - Data flow diagram
- `data-flow-*.csv` - Complex data flow

**Custom Shapes:**
- `custom-shapes-*.csv` - Custom shape examples
- `dynamic-shapes-*.csv` - Dynamic sizing

**Legacy/Reference:**
- Various positioning and sizing examples

## Utilities

### Draw.io Shape Tools
**Location:** `scripts/`
- `encode-shape.js` - Convert shape XML to portable library
- `decode-shape.js` - Extract shapes from library

**Documentation:** [scripts/README.md](scripts/README.md)

### CSV Column Renaming
**Location:** `utilities/`
- `rename_edge_csv_columns.js` - Rename edge CSV columns
- `rename_node_csv_columns.js` - Rename node CSV columns

**Documentation:** [utilities/README.md](utilities/README.md)

## Testing

**Location:** `tests/`

**Commands:**
```bash
npm test                 # Run all tests
npm run test:watch       # Watch mode
npm run test:coverage    # Coverage report
npm run test:visual      # Text visual output
```

**Documentation:** [tests/README.md](tests/README.md)

## Command Reference

### Generate Diagrams

```bash
# LaTeX (default)
node src/index.js -n nodes.csv -e edges.csv -o diagram.tex

# SVG
node src/index.js -n nodes.csv -e edges.csv -r svg -o diagram.svg

# Draw.io
node src/index.js -n nodes.csv -e edges.csv -r drawio -o diagram.drawio

# Text
node src/index.js -n nodes.csv -e edges.csv -r text -o diagram.txt

# YAML input
node src/index.js -y diagram.yaml -r svg -o diagram.svg

# Multiple files
node src/index.js -n nodes1.csv,nodes2.csv -e edges.csv -r svg -o output.svg

# With style
node src/index.js -n nodes.csv -e edges.csv -s style.json -r svg -o output.svg
```

## Documentation Maintenance

### For Maintainers

**When adding a new feature:**
1. Update [USAGE.md](USAGE.md) with feature description and examples
2. Add to [QUICK_REFERENCE.md](QUICK_REFERENCE.md) if commonly used
3. Create detailed doc in `docs/` if complex
4. Add example file(s) to `examples/`
5. Update this index

**When creating examples:**
1. Place in `examples/` directory
2. Use clear, descriptive names
3. Add to [USAGE.md](USAGE.md) examples section
4. Consider adding `.md` documentation if pattern is complex

**When documenting components:**
1. Place component README in component directory
2. Add to this index under "Component Documentation"
3. Link from main [README.md](README.md) if user-facing

## Repository Structure

```
boxesandarrows/
├── README.md                   # Main project overview
├── USAGE.md                    # Complete usage guide
├── QUICK_REFERENCE.md          # Quick lookup reference
├── DOCUMENTATION_INDEX.md      # This file
│
├── docs/                       # Technical documentation
│   ├── icon-text-feature.md
│   ├── text-safe-characters.md
│   ├── TEXT-RENDERING-ARCHITECTURE.md
│   ├── style-layering.md
│   └── DRAWIO-*.md
│
├── examples/                   # Working examples
│   ├── *.csv                   # Example diagrams
│   ├── *.yaml                  # YAML examples
│   └── *.md                    # Feature documentation
│
├── custom-shapes/              # Draw.io custom shapes
│   └── README.md
│
├── scripts/                    # Utility scripts
│   └── README.md
│
├── utilities/                  # Conversion tools
│   └── README.md
│
├── tests/                      # Test suite
│   └── README.md
│
└── src/                        # Source code
    ├── index.js                # Main entry point
    └── renderers/              # Output renderers
```

## Getting Help

1. **Check this index** for relevant documentation
2. **Search examples/** for similar patterns
3. **Read error messages** - they often point to the solution
4. **Use `--verbose` flag** for diagnostic output
5. **Check GitHub issues** - [github.com/mathew-j-davis/boxesandarrows/issues](https://github.com/mathew-j-davis/boxesandarrows/issues)

## Contributing

See main [README.md](README.md) for contribution guidelines.
