/**
 * MockCanvas - Captures canvas drawing commands for conversion to draw.io shape XML
 *
 * Implements a subset of HTML5 Canvas API to capture geometry:
 * - Path commands: moveTo, lineTo, rect, arc, arcTo, quadraticCurveTo, bezierCurveTo
 * - Path control: begin, close
 * - Rendering: fillAndStroke, fill, stroke
 */

class MockCanvas {
    constructor() {
        this.commands = [];
        this.currentPath = null;
    }

    /**
     * Begin a new path
     */
    begin() {
        this.currentPath = {
            commands: [],
            closed: false,
            filled: false,
            stroked: false
        };
        return this;
    }

    /**
     * Move to a point (absolute coordinates)
     */
    moveTo(x, y) {
        if (!this.currentPath) this.begin();
        this.currentPath.commands.push({ type: 'move', x, y });
        return this;
    }

    /**
     * Line to a point (absolute coordinates)
     */
    lineTo(x, y) {
        if (!this.currentPath) this.begin();
        this.currentPath.commands.push({ type: 'line', x, y });
        return this;
    }

    /**
     * Draw a rectangle
     */
    rect(x, y, width, height) {
        if (!this.currentPath) this.begin();
        this.currentPath.commands.push(
            { type: 'move', x, y },
            { type: 'line', x: x + width, y },
            { type: 'line', x: x + width, y: y + height },
            { type: 'line', x, y: y + height },
            { type: 'close' }
        );
        return this;
    }

    /**
     * Draw an arc (simplified - converts to lines)
     */
    arc(x, y, radius, startAngle, endAngle, counterclockwise) {
        if (!this.currentPath) this.begin();

        // Approximate arc with line segments
        const segments = 16;
        const angleStep = (endAngle - startAngle) / segments;

        for (let i = 0; i <= segments; i++) {
            const angle = startAngle + angleStep * i;
            const px = x + radius * Math.cos(angle);
            const py = y + radius * Math.sin(angle);

            if (i === 0) {
                this.currentPath.commands.push({ type: 'move', x: px, y: py });
            } else {
                this.currentPath.commands.push({ type: 'line', x: px, y: py });
            }
        }

        return this;
    }

    /**
     * Draw an arc to a point
     */
    arcTo(x1, y1, x2, y2, radius) {
        // Simplified - just draw lines for now
        if (!this.currentPath) this.begin();
        this.currentPath.commands.push({ type: 'line', x: x1, y: y1 });
        this.currentPath.commands.push({ type: 'line', x: x2, y: y2 });
        return this;
    }

    /**
     * Draw a quadratic curve
     */
    quadraticCurveTo(cpx, cpy, x, y) {
        if (!this.currentPath) this.begin();
        this.currentPath.commands.push({
            type: 'quad',
            cpx, cpy,
            x, y
        });
        return this;
    }

    /**
     * Draw a cubic bezier curve
     */
    bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y) {
        if (!this.currentPath) this.begin();
        this.currentPath.commands.push({
            type: 'curve',
            cp1x, cp1y,
            cp2x, cp2y,
            x, y
        });
        return this;
    }

    /**
     * Close the current path
     */
    close() {
        if (this.currentPath) {
            this.currentPath.commands.push({ type: 'close' });
            this.currentPath.closed = true;
        }
        return this;
    }

    /**
     * Fill and stroke the current path
     */
    fillAndStroke() {
        if (this.currentPath) {
            this.currentPath.filled = true;
            this.currentPath.stroked = true;
            this.commands.push(this.currentPath);
            this.currentPath = null;
        }
        return this;
    }

    /**
     * Fill the current path
     */
    fill() {
        if (this.currentPath) {
            this.currentPath.filled = true;
            this.commands.push(this.currentPath);
            this.currentPath = null;
        }
        return this;
    }

    /**
     * Stroke the current path
     */
    stroke() {
        if (this.currentPath) {
            this.currentPath.stroked = true;
            this.commands.push(this.currentPath);
            this.currentPath = null;
        }
        return this;
    }

    /**
     * Get all captured commands
     */
    getCommands() {
        return this.commands;
    }

    /**
     * Clear all captured commands
     */
    clear() {
        this.commands = [];
        this.currentPath = null;
        return this;
    }
}

module.exports = MockCanvas;
