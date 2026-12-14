#!/usr/bin/env node

/**
 * decode-shape.js
 *
 * Decodes a draw.io portable library file to extract shape XML definitions.
 *
 * Usage:
 *   node decode-shape.js <library-file> [output-directory]
 *   node decode-shape.js cross-library.xml shapes/
 *   node decode-shape.js cross-library.xml (outputs to stdout)
 *
 * If output-directory is specified, creates one .xml file per shape.
 * Otherwise, outputs all decoded shapes to stdout.
 */

const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

function decodeStencil(stencilEncoded) {
  // Step 1: URL decode
  const urlDecoded = decodeURIComponent(stencilEncoded);

  // Step 2: Base64 decode
  const buffer = Buffer.from(urlDecoded, 'base64');

  // Step 3: Inflate (decompress)
  const inflated = zlib.inflateRawSync(buffer);

  return inflated.toString('utf-8');
}

function decodeMxGraphModel(encodedXml) {
  // Step 1: Base64 decode
  const buffer = Buffer.from(encodedXml, 'base64');

  // Step 2: Inflate (decompress)
  const inflated = zlib.inflateRawSync(buffer);

  // Step 3: URL decode
  const urlDecoded = decodeURIComponent(inflated.toString('utf-8'));

  return urlDecoded;
}

function extractStencilFromModel(mxGraphModel) {
  // Extract stencil from style attribute
  const stencilMatch = mxGraphModel.match(/shape=stencil\(([^)]+)\)/);

  if (stencilMatch) {
    return decodeStencil(stencilMatch[1]);
  }

  return null;
}

function decodeLibrary(libraryContent) {
  // Parse library content
  const jsonMatch = libraryContent.match(/<mxlibrary>([\s\S]+)<\/mxlibrary>/);

  if (!jsonMatch) {
    throw new Error('Invalid library format: missing <mxlibrary> tags');
  }

  const entries = JSON.parse(jsonMatch[1]);

  const shapes = [];

  for (const entry of entries) {
    if (!entry.xml) {
      console.error('Warning: Entry missing xml field, skipping');
      continue;
    }

    try {
      // Decode the mxGraphModel
      const mxGraphModel = decodeMxGraphModel(entry.xml);

      // Extract stencil if present
      const stencilXml = extractStencilFromModel(mxGraphModel);

      if (stencilXml) {
        shapes.push({
          title: entry.title || 'untitled',
          width: entry.w,
          height: entry.h,
          aspect: entry.aspect,
          tags: entry.tags,
          stencilXml: stencilXml,
          mxGraphModel: mxGraphModel
        });
      } else {
        // No stencil, just a regular shape
        shapes.push({
          title: entry.title || 'untitled',
          width: entry.w,
          height: entry.h,
          aspect: entry.aspect,
          tags: entry.tags,
          stencilXml: null,
          mxGraphModel: mxGraphModel,
          note: 'Uses built-in shape (no stencil)'
        });
      }
    } catch (error) {
      console.error(`Warning: Failed to decode entry "${entry.title}": ${error.message}`);
    }
  }

  return shapes;
}

function formatShapeOutput(shape, index) {
  let output = '';
  output += `\n${'='.repeat(70)}\n`;
  output += `Shape ${index + 1}: ${shape.title}\n`;
  output += `Size: ${shape.width}x${shape.height}, Aspect: ${shape.aspect}\n`;
  if (shape.tags) {
    output += `Tags: ${shape.tags}\n`;
  }
  output += `${'='.repeat(70)}\n\n`;

  if (shape.stencilXml) {
    output += 'Stencil XML:\n';
    output += shape.stencilXml + '\n';
  } else {
    output += 'mxGraphModel (uses built-in shape):\n';
    output += shape.mxGraphModel + '\n';
    if (shape.note) {
      output += `\nNote: ${shape.note}\n`;
    }
  }

  return output;
}

// Main execution
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.error('Usage: node decode-shape.js <library-file> [output-directory]');
    console.error('');
    console.error('Examples:');
    console.error('  node decode-shape.js cross-library.xml');
    console.error('  node decode-shape.js cross-library.xml shapes/');
    console.error('  node decode-shape.js cross-library.xml > decoded-shapes.txt');
    process.exit(1);
  }

  const inputFile = args[0];
  const outputDir = args[1];

  if (!fs.existsSync(inputFile)) {
    console.error(`Error: Input file not found: ${inputFile}`);
    process.exit(1);
  }

  try {
    // Read library file
    const libraryContent = fs.readFileSync(inputFile, 'utf-8');

    // Decode library
    const shapes = decodeLibrary(libraryContent);

    if (shapes.length === 0) {
      console.error('Warning: No shapes found in library');
      process.exit(0);
    }

    if (outputDir) {
      // Create output directory if it doesn't exist
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      // Write each shape to a separate file
      shapes.forEach((shape, index) => {
        const filename = `${shape.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.xml`;
        const filepath = path.join(outputDir, filename);

        const content = shape.stencilXml || `<!-- ${shape.note} -->\n${shape.mxGraphModel}`;

        fs.writeFileSync(filepath, content);
        console.error(`✓ Decoded: ${filepath}`);
      });

      console.error(`\nDecoded ${shapes.length} shape(s) to: ${outputDir}`);
    } else {
      // Output to stdout
      shapes.forEach((shape, index) => {
        process.stdout.write(formatShapeOutput(shape, index));
      });
    }

  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
}

module.exports = { decodeStencil, decodeMxGraphModel, extractStencilFromModel, decodeLibrary };
