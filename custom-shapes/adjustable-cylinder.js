/**
 * Adjustable Cylinder - Custom parameterized shape for draw.io
 *
 * A 3D cylinder with adjustable top ellipse ratio and depth.
 * - topRatio: Controls the height of the top ellipse (0.1-1.0)
 * - depth: Controls the 3D depth/perspective (0.1-0.5)
 */

function mxShapeCustomAdjustableCylinder(bounds, fill, stroke, strokewidth)
{
    mxShape.call(this);
    this.bounds = bounds;
    this.fill = fill;
    this.stroke = stroke;
    this.strokewidth = (strokewidth != null) ? strokewidth : 1;
    this.topRatio = 0.2;  // Default top ellipse height ratio
    this.depth = 0.15;     // Default depth
};

/**
 * Extends mxShape
 */
mxUtils.extend(mxShapeCustomAdjustableCylinder, mxActor);

mxShapeCustomAdjustableCylinder.prototype.cst = {
    ADJUSTABLE_CYLINDER: 'mxgraph.custom.adjustable_cylinder'
};

/**
 * Custom parameters
 */
mxShapeCustomAdjustableCylinder.prototype.customProperties = [
    {
        name: 'topRatio',
        dispName: 'Top Ellipse Height',
        type: 'float',
        min: 0.1,
        max: 1.0,
        defVal: 0.2
    },
    {
        name: 'depth',
        dispName: '3D Depth',
        type: 'float',
        min: 0.05,
        max: 0.5,
        defVal: 0.15
    }
];

/**
 * Paint the vertex shape
 */
mxShapeCustomAdjustableCylinder.prototype.paintVertexShape = function(c, x, y, w, h)
{
    c.translate(x, y);

    // Get parameters from style
    var topRatio = Math.max(0.1, Math.min(1.0, parseFloat(
        mxUtils.getValue(this.style, 'topRatio', this.topRatio)
    )));
    var depth = Math.max(0.05, Math.min(0.5, parseFloat(
        mxUtils.getValue(this.style, 'depth', this.depth)
    )));

    // Calculate dimensions
    var topHeight = h * topRatio;
    var sideHeight = h * (1 - depth);

    c.begin();

    // Top ellipse (front)
    c.ellipse(0, 0, w, topHeight);
    c.fillAndStroke();

    // Left side
    c.begin();
    c.moveTo(0, topHeight / 2);
    c.lineTo(0, sideHeight);
    c.arcTo(w / 2, topHeight / 2, 0, 0, 0, w / 2, h);
    c.arcTo(w / 2, topHeight / 2, 0, 0, 1, w, sideHeight);
    c.lineTo(w, topHeight / 2);
    c.arcTo(w / 2, topHeight / 2, 0, 0, 0, w / 2, topHeight);
    c.arcTo(w / 2, topHeight / 2, 0, 0, 0, 0, topHeight / 2);
    c.close();
    c.fillAndStroke();

    // Bottom arc (visible part)
    c.begin();
    c.moveTo(0, sideHeight);
    c.arcTo(w / 2, topHeight / 2, 0, 0, 0, w, sideHeight);
    c.stroke();
};

/**
 * Register the shape
 */
mxCellRenderer.registerShape(
    mxShapeCustomAdjustableCylinder.prototype.cst.ADJUSTABLE_CYLINDER,
    mxShapeCustomAdjustableCylinder
);

/**
 * Connection constraints at key points
 */
mxShapeCustomAdjustableCylinder.prototype.constraints = [
    new mxConnectionConstraint(new mxPoint(0.5, 0), false),      // Top center
    new mxConnectionConstraint(new mxPoint(0, 0.5), false),      // Left middle
    new mxConnectionConstraint(new mxPoint(1, 0.5), false),      // Right middle
    new mxConnectionConstraint(new mxPoint(0.5, 1), false)       // Bottom center
];

/**
 * Interactive handles
 */
Graph.handleFactory[mxShapeCustomAdjustableCylinder.prototype.cst.ADJUSTABLE_CYLINDER] = function(state)
{
    var handles = [
        // Handle for topRatio (adjusts top ellipse height)
        Graph.createHandle(state, ['topRatio'], function(bounds)
        {
            var topRatio = Math.max(0.1, Math.min(1.0, parseFloat(
                mxUtils.getValue(this.state.style, 'topRatio', 0.2)
            )));
            var topHeight = bounds.height * topRatio;

            return new mxPoint(bounds.x + bounds.width, bounds.y + topHeight / 2);
        }, function(bounds, pt)
        {
            var topHeight = pt.y - bounds.y;
            var topRatio = topHeight / bounds.height;

            this.state.style['topRatio'] = Math.round(1000 * Math.max(0.1, Math.min(1.0, topRatio))) / 1000;
        }),

        // Handle for depth (adjusts 3D depth)
        Graph.createHandle(state, ['depth'], function(bounds)
        {
            var depth = Math.max(0.05, Math.min(0.5, parseFloat(
                mxUtils.getValue(this.state.style, 'depth', 0.15)
            )));
            var depthPixels = bounds.height * depth;

            return new mxPoint(bounds.x, bounds.y + bounds.height - depthPixels);
        }, function(bounds, pt)
        {
            var depthPixels = bounds.y + bounds.height - pt.y;
            var depth = depthPixels / bounds.height;

            this.state.style['depth'] = Math.round(1000 * Math.max(0.05, Math.min(0.5, depth))) / 1000;
        })
    ];

    return handles;
};
