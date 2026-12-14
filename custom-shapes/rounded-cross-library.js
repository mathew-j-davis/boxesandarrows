/**
 * Rounded Cross - Custom parameterized shape library for draw.io
 *
 * This is a LIBRARY format (not plugin), structured like built-in shapes
 * Try loading via: File → Open Library from → Device → Select this file
 */

/**
 * Extends mxShape.
 */
function mxShapeCustomRoundedCross(bounds, fill, stroke, strokewidth)
{
    mxShape.call(this);
    this.bounds = bounds;
    this.fill = fill;
    this.stroke = stroke;
    this.strokewidth = (strokewidth != null) ? strokewidth : 1;
    this.thickness = 0.3;
};

/**
 * Extends mxShape.
 */
mxUtils.extend(mxShapeCustomRoundedCross, mxShape);

mxShapeCustomRoundedCross.prototype.cst = {
    ROUNDED_CROSS: 'mxgraph.custom.rounded_cross'
};

/**
 * Custom parameters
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
 * Function: paintVertexShape
 */
mxShapeCustomRoundedCross.prototype.paintVertexShape = function(c, x, y, w, h)
{
    c.translate(x, y);

    var thickness = Math.max(0.1, Math.min(0.5, parseFloat(
        mxUtils.getValue(this.style, 'thickness', this.thickness)
    )));

    var armHalfWidth = Math.min(w, h) * thickness / 2;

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
 * No connection constraints
 */
mxShapeCustomRoundedCross.prototype.constraints = null;
