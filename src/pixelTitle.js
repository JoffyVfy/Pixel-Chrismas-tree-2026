/**
 * Handcrafted 16x16 offline pixel-art bitmap glyphs for 「圣诞快乐」.
 * Zero external fonts or network requests — renders as razor-sharp pixel SVG.
 */

const GLYPHS_16X16 = {
  圣: [
    '................',
    '...1111111111...',
    '....1......1....',
    '.....1....1.....',
    '......1..1......',
    '.......11.......',
    '......1..1......',
    '....11....11....',
    '..11...1....11..',
    '.......1........',
    '...111111111....',
    '.......1........',
    '.......1........',
    '.......1........',
    '.1111111111111..',
    '................'
  ],
  诞: [
    '................',
    '..1..........11.',
    '...1......111...',
    '...........1....',
    '.....111...1....',
    '.111...1...1....',
    '...1..1..1.1111.',
    '...1.111.1.1....',
    '...1...1.1.1....',
    '...1.1.1.1.1....',
    '...1..11.111111.',
    '...11.11........',
    '...1..1.1.......',
    '.....1...11.....',
    '....1......1111.',
    '................'
  ],
  快: [
    '................',
    '...1......1.....',
    '...1......1.....',
    '...1......1.....',
    '...1...1111111..',
    '.1.11.....1..1..',
    '.1.1.1....1..1..',
    '.1.1......1..1..',
    '...1..111111111.',
    '...1......1.....',
    '...1.....1.1....',
    '...1.....1..1...',
    '...1....1....1..',
    '...1...1......1.',
    '...1..1........1',
    '................'
  ],
  乐: [
    '................',
    '...........11...',
    '.......1111.....',
    '...1111.........',
    '...1............',
    '...1....1.......',
    '...1....1.......',
    '..111111111111..',
    '........1.......',
    '....1...1...1...',
    '...1....1....1..',
    '..1.....1.....1.',
    '.1......1......1',
    '......1.1.......',
    '.......1........',
    '................'
  ]
};

/**
 * Generates an inline SVG element containing crisp 16-bit golden pixel-art 「圣诞快乐」
 * with authentic stepped amber bevel & dark pixel drop shadow.
 */
export function renderPixelTitle(container, text = '圣诞快乐') {
  const chars = Array.from(text);
  const glyphW = 16;
  const glyphH = 16;
  const gap = 4;
  const padRight = 2;
  const padBottom = 2;
  const totalW = chars.length * glyphW + (chars.length - 1) * gap + padRight;
  const totalH = glyphH + padBottom;

  const shadowRects = [];
  const bevelRects = [];
  const faceLightRects = [];
  const faceGoldRects = [];

  chars.forEach((ch, idx) => {
    const rows = GLYPHS_16X16[ch];
    if (!rows) return;
    const ox = idx * (glyphW + gap);

    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        if (row[x] !== '1') continue;
        const px = ox + x;
        const py = y;
        shadowRects.push(`<rect x="${px + 2}" y="${py + 2}" width="1" height="1"/>`);
        bevelRects.push(`<rect x="${px + 1}" y="${py + 1}" width="1" height="1"/>`);
        if (y <= 6) {
          faceLightRects.push(`<rect x="${px}" y="${py}" width="1" height="1"/>`);
        } else {
          faceGoldRects.push(`<rect x="${px}" y="${py}" width="1" height="1"/>`);
        }
      }
    }
  });

  container.innerHTML = `
    <svg
      class="pixel-title-svg"
      viewBox="0 0 ${totalW} ${totalH}"
      shape-rendering="crispEdges"
      role="img"
      aria-label="${text}"
    >
      <g fill="#020617" opacity="0.92">${shadowRects.join('')}</g>
      <g fill="#b45309">${bevelRects.join('')}</g>
      <g fill="#facc15">${faceGoldRects.join('')}</g>
      <g fill="#fef08a">${faceLightRects.join('')}</g>
    </svg>
  `;
}
