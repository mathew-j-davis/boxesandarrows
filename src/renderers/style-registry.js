/**
 * Style Registry - Extensible character rendering system
 *
 * Architecture:
 * - CharacterSet: Maps direction flags to characters
 * - StyleLayer: Represents a rendering layer with priority
 * - StyleRegistry: Manages layers and selects final characters
 *
 * This allows adding new character sets (ASCII, ditaa, etc.) without
 * modifying core GridCell logic.
 */

const { BoxFlags, getBoxCharacter } = require('./text-box-drawing');

/**
 * Base class for character sets
 * Subclasses implement how to map direction flags to characters
 */
class CharacterSet {
    /**
     * Get character for given light and heavy flags
     * @param {number} lightFlags - Light direction flags
     * @param {number} heavyFlags - Heavy direction flags
     * @returns {string} - Character to render
     */
    getCharacter(lightFlags, heavyFlags) {
        throw new Error('CharacterSet.getCharacter must be implemented by subclass');
    }

    /**
     * Get name of this character set
     * @returns {string}
     */
    getName() {
        return 'base';
    }
}

/**
 * Unicode Box Drawing character set
 * Uses the standard box-drawing Unicode block
 */
class BoxDrawingCharacterSet extends CharacterSet {
    getCharacter(lightFlags, heavyFlags) {
        if (lightFlags === BoxFlags.SPACE && heavyFlags === BoxFlags.SPACE) {
            return ' ';
        }
        return getBoxCharacter(lightFlags, heavyFlags);
    }

    getName() {
        return 'box-drawing';
    }
}

/**
 * Represents a rendering layer with associated pattern and weight
 */
class StyleLayer {
    /**
     * @param {string} name - Layer name (e.g., 'solid-light')
     * @param {string} pattern - 'solid' or 'dashed'
     * @param {string} weight - 'light' or 'heavy'
     * @param {number} priority - Higher priority layers render on top (default: 0)
     */
    constructor(name, pattern, weight, priority = 0) {
        this.name = name;
        this.pattern = pattern;
        this.weight = weight;
        this.priority = priority;
    }

    /**
     * Check if this is a solid pattern
     * @returns {boolean}
     */
    isSolid() {
        return this.pattern === 'solid';
    }

    /**
     * Check if this is a dashed pattern
     * @returns {boolean}
     */
    isDashed() {
        return this.pattern === 'dashed';
    }

    /**
     * Check if this is light weight
     * @returns {boolean}
     */
    isLight() {
        return this.weight === 'light';
    }

    /**
     * Check if this is heavy weight
     * @returns {boolean}
     */
    isHeavy() {
        return this.weight === 'heavy';
    }
}

/**
 * Registry that manages style layers and character selection
 */
class StyleRegistry {
    constructor() {
        /** @type {Map<string, StyleLayer>} */
        this.layers = new Map();

        /** @type {CharacterSet} */
        this.characterSet = new BoxDrawingCharacterSet();

        // Register default layers
        this._registerDefaultLayers();
    }

    /**
     * Register default style layers
     * @private
     */
    _registerDefaultLayers() {
        // Solid has higher priority than dashed/dotted
        this.registerLayer(new StyleLayer('solid-light', 'solid', 'light', 100));
        this.registerLayer(new StyleLayer('solid-heavy', 'solid', 'heavy', 100));
        this.registerLayer(new StyleLayer('dashed-light', 'dashed', 'light', 50));
        this.registerLayer(new StyleLayer('dashed-heavy', 'dashed', 'heavy', 50));
        this.registerLayer(new StyleLayer('dotted-light', 'dotted', 'light', 50));
        this.registerLayer(new StyleLayer('dotted-heavy', 'dotted', 'heavy', 50));
    }

    /**
     * Register a style layer
     * @param {StyleLayer} layer
     */
    registerLayer(layer) {
        this.layers.set(layer.name, layer);
    }

