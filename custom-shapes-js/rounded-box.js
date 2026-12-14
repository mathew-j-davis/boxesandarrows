/**
 * Rounded Box Shape
 *
 * Parameters:
 *   radius - Corner radius as fraction of size (default: 0.1, range: 0-0.5)
 *
 * Connection points:
 *   - Cardinal directions (N, E, S, W)
 *   - Corners (NE, SE, SW, NW)
 */

function paintShape(canvas, w, h, params) {
    const radiusFraction = params.radius || 0.1;
    const radius = Math.min(w, h) * Math.min(radiusFraction, 0.5);

    canvas.begin();

    // Start from top-left, after the corner
    canvas.moveTo(radius, 0);

    // Top edge
    canvas.lineTo(w - radius, 0);

    // Top-right corner (approximated with lines)
    const segments = 8;
    for (let i = 0; i <= segments; i++) {
        const angle = (Math.PI * 1.5) + (Math.PI * 0.5 * i / segments);
        const x = w - radius + radius * Math.cos(angle);
        const y = radius + radius * Math.sin(angle);
        canvas.lineTo(x, y);
    }

    // Right edge
    canvas.lineTo(w, h - radius);

    // Bottom-right corner
    for (let i = 0; i <= segments; i++) {
        const angle = 0 + (Math.PI * 0.5 * i / segments);
        const x = w - radius + radius * Math.cos(angle);
        const y = h - radius + radius * Math.sin(angle);
        canvas.lineTo(x, y);
    }

    // Bottom edge
    canvas.lineTo(radius, h);

    // Bottom-left corner
    for (let i = 0; i <= segments; i++) {
        const angle = (Math.PI * 0.5) + (Math.PI * 0.5 * i / segments);
        const x = radius + radius * Math.cos(angle);
        const y = h - radius + radius * Math.sin(angle);
        canvas.lineTo(x, y);
    }

    // Left edge
    canvas.lineTo(0, radius);

    // Top-left corner
    for (let i = 0; i <= segments; i++) {
        const angle = Math.PI + (Math.PI * 0.5 * i / segments);
        const x = radius + radius * Math.cos(angle);
        const y = radius + radius * Math.sin(angle);
        canvas.lineTo(x, y);
    }

    canvas.close();
    canvas.fillAndStroke();
}

function getConstraints(w, h, params) {
    return [
        { x: 0.5, y: 0, perimeter: 0, name: 'N' },     // Top center
        { x: 1, y: 0.5, perimeter: 0, name: 'E' },     // Right center
        { x: 0.5, y: 1, perimeter: 0, name: 'S' },     // Bottom center
        { x: 0, y: 0.5, perimeter: 0, name: 'W' },     // Left center
        { x: 0.85, y: 0.15, perimeter: 0, name: 'NE' }, // Top-right
        { x: 0.85, y: 0.85, perimeter: 0, name: 'SE' }, // Bottom-right
        { x: 0.15, y: 0.85, perimeter: 0, name: 'SW' }, // Bottom-left
        { x: 0.15, y: 0.15, perimeter: 0, name: 'NW' }  // Top-left
    ];
}

// Export for Node.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { paintShape, getConstraints };
}
