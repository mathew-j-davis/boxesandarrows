const { Position, PositionType } = require('./position');

class Dimensions {
    constructor({ widthUnscaled, heightUnscaled, widthScaled, heightScaled }) {
        this.widthUnscaled = widthUnscaled;
        this.heightUnscaled = heightUnscaled;
        this.widthScaled = widthScaled;
        this.heightScaled = heightScaled;
    }
//calculateDimensionsAndScale
    static calculateDimensionsAndScale(nodes, w, h, w_of, h_of, w_from, h_from, w_to, h_to, w_offset, h_offset, scaleConfig, padding, x, y, anchorVector) {
        const defaultHeight = 1;
        const defaultWidth = 1;

        let defaultScale = {
            size: {
                w: 1,
                h: 1
            },
            position: {
                x: 1,
                y: 1
            }
        };

        if (!scaleConfig) {
            scaleConfig = defaultScale;
        }

        // Parse padding - can be a number (uniform) or object with {left, top, right, bottom}
        let paddingSides;
        if (typeof padding === 'object' && padding !== null) {
            // Per-side padding object
            paddingSides = {
                left: padding.left || 0,
                top: padding.top || 0,
                right: padding.right || 0,
                bottom: padding.bottom || 0
            };
        } else {
            // Uniform padding value
            const paddingValue = padding || 0;
            paddingSides = {
                left: paddingValue,
                top: paddingValue,
                right: paddingValue,
                bottom: paddingValue
            };
        }

        // Parse size scale and grid padding (grid padding is in grid units, needs to be scaled)
        const wSizeScale = parseFloat(scaleConfig.size.w);
        const hSizeScale = parseFloat(scaleConfig.size.h);
        const gridPaddingH = parseFloat(scaleConfig?.grid?.padding?.horizontal) || 0;
        const gridPaddingV = parseFloat(scaleConfig?.grid?.padding?.vertical) || 0;
        const gridPaddingH_scaled = gridPaddingH * wSizeScale;
        const gridPaddingV_scaled = gridPaddingV * hSizeScale;

        let dimensions = new Dimensions({
            widthUnscaled: undefined,
            heightUnscaled: undefined,
            widthScaled: undefined,
            heightScaled: undefined
        });

        if (w) {
            // Add node padding to base width (left + right)
            dimensions.widthUnscaled = w + paddingSides.left + paddingSides.right;

            // Grid padding zones exist at gridlines
            // Count gridlines that the BASE node (without padding) crosses
            let gapsH = 0;
            if (x !== undefined && x !== null && gridPaddingH > 0) {
                let leftEdge, rightEdge;
                if (anchorVector && anchorVector.x === 0) {
                    // Center anchor: x is the center of BASE node
                    leftEdge = x - w / 2;
                    rightEdge = x + w / 2;
                } else {
                    // NW or other anchor: x is left edge of BASE node
                    leftEdge = x;
                    rightEdge = x + w;
                }
                // Count interior gridlines crossed
                const firstGridline = Math.floor(leftEdge) + 1;
                const lastGridline = Math.ceil(rightEdge) - 1;
                gapsH = Math.max(0, lastGridline - firstGridline + 1);
            }

            // Calculate scaled dimension: base + grid padding zones + node padding
            const baseScaled = w * wSizeScale;
            const gridPaddingAdded = gapsH * gridPaddingH_scaled;
            const nodePaddingScaled = (paddingSides.left + paddingSides.right) * wSizeScale;
            dimensions.widthScaled = baseScaled + gridPaddingAdded + nodePaddingScaled;
        }
        else {
            // Try to calculate width from w_of attribute
            if (w_of && nodes.has(w_of)) {
                const referenceNode = nodes.get(w_of);
                // Reference node's dimensions should already be calculated due to topological sorting
                if (referenceNode.dimensions && referenceNode.dimensions.widthUnscaled !== undefined) {
                    dimensions.widthUnscaled = referenceNode.dimensions.widthUnscaled + (w_offset || 0);
                    dimensions.widthScaled = dimensions.widthUnscaled * wSizeScale;
                } else {
                    console.warn(`Node "${w_of}" referenced by w_of does not have dimensions yet`);
                    dimensions.widthUnscaled = defaultWidth;
                    dimensions.widthScaled = defaultWidth * wSizeScale;
                }
            }
            // If no width yet and both w_from and w_to are specified
            else if (w_from && w_to) {
                const fromPosition = Position.calculatePositionFromReference(nodes, w_from, undefined, undefined, 0, 0, scaleConfig);
                const toPosition = Position.calculatePositionFromReference(nodes, w_to, undefined, undefined, 0, 0, scaleConfig);

                // Only proceed if we got valid coordinate positions
                if (fromPosition.success && fromPosition.positionType === PositionType.COORDINATES &&
                    toPosition.success && toPosition.positionType === PositionType.COORDINATES) {
                    // Calculate absolute difference in X coordinates (using scaled values)
                    dimensions.widthScaled = Math.abs(toPosition.xScaled - fromPosition.xScaled);
                    // Convert back to unscaled value
                    dimensions.widthUnscaled = dimensions.widthScaled / wSizeScale;
                    // Add the offset (which is already in unscaled units)
                    dimensions.widthUnscaled += (w_offset || 0);
                }
            }

            if (!dimensions.widthUnscaled) {
                dimensions.widthUnscaled = defaultWidth;
                dimensions.widthScaled = defaultWidth * wSizeScale;
            }
        }

        if (h) {
            // Add node padding to base height (top + bottom)
            dimensions.heightUnscaled = h + paddingSides.top + paddingSides.bottom;

            // Grid padding zones exist at gridlines
            // Count gridlines that the BASE node (without padding) crosses
            let gapsV = 0;
            if (y !== undefined && y !== null && gridPaddingV > 0) {
                let topEdge, bottomEdge;
                if (anchorVector && anchorVector.y === 0) {
                    // Center anchor: y is the center of BASE node
                    topEdge = y - h / 2;
                    bottomEdge = y + h / 2;
                } else {
                    // NW or other anchor: y is top edge of BASE node
                    topEdge = y;
                    bottomEdge = y + h;
                }
                // Count interior gridlines crossed
                const firstGridline = Math.floor(topEdge) + 1;
                const lastGridline = Math.ceil(bottomEdge) - 1;
                gapsV = Math.max(0, lastGridline - firstGridline + 1);
            }

            // Calculate scaled dimension: base + grid padding zones + node padding
            const baseScaled = h * hSizeScale;
            const gridPaddingAdded = gapsV * gridPaddingV_scaled;
            const nodePaddingScaled = (paddingSides.top + paddingSides.bottom) * hSizeScale;
            dimensions.heightScaled = baseScaled + gridPaddingAdded + nodePaddingScaled;
        }
        else {
            // Try to calculate height from h_of attribute
            if (h_of && nodes.has(h_of)) {
                const referenceNode = nodes.get(h_of);
                // Reference node's dimensions should already be calculated due to topological sorting
                if (referenceNode.dimensions && referenceNode.dimensions.heightUnscaled !== undefined) {
                    dimensions.heightUnscaled = referenceNode.dimensions.heightUnscaled + (h_offset || 0);
                    dimensions.heightScaled = dimensions.heightUnscaled * hSizeScale;
                } else {
                    console.warn(`Node "${h_of}" referenced by h_of does not have dimensions yet`);
                    dimensions.heightUnscaled = defaultHeight;
                    dimensions.heightScaled = defaultHeight * hSizeScale;
                }
            }
            // If no height yet and both h_from and h_to are specified
            else if (h_from && h_to) {
                const fromPosition = Position.calculatePositionFromReference(nodes, h_from, undefined, undefined, 0, 0, scaleConfig);
                const toPosition = Position.calculatePositionFromReference(nodes, h_to, undefined, undefined, 0, 0, scaleConfig);

                // Only proceed if we got valid coordinate positions
                if (fromPosition.success && fromPosition.positionType === PositionType.COORDINATES &&
                    toPosition.success && toPosition.positionType === PositionType.COORDINATES) {
                    // Calculate absolute difference in Y coordinates (using scaled values)
                    dimensions.heightScaled = Math.abs(toPosition.yScaled - fromPosition.yScaled);
                    // Convert back to unscaled value
                    dimensions.heightUnscaled = dimensions.heightScaled / hSizeScale;
                    // Add the offset (which is already in unscaled units)
                    dimensions.heightUnscaled += (h_offset || 0);
                }
            }

            if (!dimensions.heightUnscaled) {
                dimensions.heightUnscaled = defaultHeight;
                dimensions.heightScaled = defaultHeight * hSizeScale;
            }
        }

        // Store padding sides for position adjustment in layout engines
        dimensions.paddingSides = paddingSides;

        return dimensions;
    }