    /**
     * Get layer by name
     * @param {string} name
     * @returns {StyleLayer|undefined}
     */
    getLayer(name) {
        return this.layers.get(name);
    }

    /**
     * Set the character set to use
     * @param {CharacterSet} characterSet
     */
    setCharacterSet(characterSet) {
        this.characterSet = characterSet;
    }

    /**
     * Select final character based on active layer flags
     *
     * Rules:
     * 1. Merge solid and dashed flags (solid takes priority conceptually)
     * 2. Check for pure dashed segments (use special characters)
     * 3. Otherwise use standard character lookup
     *
     * @param {Map<string, number>} layerFlags - Map of layer name to flags
     * @param {number} row - Row position (for pattern calculation)
     * @param {number} col - Column position (for pattern calculation)
     * @returns {string}
     */
    selectCharacter(layerFlags, row, col) {
        // Separate flags by weight and pattern
        let solidLightFlags = BoxFlags.SPACE;
        let solidHeavyFlags = BoxFlags.SPACE;
        let dashedLightFlags = BoxFlags.SPACE;
        let dashedHeavyFlags = BoxFlags.SPACE;
        let dottedLightFlags = BoxFlags.SPACE;
        let dottedHeavyFlags = BoxFlags.SPACE;

        for (const [layerName, flags] of layerFlags.entries()) {
            const layer = this.getLayer(layerName);
            if (!layer) continue;

            if (layer.pattern === 'solid' && layer.isLight()) {
                solidLightFlags |= flags;
            } else if (layer.pattern === 'solid' && layer.isHeavy()) {
                solidHeavyFlags |= flags;
            } else if (layer.pattern === 'dashed' && layer.isLight()) {
                dashedLightFlags |= flags;
            } else if (layer.pattern === 'dashed' && layer.isHeavy()) {
                dashedHeavyFlags |= flags;
            } else if (layer.pattern === 'dotted' && layer.isLight()) {
                dottedLightFlags |= flags;
            } else if (layer.pattern === 'dotted' && layer.isHeavy()) {
                dottedHeavyFlags |= flags;
            }
        }

        // Merge solid, dashed, and dotted for final rendering
        const finalLight = solidLightFlags | dashedLightFlags | dottedLightFlags;
        const finalHeavy = solidHeavyFlags | dashedHeavyFlags | dottedHeavyFlags;

        // If nothing, return space
        if (finalLight === BoxFlags.SPACE && finalHeavy === BoxFlags.SPACE) {
            return ' ';
        }

        // Check for straight dashed segments
        // Use dashed box-drawing characters: ╌ ╍ ╎ ╏
        // These characters are already visually dashed, so no position-based gaps needed

        // Horizontal light dashed - has any horizontal dashed flags, no vertical in final
        const hasHorizontalDashedLight = (dashedLightFlags & BoxFlags.HORIZONTAL) !== 0;
        const finalIsHorizontalOnly = (finalLight & BoxFlags.VERTICAL) === 0 && (finalHeavy & BoxFlags.VERTICAL) === 0;

        if (hasHorizontalDashedLight && finalIsHorizontalOnly && finalLight !== 0) {
            return '╌'; // U+254C BOX DRAWINGS LIGHT DOUBLE DASH HORIZONTAL
        }

        // Horizontal heavy dashed - has any horizontal dashed flags, no vertical in final
        const hasHorizontalDashedHeavy = (dashedHeavyFlags & BoxFlags.HORIZONTAL) !== 0;
        const finalHasNoVertical = (finalLight & BoxFlags.VERTICAL) === 0 && (finalHeavy & BoxFlags.VERTICAL) === 0;

        if (hasHorizontalDashedHeavy && finalHasNoVertical && finalHeavy !== 0) {
            return '╍'; // U+254D BOX DRAWINGS HEAVY DOUBLE DASH HORIZONTAL
        }

        // Vertical light dashed - has any vertical dashed flags, no horizontal in final
        const hasVerticalDashedLight = (dashedLightFlags & BoxFlags.VERTICAL) !== 0;
        const finalIsVerticalOnly = (finalLight & BoxFlags.HORIZONTAL) === 0 && (finalHeavy & BoxFlags.HORIZONTAL) === 0;

        if (hasVerticalDashedLight && finalIsVerticalOnly && finalLight !== 0) {
            return '╎'; // U+254E BOX DRAWINGS LIGHT DOUBLE DASH VERTICAL
        }

        // Vertical heavy dashed - has any vertical dashed flags, no horizontal in final
        const hasVerticalDashedHeavy = (dashedHeavyFlags & BoxFlags.VERTICAL) !== 0;
        const finalHasNoHorizontal = (finalLight & BoxFlags.HORIZONTAL) === 0 && (finalHeavy & BoxFlags.HORIZONTAL) === 0;

        if (hasVerticalDashedHeavy && finalHasNoHorizontal && finalHeavy !== 0) {
            return '╏'; // U+254F BOX DRAWINGS HEAVY DOUBLE DASH VERTICAL
        }

        // Check for dotted segments
        // Heavy dotted: continuous · (horizontal) : (vertical)
        // Light dotted: spaced dots with gaps between them

        // Horizontal heavy dotted - continuous dots
        const hasHorizontalDottedHeavy = (dottedHeavyFlags & BoxFlags.HORIZONTAL) !== 0;
        const finalIsHorizontalOnlyHeavy = (finalLight & BoxFlags.VERTICAL) === 0 && (finalHeavy & BoxFlags.VERTICAL) === 0;

        if (hasHorizontalDottedHeavy && finalIsHorizontalOnlyHeavy && finalHeavy !== 0) {
            return '·'; // U+00B7 MIDDLE DOT - continuous
        }

        // Vertical heavy dotted - continuous colons
        const hasVerticalDottedHeavy = (dottedHeavyFlags & BoxFlags.VERTICAL) !== 0;
        const finalIsVerticalOnlyHeavy = (finalLight & BoxFlags.HORIZONTAL) === 0 && (finalHeavy & BoxFlags.HORIZONTAL) === 0;

        if (hasVerticalDottedHeavy && finalIsVerticalOnlyHeavy && finalHeavy !== 0) {
            return ':'; // U+003A COLON - continuous
        }

        // Horizontal light dotted - spaced dots with gaps
        const hasHorizontalDottedLight = (dottedLightFlags & BoxFlags.HORIZONTAL) !== 0;
        const finalIsHorizontalOnlyLight = (finalLight & BoxFlags.VERTICAL) === 0 && (finalHeavy & BoxFlags.VERTICAL) === 0;

        if (hasHorizontalDottedLight && finalIsHorizontalOnlyLight && finalLight !== 0) {
            const pattern = col % 2; // 1 on, 1 off
            if (pattern === 1) return ' '; // Gap
            return '·'; // U+00B7 MIDDLE DOT
        }

        // Vertical light dotted - continuous dots (no gaps)
        const hasVerticalDottedLight = (dottedLightFlags & BoxFlags.VERTICAL) !== 0;
        const finalIsVerticalOnlyLight = (finalLight & BoxFlags.HORIZONTAL) === 0 && (finalHeavy & BoxFlags.HORIZONTAL) === 0;

        if (hasVerticalDottedLight && finalIsVerticalOnlyLight && finalLight !== 0) {
            return '·'; // U+00B7 MIDDLE DOT - continuous
        }

        // Use character set to look up final character
        return this.characterSet.getCharacter(finalLight, finalHeavy);
    }

    /**
     * Normalize style name for backward compatibility
     * @param {string} style
     * @returns {string}
     */
    normalizeStyleName(style) {
        if (style === 'light') return 'solid-light';
        if (style === 'heavy') return 'solid-heavy';
        return style;
    }
}

// Global default registry
const defaultRegistry = new StyleRegistry();

module.exports = {
    CharacterSet,
    BoxDrawingCharacterSet,
    StyleLayer,
    StyleRegistry,
    defaultRegistry
};
