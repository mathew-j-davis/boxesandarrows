/**
 * Character width detection for text rendering
 * Handles emojis, CJK characters, and other wide Unicode characters
 */

/**
 * Get display width of a character in monospace terminal
 * @param {string} char - Character to measure
 * @returns {number} - Display width (0, 1, or 2 columns)
 */
function getCharWidth(char) {
    if (!char || char.length === 0) return 0;

    const codePoint = char.codePointAt(0);

    // Combining diacritical marks (zero width)
    if (codePoint >= 0x0300 && codePoint <= 0x036F) return 0;
    if (codePoint >= 0x1AB0 && codePoint <= 0x1AFF) return 0;
    if (codePoint >= 0x1DC0 && codePoint <= 0x1DFF) return 0;
    if (codePoint >= 0x20D0 && codePoint <= 0x20FF) return 0;
    if (codePoint >= 0xFE20 && codePoint <= 0xFE2F) return 0;

    // Emoji ranges (2 columns in most terminals)
    if (codePoint >= 0x1F300 && codePoint <= 0x1F9FF) return 2; // Emojis & Pictographs
    if (codePoint >= 0x1F600 && codePoint <= 0x1F64F) return 2; // Emoticons
    if (codePoint >= 0x1F680 && codePoint <= 0x1F6FF) return 2; // Transport & Map
    if (codePoint >= 0x2600 && codePoint <= 0x26FF) return 2;   // Misc symbols
    if (codePoint >= 0x2700 && codePoint <= 0x27BF) return 2;   // Dingbats
    if (codePoint >= 0x1F900 && codePoint <= 0x1F9FF) return 2; // Supplemental Symbols

    // CJK (Chinese, Japanese, Korean) - 2 columns
    if (codePoint >= 0x4E00 && codePoint <= 0x9FFF) return 2;   // CJK Unified Ideographs
    if (codePoint >= 0x3400 && codePoint <= 0x4DBF) return 2;   // CJK Extension A
    if (codePoint >= 0x20000 && codePoint <= 0x2A6DF) return 2; // CJK Extension B
    if (codePoint >= 0x2A700 && codePoint <= 0x2B73F) return 2; // CJK Extension C
    if (codePoint >= 0x2B740 && codePoint <= 0x2B81F) return 2; // CJK Extension D
    if (codePoint >= 0x2B820 && codePoint <= 0x2CEAF) return 2; // CJK Extension E
    if (codePoint >= 0x2CEB0 && codePoint <= 0x2EBEF) return 2; // CJK Extension F

    // Hangul (Korean) - 2 columns
    if (codePoint >= 0xAC00 && codePoint <= 0xD7AF) return 2;   // Hangul Syllables
    if (codePoint >= 0x1100 && codePoint <= 0x11FF) return 2;   // Hangul Jamo

    // Hiragana & Katakana (Japanese) - 2 columns
    if (codePoint >= 0x3040 && codePoint <= 0x309F) return 2;   // Hiragana
    if (codePoint >= 0x30A0 && codePoint <= 0x30FF) return 2;   // Katakana

    // Full-width forms - 2 columns
    if (codePoint >= 0xFF01 && codePoint <= 0xFF60) return 2;   // Fullwidth ASCII variants
    if (codePoint >= 0xFFE0 && codePoint <= 0xFFE6) return 2;   // Fullwidth symbol variants

    // Default to 1 for ASCII and most characters
    return 1;
}

/**
 * Check if character is wide (2+ columns)
 * @param {string} char - Character to check
 * @returns {boolean}
 */
function isWideChar(char) {
    return getCharWidth(char) >= 2;
}

module.exports = {
    getCharWidth,
    isWideChar
};
