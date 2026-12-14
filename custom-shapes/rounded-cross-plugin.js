/**
 * Rounded Cross - Custom parameterized shape for draw.io
 *
 * To use: Save this as a .js file and load via:
 * Extras → Plugins → Add → Select this file
 *
 * Or for diagrams.net online:
 * Use the plugins URL parameter
 */

Draw.loadPlugin(function(ui) {

    // Define the shape constructor
    function mxShapeCustomRoundedCross(bounds, fill, stroke, strokewidth)
    {
        mxShape.call(this);
        this.bounds = bounds;
        this.fill = fill;
        this.stroke = stroke;
        this.strokewidth = (strokewidth != null) ? strokewidth : 1;
        this.thickness = 0.3; // Default thickness
    };

    // Extend mxShape
    mxUtils.extend(mxShapeCustomRoundedCross, mxShape);

    // Shape identifier
    mxShapeCustomRoundedCross.prototype.cst = {
        ROUNDED_CROSS: 'mxgraph.custom.rounded_cross'
    };

    /**
     * Custom properties that appear in draw.io properties panel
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
    if (typeof Graph !== 'undefined' && Graph.handleFactory) {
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
                    bounds.y + bounds.height / 2
                );
            }, function(bounds, pt)
            {
                // Calculate new thickness from handle position
                var centerX = bounds.x + bounds.width / 2;
                var armHalfWidth = pt.x - centerX;
                var thickness = (armHalfWidth * 2) / Math.min(bounds.width, bounds.height);

                this.state.style['thickness'] = Math.round(1000 * Math.max(0.1, Math.min(0.5, thickness))) / 1000;
            })];

            return handles;
        };
    }

    // Add to sidebar (optional - for quick access)
    var sb = ui.sidebar;
    var proto = new mxShapeCustomRoundedCross();
    var style = 'shape=' + mxShapeCustomRoundedCross.prototype.cst.ROUNDED_CROSS +
                ';thickness=0.3;fillColor=#dae8fc;strokeColor=#6c8ebf;';

    sb.addDataEntry('custom', 120, 120, 'Rounded Cross',
        ui.sidebar.createVertexTemplateFromData(style, 120, 120, 'Rounded Cross', '', false, false)
    );

    console.log('Custom Rounded Cross shape loaded!');
});