    static calculateDimensionsAndScaleX(nodes, w, w_of, w_from, w_to, w_offset, scaleConfig) {
        const defaultWidth = 1;
        
        let dimensions = new Dimensions({
            widthUnscaled: undefined,
            heightUnscaled: undefined,
            widthScaled: undefined,
            heightScaled: undefined
        });

        if (w) {
            dimensions.widthUnscaled = w;
            dimensions.widthScaled = w * scaleConfig.size.w;
        }
        else {
            // Try to calculate width from w_of attribute
            if (w_of && nodes.has(w_of)) {
                const referenceNode = nodes.get(w_of);
                dimensions.widthUnscaled = referenceNode.widthUnscaled + (w_offset || 0);
                dimensions.widthScaled = dimensions.widthUnscaled * scaleConfig.size.w;
            }
            // If no width yet and both w_from and w_to are specified
            else if (w_from && w_to) {
                const fromPosition = Position.calculateXFromReference(nodes, w_from, undefined, 0, scaleConfig);
                const toPosition = Position.calculateXFromReference(nodes, w_to, undefined, 0, scaleConfig);
                
                // Only proceed if we got valid coordinate positions
                if (fromPosition.success && fromPosition.positionType === PositionType.COORDINATES &&
                    toPosition.success && toPosition.positionType === PositionType.COORDINATES) {
                    // Calculate absolute difference in X coordinates (using scaled values)
                    dimensions.widthScaled = Math.abs(toPosition.valueScaled - fromPosition.valueScaled);
                    // Convert back to unscaled value
                    dimensions.widthUnscaled = dimensions.widthScaled / scaleConfig.size.w;
                    // Add the offset (which is already in unscaled units)
                    dimensions.widthUnscaled += (w_offset || 0);
                }
            }

            if (!dimensions.widthUnscaled) {
                dimensions.widthUnscaled = defaultWidth;
                dimensions.widthScaled = dimensions.widthUnscaled * scaleConfig.size.w;
            }
        }

        return dimensions;
    }

