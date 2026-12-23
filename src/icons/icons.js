// The signs of the site. In each one a piece has come loose, and the place it left is drawn in dashes:
// nothing here is finished, like his projects. Drawn whole, on 24 units; the piece (r3-piece) is moved
// out of its place by icons.css, which also brings it home.
function sign(name, hue, drawing) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="i-icon i-${name} r3" data-i-tone="${hue}" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false">${drawing}</svg>`
  return { hue, svg }
}

const rect = (x,y,w,h,r=1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`
const disc = (x,y,r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`
const paper = shape => `<g class="r3-paper">${shape}</g>`
const path = d => `<path d="${d}"/>`
const tint = shape => `<g class="r3-tint">${shape}</g>`
const loose = (name, outline, part=outline) => `
  <g class="r3-slot">${outline}</g>
  <g class="r3-piece i-${name}">${part}</g>`

const bar = (name,x,y,w,h) => loose(name,rect(x+.5,y+.5,w-1,h-1,.65),rect(x,y,w,h))
const wire = (d,width) => `<path d="${d}" stroke="currentColor" fill="none" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`

// A logo on its key: the mark is the paper showing through.
function tile(x,y,mark) {
  const square = rect(x,y,18,18,1.2)
  return loose('tile',rect(x+.5,y+.5,17,17,.75),`${square}
    <g class="r3-paper" transform="translate(${x+.84} ${y+.84}) scale(.68)">${mark}</g>`)
}

export const icons = {
  websites: sign('websites','cobalt',`
    ${path('M2 2.5h8.5v4H2a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1Z')}
    ${tint(path('M10.5 2.5H19a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-8.5Z'))}
    ${tint(rect(1,7.3,5.6,12.2))}
    ${loose('pane',rect(8,7.8,11.5,11.2,.65),rect(7.5,7.3,12.5,12.2))}`),

  github: sign('github','violet',tile(5,5,`
    <path d="M9 22.6C4.4 21.3 1 17.1 1 12a11 11 0 1 1 22 0c0 5.1-3.4 9.3-8 10.6v-3.3q0-1.5-1-2.3c3.4-.4 5.6-1.8 5.6-5.3q0-2-1.4-3.4.4-1.6-.2-3.3-1.6 0-3.5 1.3a11 11 0 0 0-5 0Q7.6 5 6 5q-.6 1.7-.2 3.3-1.4 1.4-1.4 3.4c0 3.5 2.2 4.9 5.6 5.3q-1 .8-1 2.3Z"/>
    <path fill="currentColor" d="M9.6 18.8c-3.8 1.2-2.6-2.8-6.4-2.7 2.7 1.1 1 5.7 6.4 4.6Z"/>`)),

  experiments: sign('experiments','coral',`
    ${tint(path('M9 10h6v2l2.8 4H6.2L9 12Z'))}
    ${path('M6.2 16h11.6l3.45 5q.95 1.6-.95 1.6H3.7q-1.9 0-.95-1.6Z')}
    ${loose('stopper',rect(8.5,5.9,7,2.7,.65),rect(8,5.4,8,3.7))}`),

  ai: sign('ai','jade',`
    ${tint([0,90,180,270].map(a=>`<g transform="rotate(${a} 12 12)">${[6.5,10.8,15.1].map(x=>rect(x,1,2.4,3.5,.4)).join('')}</g>`).join(''))}
    ${rect(4.5,4.5,15,15,1.2)}
    ${paper(rect(7,7,10,10))}
    ${loose('core',rect(8.5,8.5,7,7,.6),paper(rect(7.5,7.5,9,9))+tint(rect(7.5,7.5,9,9)))}`),

  x: sign('x','ink',tile(1,5,`
    <path d="M18.5 2H22L5.5 22H2Z"/>
    <path d="M1.7 2h6.9l13.8 20h-6.9Z"/>
    <path fill="currentColor" d="M5.2 3.9l11.2 16.2h2.5L7.7 3.9Z"/>`)),

  tapeMeasure: sign('tape-measure','coral',`
    ${path('M8 3h7q1 0 1 1v14H8A7.5 7.5 0 0 1 8 3Z')}
    ${paper(disc(8.2,10.5,4.2))}${tint(disc(8.2,10.5,4.2))}${disc(8.2,10.5,1.8)}
    ${loose('blade',rect(2,19.4,13.4,3,.6),path('M2.5 18.9H8v1.5h1.2v-1.5h2v1.5h1.2v-1.5H16v4H2.5q-1 0-1-1v-2q0-1 1-1Z'))}`),

  snoozeButton: sign('snooze-button','ink',`
    ${rect(.5,9,23,13,6.5)}
    ${paper(path('M4.6 15a3.2 3.2 0 0 0 6.4 0H9a1.2 1.2 0 0 1-2.4 0Zm8.4 0a3.2 3.2 0 0 0 6.4 0h-2a1.2 1.2 0 0 1-2.4 0Z'))}
    ${loose('sleep',path('M9.5 3.2h5l-5 4.3h5'),wire('M9.5 3.2h5l-5 4.3h5',1.8))}`),

  gemClip: sign('gem-clip','cobalt',`
    ${tint(wire('M15.5 11v4.4a3.5 3.5 0 0 1-7 0V10',2.2))}
    ${wire('M4.6 11v4.4a7.4 7.4 0 0 0 14.8 0V9',2.2)}
    ${loose('loop',path('M4.6 11a5.45 5.45 0 0 1 10.9 0'),wire('M4.6 11a5.45 5.45 0 0 1 10.9 0',2.2))}`),

  colorBloom: sign('color-bloom','coral',`
    <path fill="var(--r3-violet)" d="M11 12H7a5 5 0 0 1-5-5V3h4a5 5 0 0 1 5 5Z"/>
    <path fill="var(--r3-cobalt)" d="M11 13v4a5 5 0 0 1-5 5H2v-4a5 5 0 0 1 5-5Z"/>
    <path fill="var(--r3-gold)" d="M12 13h4a5 5 0 0 1 5 5v4h-4a5 5 0 0 1-5-5Z"/>
    ${loose('petal',path('M12.5 11.5V8A4.5 4.5 0 0 1 17 3.5h3.5V7a4.5 4.5 0 0 1-4.5 4.5Z'),path('M12 12V8a5 5 0 0 1 5-5h4v4a5 5 0 0 1-5 5Z'))}`),

  dieCut: sign('die-cut','cobalt',`
    ${path('M21 10A10.05 10.05 0 1 0 10 21Q8.5 8.5 21 10Z')}
    ${loose('peel',path('M10.5 20Q9 9 20 10.5Z'),paper(path('M10 21Q8.5 8.5 21 10Z'))+tint(path('M10 21Q8.5 8.5 21 10Z')))}`),

  blog: sign('blog','violet',`
    <g transform="translate(2 19) rotate(45)">
      ${rect(-3.2,-23.2,6.4,3.8,1)}
      ${path('M-3.2-18.5H0V-5h-3.2Z')}
      ${tint(path('M0-18.5h3.2V-5H0Z'))}
      ${tint(path('M-3.2-5h6.4L0 0Z'))}
      ${path('M-1.4-2.2h2.8L0 0Z')}
    </g>
    ${bar('line',2,20,14,2.8)}`),

  back: sign('back','cobalt',`
    ${tint(rect(12,9.5,11,5))}
    ${loose('head',path('M4.6 12 11 5v14Z'),path('M4 12.7q-.7-.7 0-1.4l6-6.5Q11.4 3.4 11.4 5v14q0 1.6-1.4.2Z'))}`),

  unfinished: sign('unfinished','coral',`
    ${rect(1,16,10.6,6)}${tint(rect(12.4,16,10.6,6))}
    ${tint(rect(1,9.2,5,6))}
    ${bar('brick',6.8,9.2,10.6,6)}`),

  // The file of his words: the front of the folder carries the quotation.
  quoteFile: sign('quote-file','gold',`
    ${tint(path('M1 4q0-1 1-1h6.5l2.4 2.5H19q1 0 1 1v1.2H1Z'))}
    ${loose('cover',rect(1.5,9.2,18,9.8,.65),rect(1,8.7,19,10.8,1.2)+paper(path('M6 11.3h3.8v3.2L7.6 17H6.1l1.3-2.3H6Zm5.2 0H15v3.2L12.8 17h-1.5l1.3-2.3h-1.4Z')))}`),

  hourglass: sign('hourglass','gold',`
    ${rect(3,1,18,3)}${rect(3,20,18,3)}
    ${tint(path('M5 19l7-7 7 7Z'))}
    ${loose('sand',path('M6 5.5h12l-6 6Z'),path('M5 5h14l-7 7Z'))}`),

  cursor: sign('cursor','ink',`
    ${path('M3 2q0-1.2 1-.5L19 12h-6.1l-4.1 2.1L3 18Z')}
    <g transform="rotate(-27 11 13.7)">${bar('stem',8.8,13.7,4.4,7.8)}</g>`),

  trash: sign('trash','coral',`
    ${tint(path('M5 10h14l-1 11q-.1 1-1.3 1H7.3Q6.1 22 6 21Z'))}
    ${paper(rect(9,12,1.5,7,.6)+rect(13.5,12,1.5,7,.6))}
    ${loose('lid',rect(4,6.6,16,2,.6),path('M4.5 6h4l1-2h5l1 2h4q1 0 1 1v1q0 1-1 1h-15q-1 0-1-1V7q0-1 1-1Z'))}`),
}
