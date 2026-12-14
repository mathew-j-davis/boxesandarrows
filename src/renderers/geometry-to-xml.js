/**
 * GeometryToXml - Convert MockCanvas commands to draw.io shape XML
 *
 * Converts captured canvas commands to the draw.io shape format:
 * <shape>
 *   <connections>...</connections>
 *   <background><path>...</path></background>
 *   <foreground>...</foreground>
 * </shape>
 */

class GeometryToXml {
    /**
     * Convert MockCanvas commands to draw.io shape XML
     * @param {string} name - Shape name
     * @param {number} width - Shape width
     * @param {number} height - Shape height
     * @param {Array} commands - Captured commands from MockCanvas
     * @param {Array} constraints - Connection points [{x, y, perimeter, name}]
     * @returns {string} - Shape XML
     */
    static convert(name, width, height, commands, constraints = []) {
        let xml = `<shape name="${name}" w="${width}" h="${height}" aspect="fixed" strokewidth="inherit">`;

        // Add connection points
        if (constraints.length > 0) {
            xml += '<connections>';
            for (const constraint of constraints) {
                xml += `<constraint x="${constraint.x}" y="${constraint.y}" perimeter="${constraint.perimeter || 0}"`;
                if (constraint.name) {
                    xml += ` name="${constraint.name}"`;
                }
                xml += '/>';
            }
            xml += '</connections>';
        }

        // Convert commands to path elements
        // Put all paths in FOREGROUND with individual fillstrokes
        xml += '<background></background>';
        xml += '<foreground>';

        for (const pathData of commands) {
            xml += '<path>';

            for (const cmd of pathData.commands) {
                switch (cmd.type) {
                    case 'move':
                        xml += `<move x="${cmd.x}" y="${cmd.y}"/>`;
                        break;

                    case 'line':
                        xml += `<line x="${cmd.x}" y="${cmd.y}"/>`;
                        break;

                    case 'quad':
                        xml += `<quad x="${cmd.x}" y="${cmd.y}" x1="${cmd.cpx}" y1="${cmd.cpy}"/>`;
                        break;

                    case 'curve':
                        xml += `<curve x="${cmd.x}" y="${cmd.y}" x1="${cmd.cp1x}" y1="${cmd.cp1y}" x2="${cmd.cp2x}" y2="${cmd.cp2y}"/>`;
                        break;

                    case 'close':
                        xml += '<close/>';
                        break;
                }
            }

            xml += '</path>';
            // Each path gets its own fillstroke
            xml += '<fillstroke/>';
        }

        xml += '</foreground>';

        xml += '</shape>';

        return xml;
    }

    /**
     * Format XML with indentation (for debugging)
     * @param {string} xml - Unformatted XML
     * @returns {string} - Formatted XML
     */
    static formatXml(xml) {
        // Simple formatter - add newlines after tags
        return xml
            .replace(/></g, '>\n<')
            .replace(/(<[^/][^>]*>)(\s*)(<[^/])/g, '$1\n  $3')
            .replace(/(<\/[^>]+>)(\s*)(<[^/])/g, '$1\n$3');
    }
}

module.exports = GeometryToXml;