    static calculateDimensionsAndScaleY(nodes, h, h_of, h_from, h_to, h_offset, scaleConfig) {
        const defaultHeight = 1;
        
        let dimensions = new Dimensions({
            widthUnscaled: undefined,
            heightUnscaled: undefined,
            widthScaled: undefined,
            heightScaled: undefined
        });

        if (h) {
            dimensions.heightUnscaled = h;
            dimensions.heightScaled = h * scaleConfig.size.h;
        }
        else {
            // Try to calculate height from h_of attribute
            if (h_of && nodes.has(h_of)) {
                const referenceNode = nodes.get(h_of);
                dimensions.heightUnscaled = referenceNode.heightUnscaled + (h_offset || 0);
                dimensions.heightScaled = dimensions.heightUnscaled * scaleConfig.size.h;
            }
            // If no height yet and both h_from and h_to are specified
            else if (h_from && h_to) {
                const fromPosition = Position.calculateYFromReference(nodes, h_from, undefined, 0, scaleConfig);
                const toPosition = Position.calculateYFromReference(nodes, h_to, undefined, 0, scaleConfig);
                
                // Only proceed if we got valid coordinate positions
                if (fromPosition.success && fromPosition.positionType === PositionType.COORDINATES &&
                    toPosition.success && toPosition.positionType === PositionType.COORDINATES) {
                    // Calculate absolute difference in Y coordinates (using scaled values)
                    dimensions.heightScaled = Math.abs(toPosition.valueScaled - fromPosition.valueScaled);
                    // Convert back to unscaled value
                    dimensions.heightUnscaled = dimensions.heightScaled / scaleConfig.size.h;
                    // Add the offset (which is already in unscaled units)
                    dimensions.heightUnscaled += (h_offset || 0);
                }
            }

            if (!dimensions.heightUnscaled) {
                dimensions.heightUnscaled = defaultHeight;
                dimensions.heightScaled = dimensions.heightUnscaled * scaleConfig.size.h;
            }
        }

        return dimensions;
    }
}

module.exports = Dimensions; 


