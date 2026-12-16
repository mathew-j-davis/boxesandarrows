# Boxes and Arrows - Diagram Generator

A data-driven diagram generation tool that creates box-and-arrow diagrams from CSV or YAML files.

**Export to:** LaTeX/TikZ • SVG • Draw.io • Text (ASCII/Unicode)

## Features

✨ **Multiple Output Formats**
- **LaTeX/TikZ** - Publication-quality vector graphics
- **SVG** - Web-ready scalable graphics
- **Draw.io** - Editable diagrams with custom shapes
- **Text** - Monospace ASCII/Unicode for terminals

📊 **Rich Diagramming**
- Absolute and relative positioning
- Container nesting with padding control
- Multiple edge routing patterns
- Curved paths with Bezier curves
- Custom shapes (Draw.io)
- Icons and symbols (text mode)

🎨 **Flexible Styling**
- Multiple line styles: solid, dashed, dotted
- Light and heavy weights
- Arrow heads and decorators
- Global style files (JSON/YAML)
- Per-element styling

## Quick Start

```bash
# Install
npm install

# Generate SVG diagram
node src/index.js -n examples/nodes.csv -e examples/edges.csv -r svg -o output/diagram.svg

# Generate text diagram
node src/index.js -n examples/icon-demo-nodes.csv -r text -o output/diagram.txt

# Generate Draw.io file
node src/index.js -n examples/microservices-grid.csv -r drawio -o output/diagram.drawio

# Generate LaTeX (default)
node src/index.js -n examples/nodes.csv -e examples/edges.csv -o output/diagram.tex
```

## Input Formats

**CSV:**
```csv
name,x,y,width,height,label
server,0,0,10,5,Web Server
database,15,0,10,5,Database
```

**YAML:**
```yaml
---
type: node
name: server
x: 0
y: 0
width: 10
height: 5
label: Web Server
---
type: edge
from: server
to: database
label: Query
```

## Examples

Explore the `examples/` directory:

**Simple:**
- `nodes.csv` + `edges.csv` - Basic diagram
- `icon-demo-nodes.csv` - Text mode with icons
- `all-patterns-*.csv` - Line style showcase

**Complex:**
- `microservices-grid.csv` - Service architecture
- `nested-per-side-padding.csv` - Container nesting
- `data-pipeline.csv` - Data flow
- `deep-nested.csv` - 7-level hierarchy

**Generate:**
```bash
# All patterns showcase (text)
node src/index.js -n examples/all-patterns-nodes.csv -e examples/all-patterns-edges.csv -r text -o test-output/patterns.txt

# Icon demo
node src/index.js -n examples/icon-demo-nodes.csv -r text -o test-output/icons.txt

# Microservices (SVG)
node src/index.js -n examples/microservices-grid.csv -r svg -o test-output/microservices.svg
```

## Documentation

- **[USAGE.md](USAGE.md)** - Comprehensive usage guide with examples
- **[docs/icon-text-feature.md](docs/icon-text-feature.md)** - Text icon system
- **[docs/text-safe-characters.md](docs/text-safe-characters.md)** - Verified Unicode characters
- **[docs/TEXT-RENDERING-ARCHITECTURE.md](docs/TEXT-RENDERING-ARCHITECTURE.md)** - Text renderer design
- **[examples/PADDING_PATTERNS.md](examples/PADDING_PATTERNS.md)** - Nesting strategies
- **[custom-shapes/README.md](custom-shapes/README.md)** - Draw.io custom shapes

## Text Renderer Features

**Line Styles:**
```
Solid:  ─────  ━━━━━
Dashed: ╌╌╌╌╌  ╍╍╍╍╍
Dotted: · · ·  :::::
```

**Arrows & Symbols:**
```
Arrows: ▲ ▼ ◀ ▶
Dots:   ● ○
Icons:  ■ ◆ ◇ □ ★ ☆
```

**Example Output:**
```
           Server              Database                Cache
┌────────────┐      ┌────────────┐      ┌────────────┐
│ ■          │      │     ◆      │      │         ◇  │
│            │──────▶            │╌╌╌╌╌▶│            │
└────────────┘      └────────────┘      └────────────┘
```

## Command-Line Options

```
node src/index.js [options]

  -n, --nodes <files>     Node files (CSV/YAML, comma-separated)
  -e, --edges <files>     Edge files (CSV/YAML, comma-separated)
  -y, --yaml <file>       Mixed YAML file (nodes + edges)
  -r, --renderer <type>   Output format: latex, svg, drawio, text [default: latex]
  -o, --output <path>     Output file path [default: output/diagram]
  -s, --style <file>      Style file (JSON/YAML)
  -g, --grid <spacing>    Grid spacing
  --verbose               Verbose output
  -h, --help              Show help
```

## Requirements

**Node.js:** ≥14.0.0

**For LaTeX output:**
- LaTeX with TikZ/PGF
- xcolor with SVG color names
- standalone document class

**For other outputs:** No additional requirements

## Testing

```bash
npm test                 # Run all tests
npm run test:watch       # Watch mode
npm run test:coverage    # Coverage report
npm run test:visual      # Text visual output test
```

## Project Status

**Active development** - Core features are stable. The tool is in use for production diagrams.

**What works:**
- ✅ All 4 renderers (LaTeX, SVG, Draw.io, Text)
- ✅ Absolute and relative positioning
- ✅ Container nesting with padding
- ✅ Edge routing and styling
- ✅ Icons and symbols (text mode)
- ✅ Custom shapes (Draw.io)

**Known limitations:**
- Text renderer: Use only verified 1-column Unicode characters
- Draw.io: Custom shapes require JavaScript definitions
- LaTeX: Requires LaTeX installation

See [USAGE.md](USAGE.md) for detailed documentation and examples.

## Repository

GitHub: [mathew-j-davis/boxesandarrows](https://github.com/mathew-j-davis/boxesandarrows)

## License

MIT License - See LICENSE file for details

## Author

Mat Davis

## Contributing

Contributions welcome! Submit issues or pull requests.

---

**Quick Navigation:**
- [Usage Guide](USAGE.md) - Complete documentation
- [Examples](examples/) - Working examples
- [Tests](tests/README.md) - Testing guide
- [Custom Shapes](custom-shapes/README.md) - Draw.io shapes
- [Scripts](scripts/README.md) - Utility scripts
- [Utilities](utilities/README.md) - File conversion tools
