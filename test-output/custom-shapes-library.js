/**
 * Custom Shapes Library for draw.io
 *
 * To use: File → Open Library from → Device → Select this file
 */

// Rounded Cross Shape
function mxShapeCustomRoundedCross(bounds, fill, stroke, strokewidth)
{
    mxShape.call(this);
    this.bounds = bounds;
    this.fill = fill;
    this.stroke = stroke;
    this.strokewidth = (strokewidth != null) ? strokewidth : 1;
    this.thickness = 0.3;
};

mxUtils.extend(mxShapeCustomRoundedCross, mxActor);

mxShapeCustomRoundedCross.prototype.cst = {
    ROUNDED_CROSS: 'mxgraph.custom.rounded_cross'
};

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

mxShapeCustomRoundedCross.prototype.paintVertexShape = function(c, x, y, w, h)
{
    c.translate(x, y);

    var thickness = Math.max(0.1, Math.min(0.5, parseFloat(
        mxUtils.getValue(this.style, 'thickness', this.thickness)
    )));

    var armHalfWidth = Math.min(w, h) * thickness / 2;

    c.begin();
    c.moveTo(w / 2 - armHalfWidth, 0);
    c.lineTo(w / 2 + armHalfWidth, 0);
    c.lineTo(w / 2 + armHalfWidth, h / 2 - armHalfWidth);
    c.lineTo(w, h / 2 - armHalfWidth);
    c.lineTo(w, h / 2 + armHalfWidth);
    c.lineTo(w / 2 + armHalfWidth, h / 2 + armHalfWidth);
    c.lineTo(w / 2 + armHalfWidth, h);
    c.lineTo(w / 2 - armHalfWidth, h);
    c.lineTo(w / 2 - armHalfWidth, h / 2 + armHalfWidth);
    c.lineTo(0, h / 2 + armHalfWidth);
    c.lineTo(0, h / 2 - armHalfWidth);
    c.lineTo(w / 2 - armHalfWidth, h / 2 - armHalfWidth);
    c.close();
    c.fillAndStroke();
};

mxCellRenderer.registerShape(
    mxShapeCustomRoundedCross.prototype.cst.ROUNDED_CROSS,
    mxShapeCustomRoundedCross
);

mxShapeCustomRoundedCross.prototype.constraints = null;

Graph.handleFactory[mxShapeCustomRoundedCross.prototype.cst.ROUNDED_CROSS] = function(state)
{
    var handles = [Graph.createHandle(state, ['thickness'], function(bounds)
    {
        var thickness = Math.max(0.1, Math.min(0.5, parseFloat(
            mxUtils.getValue(this.state.style, 'thickness', 0.3)
        )));
        var armHalfWidth = Math.min(bounds.width, bounds.height) * thickness / 2;

        return new mxPoint(
            bounds.x + bounds.width / 2 + armHalfWidth,
            bounds.y + bounds.height / 2
        );
    }, function(bounds, pt)
    {
        var centerX = bounds.x + bounds.width / 2;
        var armHalfWidth = pt.x - centerX;
        var thickness = (armHalfWidth * 2) / Math.min(bounds.width, bounds.height);

        this.state.style['thickness'] = Math.round(1000 * Math.max(0.1, Math.min(0.5, thickness))) / 1000;
    })];

    return handles;
};
