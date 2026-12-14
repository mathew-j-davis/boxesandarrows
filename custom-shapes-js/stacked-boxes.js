/**
 * Stacked Boxes Shape
 *
 * Parameters:
 *   count - Number of boxes to stack (default: 3)
 *   spacing - Spacing between boxes as fraction of height (default: 0.1)
 *
 * Connection points:
 *   - Top of first box (N)
 *   - Bottom of last box (S)
 *   - Left side of stack (W)
 *   - Right side of stack (E)
 */

function paintShape(canvas, w, h, params) {
    const count = params.count || 3;
    const spacing = params.spacing || 0.1;

    // Calculate box dimensions
    const totalSpacing = (count - 1) * spacing * h;
    const boxHeight = (h - totalSpacing) / count;
    const boxWidth = w;

    // Draw stacked boxes
    for (let i = 0; i < count; i++) {
        const y = i * (boxHeight + spacing * h);

        canvas.begin();
        canvas.rect(0, y, boxWidth, boxHeight);
        canvas.fillAndStroke();
    }
}

function getConstraints(w, h, params) {
    const count = params.count || 3;
    const spacing = params.spacing || 0.1;

    const totalSpacing = (count - 1) * spacing * h;
    const boxHeight = (h - totalSpacing) / count;

    return [
        { x: 0.5, y: 0, perimeter: 0, name: 'N' },                    // Top center
        { x: 1, y: 0.5, perimeter: 0, name: 'E' },                    // Right center
        { x: 0.5, y: 1, perimeter: 0, name: 'S' },                    // Bottom center
        { x: 0, y: 0.5, perimeter: 0, name: 'W' },                    // Left center
        { x: 0.5, y: boxHeight / (2 * h), perimeter: 0, name: 'T1' }, // Top box center
        { x: 0.5, y: 1 - boxHeight / (2 * h), perimeter: 0, name: 'B1' } // Bottom box center
    ];
}

// Export for Node.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { paintShape, getConstraints };
}
