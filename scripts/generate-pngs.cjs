const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function generatePNG(width, height, r = 11, g = 19, b = 43) {
  // Construct a valid PNG with solid color + subtle inner border
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData.writeUInt8(8, 8); // 8 bits per channel
  ihdrData.writeUInt8(6, 9); // RGBA
  ihdrData.writeUInt8(0, 10); // Deflate
  ihdrData.writeUInt8(0, 11); // Filter 0
  ihdrData.writeUInt8(0, 12); // Interlace 0

  const ihdrChunk = createChunk('IHDR', ihdrData);

  // Raw image data with scanlines
  const rawData = Buffer.alloc(height * (1 + width * 4));
  let offset = 0;
  for (let y = 0; y < height; y++) {
    rawData.writeUInt8(0, offset++); // filter type 0 (None)
    for (let x = 0; x < width; x++) {
      const isBorder = (x < 6 || x >= width - 6 || y < 6 || y >= height - 6);
      const isCyan = (x > width * 0.3 && x < width * 0.7 && y > height * 0.45 && y < height * 0.55);
      
      if (isCyan) {
        rawData.writeUInt8(0, offset++);    // R
        rawData.writeUInt8(242, offset++);  // G
        rawData.writeUInt8(254, offset++);  // B
        rawData.writeUInt8(255, offset++);  // A
      } else if (isBorder) {
        rawData.writeUInt8(56, offset++);   // R
        rawData.writeUInt8(189, offset++);  // G
        rawData.writeUInt8(248, offset++);  // B
        rawData.writeUInt8(255, offset++);  // A
      } else {
        rawData.writeUInt8(r, offset++);    // R
        rawData.writeUInt8(g, offset++);    // G
        rawData.writeUInt8(b, offset++);    // B
        rawData.writeUInt8(255, offset++);  // A
      }
    }
  }

  const compressedData = zlib.deflateSync(rawData);
  const idatChunk = createChunk('IDAT', compressedData);
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function createChunk(type, data) {
  const length = data.length;
  const chunk = Buffer.alloc(8 + length + 4);
  chunk.writeUInt32BE(length, 0);
  chunk.write(type, 4, 4, 'ascii');
  data.copy(chunk, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, 'ascii'), data]));
  chunk.writeUInt32BE(crc, 8 + length);
  return chunk;
}

// CRC32 implementation
const crcTable = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = ((c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1));
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let crc = 0 ^ (-1);
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xFF];
  }
  return (crc ^ (-1)) >>> 0;
}

const publicDir = path.join(__dirname, '..', 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), generatePNG(192, 192));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), generatePNG(512, 512));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), generatePNG(512, 512, 7, 11, 20));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), generatePNG(180, 180));
console.log('PWA PNG Icons successfully generated!');
