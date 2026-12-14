/**
 * Arrow Block - Custom parameterized shape for draw.io
 *
 * A block arrow pointing right with adjustable head size and notch depth.
 * - headSize: Controls arrow head width (0.1-0.5)
 * - notchDepth: Controls the depth of the notch at the tail (0-0.4)
 */

function mxShapeCustomArrowBlock(bounds, fill, stroke, strokewidth)
{
    mxShape.call(this);
    this.bounds = bounds;
    this.fill = fill;
    this.stroke = stroke;
    this.strokewidth = (strokewidth != null) ? strokewidth : 1;
    this.headSize = 0.3;    // Default head size
    this.notchDepth = 0.2;  // Default notch depth
};

/**
 * Extends mxShape
 */
mxUtils.extend(mxShapeCustomArrowBlock, mxActor);

mxShapeCustomArrowBlock.prototype.cst = {
    ARROW_BLOCK: 'mxgraph.custom.arrow_block'
};

/**
 * Custom parameters
 */
mxShapeCustomArrowBlock.prototype.customProperties = [
    {
        name: 'headSize',
        dispName: 'Arrow Head Size',
        type: 'float',
        min: 0.1,
        max: 0.5,
        defVal: 0.3
    },
    {
        name: 'notchDepth',
        dispName: 'Tail Notch Depth',
        type: 'float',
        min: 0,
        max: 0.4,
        defVal: 0.2
    },
    {
        name: 'direction',
        dispName: 'Direction',
        type: 'enum',
        defVal: 'right',
        enumList: [
            {val: 'right', dispName: 'Right'},
            {val: 'left', dispName: 'Left'},
            {val: 'up', dispName: 'Up'},
            {val: 'down', dispName: 'Down'}
        ]
    }
];

/**
 * Paint the vertex shape
 */
mxShapeCustomArrowBlock.prototype.paintVertexShape = function(c, x, y, w, h)
{
    c.translate(x, y);

    // Get parameters from style
    var headSize = Math.max(0.1, Math.min(0.5, parseFloat(
        mxUtils.getValue(this.style, 'headSize', this.headSize)
    )));
    var notchDepth = Math.max(0, Math.min(0.4, parseFloat(
        mxUtils.getValue(this.style, 'notchDepth', this.notchDepth)
    )));
    var direction = mxUtils.getValue(this.style, 'direction', 'right');

    // Calculate dimensions
    var headWidth = w * headSize;
    var shaftTop = h * 0.25;
    var shaftBottom = h * 0.75;
    var notch = w * notchDepth;

    c.begin();

    // Draw arrow based on direction
    if (direction === 'right') {
        // Right-pointing arrow
        c.moveTo(0, shaftTop);                    // Top of shaft start
        c.lineTo(w - headWidth, shaftTop);        // Top of shaft to head
        c.lineTo(w - headWidth, 0);               // Head top
        c.lineTo(w, h / 2);                       // Arrow point
        c.lineTo(w - headWidth, h);               // Head bottom
        c.lineTo(w - headWidth, shaftBottom);     // Bottom of shaft to head
        c.lineTo(0, shaftBottom);                 // Bottom of shaft
        if (notch > 0) {
            c.lineTo(notch, h / 2);               // Notch point
        }
        c.close();
    } else if (direction === 'left') {
        // Left-pointing arrow
        c.moveTo(w, shaftTop);
        c.lineTo(headWidth, shaftTop);
        c.lineTo(headWidth, 0);
        c.lineTo(0, h / 2);
        c.lineTo(headWidth, h);
        c.lineTo(headWidth, shaftBottom);
        c.lineTo(w, shaftBottom);
        if (notch > 0) {
            c.lineTo(w - notch, h / 2);
        }
        c.close();
    } else if (direction === 'up') {
        // Up-pointing arrow
        var shaftLeft = w * 0.25;
        var shaftRight = w * 0.75;
        var headHeight = h * headSize;
        var notchV = h * notchDepth;

        c.moveTo(shaftLeft, h);
        c.lineTo(shaftLeft, headHeight);
        c.lineTo(0, headHeight);
        c.lineTo(w / 2, 0);
        c.lineTo(w, headHeight);
        c.lineTo(shaftRight, headHeight);
        c.lineTo(shaftRight, h);
        if (notch > 0) {
            c.lineTo(w / 2, h - notchV);
        }
        c.close();
    } else {  // down
        // Down-pointing arrow
        var shaftLeft = w * 0.25;
        var shaftRight = w * 0.75;
        var headHeight = h * headSize;
        var notchV = h * notchDepth;

        c.moveTo(shaftLeft, 0);
        c.lineTo(shaftLeft, h - headHeight);
        c.lineTo(0, h - headHeight);
        c.lineTo(w / 2, h);
        c.lineTo(w, h - headHeight);
        c.lineTo(shaftRight, h - headHeight);
        c.lineTo(shaftRight, 0);
        if (notch > 0) {
            c.lineTo(w / 2, notchV);
        }
        c.close();
    }

    c.fillAndStroke();
};

/**
 * Register the shape
 */
mxCellRenderer.registerShape(
    mxShapeCustomArrowBlock.prototype.cst.ARROW_BLOCK,
    mxShapeCustomArrowBlock
);

/**
 * Connection constraints
 */
mxShapeCustomArrowBlock.prototype.constraints = [
    new mxConnectionConstraint(new mxPoint(0, 0.5), false),    // Left
    new mxConnectionConstraint(new mxPoint(0.5, 0), false),    // Top
    new mxConnectionConstraint(new mxPoint(1, 0.5), false),    // Right (arrow point)
    new mxConnectionConstraint(new mxPoint(0.5, 1), false)     // Bottom
];

/**
 * Interactive handles
 */
Graph.handleFactory[mxShapeCustomArrowBlock.prototype.cst.ARROW_BLOCK] = function(state)
{
    var handles = [
        // Handle for headSize
        Graph.createHandle(state, ['headSize'], function(bounds)
        {
            var headSize = Math.max(0.1, Math.min(0.5, parseFloat(
                mxUtils.getValue(this.state.style, 'headSize', 0.3)
            )));
            var headWidth = bounds.width * headSize;

            return new mxPoint(
                bounds.x + bounds.width - headWidth,
                bounds.y
            );
        }, function(bounds, pt)
        {
            var headWidth = bounds.x + bounds.width - pt.x;
            var headSize = headWidth / bounds.width;

            this.state.style['headSize'] = Math.round(1000 * Math.max(0.1, Math.min(0.5, headSize))) / 1000;
        }),

        // Handle for notchDepth
        Graph.createHandle(state, ['notchDepth'], function(bounds)
        {
            var notchDepth = Math.max(0, Math.min(0.4, parseFloat(
                mxUtils.getValue(this.state.style, 'notchDepth', 0.2)
            )));
            var notch = bounds.width * notchDepth;

            return new mxPoint(
                bounds.x + notch,
                bounds.y + bounds.height / 2
            );
        }, function(bounds, pt)
        {
            var notch = pt.x - bounds.x;
            var notchDepth = notch / bounds.width;

            this.state.style['notchDepth'] = Math.round(1000 * Math.max(0, Math.min(0.4, notchDepth))) / 1000;
        })
    ];

    return handles;
};
