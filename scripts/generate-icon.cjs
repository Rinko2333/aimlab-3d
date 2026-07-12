const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

const crc32Table = []
for (let i = 0; i < 256; i++) {
  let c = i
  for (let j = 0; j < 8; j++) {
    c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1
  }
  crc32Table[i] = c
}

function crc32(buf) {
  let crc = 0xFFFFFFFF
  for (let i = 0; i < buf.length; i++) {
    crc = crc32Table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8)
  }
  return (crc ^ 0xFFFFFFFF) >>> 0
}

const pngSize = 256

const rawData = Buffer.alloc((pngSize * pngSize * 4) + pngSize)
let rawOffset = 0

const cx = pngSize / 2
const cy = pngSize / 2

const DOT_RADIUS = 10
const GAP_INNER = 18
const GAP_OUTER = 80
const LINE_THICKNESS = 7

for (let y = 0; y < pngSize; y++) {
  rawData[rawOffset++] = 0
  for (let x = 0; x < pngSize; x++) {
    const dx = x - cx
    const dy = y - cy
    const dist = Math.sqrt(dx * dx + dy * dy)

    const onCenterDot = dist < DOT_RADIUS
    const onHorizontalLine = Math.abs(dy) < LINE_THICKNESS && Math.abs(dx) > GAP_INNER && Math.abs(dx) < GAP_OUTER
    const onVerticalLine = Math.abs(dx) < LINE_THICKNESS && Math.abs(dy) > GAP_INNER && Math.abs(dy) < GAP_OUTER

    let r, g, b, a
    if (onCenterDot || onHorizontalLine || onVerticalLine) {
      r = 0
      g = 217
      b = 255
      a = 255
    } else {
      r = 9
      g = 13
      b = 19
      a = 255
    }

    rawData[rawOffset++] = r
    rawData[rawOffset++] = g
    rawData[rawOffset++] = b
    rawData[rawOffset++] = a
  }
}

const compressed = zlib.deflateSync(rawData)

const ihdrChunk = Buffer.alloc(25)
ihdrChunk.writeUInt32BE(13, 0)
ihdrChunk.write('IHDR', 4)
ihdrChunk.writeUInt32BE(pngSize, 8)
ihdrChunk.writeUInt32BE(pngSize, 12)
ihdrChunk.writeUInt8(8, 16)
ihdrChunk.writeUInt8(6, 17)
ihdrChunk.writeUInt8(0, 18)
ihdrChunk.writeUInt8(0, 19)
ihdrChunk.writeUInt8(0, 20)
const ihdrCrc = crc32(ihdrChunk.slice(4, 21))
ihdrChunk.writeUInt32BE(ihdrCrc, 21)

const idatChunk = Buffer.alloc(12 + compressed.length)
idatChunk.writeUInt32BE(compressed.length, 0)
idatChunk.write('IDAT', 4)
compressed.copy(idatChunk, 8)
const idatCrc = crc32(Buffer.concat([Buffer.from('IDAT'), compressed]))
idatChunk.writeUInt32BE(idatCrc, 8 + compressed.length)

const iendChunk = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82])

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
  ihdrChunk,
  idatChunk,
  iendChunk
])

const icoHeader = Buffer.alloc(6)
icoHeader.writeUInt16LE(0, 0)
icoHeader.writeUInt16LE(1, 2)
icoHeader.writeUInt16LE(1, 4)

const dirEntry = Buffer.alloc(16)
dirEntry.writeUInt8(0, 0)
dirEntry.writeUInt8(0, 1)
dirEntry.writeUInt8(0, 2)
dirEntry.writeUInt8(0, 3)
dirEntry.writeUInt16LE(1, 4)
dirEntry.writeUInt16LE(32, 6)
dirEntry.writeUInt32LE(png.length, 8)
dirEntry.writeUInt32LE(22, 12)

const ico = Buffer.concat([icoHeader, dirEntry, png])

fs.writeFileSync(path.join(__dirname, '../build/icon.ico'), ico)
console.log('Icon created successfully')
