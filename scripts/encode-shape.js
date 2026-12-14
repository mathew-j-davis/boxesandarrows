#!/usr/bin/env node

/**
 * encode-shape.js
 *
 * Encodes a draw.io shape XML into the portable library format.
 *
 * Usage:
 *   node encode-shape.js <shape-xml-file> [output-library-file]
 *   node encode-shape.js cross-shape.xml cross-library.xml
 *   node encode-shape.js cross-shape.xml (outputs to stdout)
 *
 * The shape XML should be a single <shape> element with the structure:
 *   <shape name="..." w="100" h="100" aspect="fixed" strokewidth="inherit">
 *     <connections>...</connections>
 *     <background>...</background>
 *     <foreground>...</foreground>
 *   </shape>
 */

const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

function encodeStencil(shapeXml) {
  // Step 1: Deflate + Base64 + URL encode the shape XML
  const deflated = zlib.deflateRawSync(Buffer.from(shapeXml, 'utf-8'));
  const base64 = deflated.toString('base64');

  // Use minimal URL encoding - only encode characters that MUST be encoded in URLs
  // Leave safe base64 characters (+, /, =) unencoded to match draw.io's encoding
  // Only encode characters that break URLs: space, <, >, ", {, }, |, \, ^, `, [, ], %
  return base64.replace(/[^A-Za-z0-9+/=]/g, function(c) {
    return '%' + c.charCodeAt(0).toString(16).toUpperCase();
  });
}

function createLibraryEntry(shapeXml, title, width = 100, height = 100, aspect = 'fixed', tags = '') {
  // Encode the stencil
  const stencilEncoded = encodeStencil(shapeXml);

  // Create mxGraphModel with the stencil
  const mxGraphModel = `<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="2" value="" style="shape=stencil(${stencilEncoded});" vertex="1" parent="1"><mxGeometry width="${width}" height="${height}" as="geometry"/></mxCell></root></mxGraphModel>`;

  // Encode the mxGraphModel
  const modelUrlEncoded = encodeURIComponent(mxGraphModel);
  const modelDeflated = zlib.deflateRawSync(Buffer.from(modelUrlEncoded, 'utf-8'));
  const modelBase64 = modelDeflated.toString('base64');

  // Create library entry
  const entry = {
    xml: modelBase64,
    w: width,
    h: height,
    aspect: aspect,
    title: title
  };

  if (tags) {
    entry.tags = tags;
  }

  return entry;
}

function extractShapeMetadata(shapeXml) {
  // Extract metadata from shape XML
  const nameMatch = shapeXml.match(/name="([^"]+)"/);
  const wMatch = shapeXml.match(/w="([^"]+)"/);
  const hMatch = shapeXml.match(/h="([^"]+)"/);
  const aspectMatch = shapeXml.match(/aspect="([^"]+)"/);

  return {
    name: nameMatch ? nameMatch[1] : 'shape',
    width: wMatch ? parseInt(wMatch[1]) : 100,
    height: hMatch ? parseInt(hMatch[1]) : 100,
    aspect: aspectMatch ? aspectMatch[1] : 'fixed'
  };
}

// Main execution
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.error('Usage: node encode-shape.js <shape-xml-file> [output-library-file]');
    console.error('');
    console.error('Examples:');
    console.error('  node encode-shape.js cross-shape.xml cross-library.xml');
    console.error('  node encode-shape.js cross-shape.xml > cross-library.xml');
    process.exit(1);
  }

  const inputFile = args[0];
  const outputFile = args[1];

  if (!fs.existsSync(inputFile)) {
    console.error(`Error: Input file not found: ${inputFile}`);
    process.exit(1);
  }

  try {
    // Read shape XML
    const shapeXml = fs.readFileSync(inputFile, 'utf-8').trim();

    // Extract metadata
    const metadata = extractShapeMetadata(shapeXml);

    // Create library entry
    const entry = createLibraryEntry(
      shapeXml,
      metadata.name,
      metadata.width,
      metadata.height,
      metadata.aspect
    );

    // Create library
    const library = {
      format: 'mxlibrary',
      entries: [entry]
    };

    // Output as mxlibrary format
    const output = `<mxlibrary>${JSON.stringify([entry], null, 2)}</mxlibrary>\n`;

    if (outputFile) {
      fs.writeFileSync(outputFile, output);
      console.error(`✓ Encoded shape to: ${outputFile}`);
      console.error(`  Shape: ${metadata.name} (${metadata.width}x${metadata.height}, ${metadata.aspect})`);
    } else {
      process.stdout.write(output);
    }

  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
}

module.exports = { encodeStencil, createLibraryEntry, extractShapeMetadata };
