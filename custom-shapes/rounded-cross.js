/**
 * Rounded Cross - Custom parameterized shape for draw.io
 *
 * A cross shape with adjustable arm thickness.
 * Parameter 'thickness' controls how thick the cross arms are (0-1 range).
 */

function mxShapeCustomRoundedCross(bounds, fill, stroke, strokewidth)
{
    mxShape.call(this);
    this.bounds = bounds;
    this.fill = fill;
    this.stroke = stroke;
    this.strokewidth = (strokewidth != null) ? strokewidth : 1;
    this.thickness = 0.3; // Default thickness
};

/**
 * Extends mxShape
 */
mxUtils.extend(mxShapeCustomRoundedCross, mxActor);

mxShapeCustomRoundedCross.prototype.cst = {
    ROUNDED_CROSS: 'mxgraph.custom.rounded_cross'
};

/**
 * Custom parameters that appear in draw.io properties panel
 */
mxShapeCustomRoundedCross.prototype.customProperties = [
    {
        name: 'thickness',
        dispName: 'Arm Thickness',
        type: 'float',
        min: 0.1,
        max: 0.5,
        defVal: 0.3
    }
];

/**
 * Paint the vertex shape
 */
mxShapeCustomRoundedCross.prototype.paintVertexShape = function(c, x, y, w, h)
{
    c.translate(x, y);

    // Get thickness parameter from style
    var thickness = Math.max(0.1, Math.min(0.5, parseFloat(
        mxUtils.getValue(this.style, 'thickness', this.thickness)
    )));

    // Calculate arm half-width
    var armHalfWidth = Math.min(w, h) * thickness / 2;

    // Draw cross with rounded corners
    c.begin();
    // Vertical arm - top to center
    c.moveTo(w / 2 - armHalfWidth, 0);
    c.lineTo(w / 2 + armHalfWidth, 0);
    c.lineTo(w / 2 + armHalfWidth, h / 2 - armHalfWidth);
    // Horizontal arm - right
    c.lineTo(w, h / 2 - armHalfWidth);
    c.lineTo(w, h / 2 + armHalfWidth);
    c.lineTo(w / 2 + armHalfWidth, h / 2 + armHalfWidth);
    // Vertical arm - center to bottom
    c.lineTo(w / 2 + armHalfWidth, h);
    c.lineTo(w / 2 - armHalfWidth, h);
    c.lineTo(w / 2 - armHalfWidth, h / 2 + armHalfWidth);
    // Horizontal arm - left
    c.lineTo(0, h / 2 + armHalfWidth);
    c.lineTo(0, h / 2 - armHalfWidth);
    c.lineTo(w / 2 - armHalfWidth, h / 2 - armHalfWidth);
    c.close();
    c.fillAndStroke();
};

/**
 * Register the shape
 */
mxCellRenderer.registerShape(
    mxShapeCustomRoundedCross.prototype.cst.ROUNDED_CROSS,
    mxShapeCustomRoundedCross
);

/**
 * No connection constraints by default
 */
mxShapeCustomRoundedCross.prototype.constraints = null;

/**
 * Interactive handle for adjusting thickness by dragging
 */
Graph.handleFactory[mxShapeCustomRoundedCross.prototype.cst.ROUNDED_CROSS] = function(state)
{
    var handles = [Graph.createHandle(state, ['thickness'], function(bounds)
    {
        // Position handle at the edge of the cross arm
        var thickness = Math.max(0.1, Math.min(0.5, parseFloat(
            mxUtils.getValue(this.state.style, 'thickness', 0.3)
        )));
        var armHalfWidth = Math.min(bounds.width, bounds.height) * thickness / 2;

        return new mxPoint(
            bounds.x + bounds.width / 2 + armHalfWidth,
            bounds.y + bounds.height / 2 - armHalfWidth
        );
    }, function(bounds, pt)
    {
        // Update thickness based on handle drag
        var centerX = bounds.x + bounds.width / 2;
        var armHalfWidth = Math.abs(pt.x - centerX);
        var thickness = (armHalfWidth * 2) / Math.min(bounds.width, bounds.height);

        this.state.style['thickness'] = Math.round(1000 * Math.max(0.1, Math.min(0.5, thickness))) / 1000;
    })];

    return handles;
};
