// What never splits over two lines: « these » hold on to their word, and a :( stays in one piece,
// behind the word it goes with.
const SMILEY = / ?[:;]['’-]?(?:[()]|\/(?!\/)|[DPp]+\b)/g
export const glue = (text: string) =>
  text.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»').replace(SMILEY, (face) => face.replace(' ', '\u00a0').replace(/[^\u00a0](?=.)/g, '$&\u2060'))

/** The same on HTML: its text only. Code is left alone, so a copy of it works. */
export const glueHtml = (html: string) =>
  html.replace(/<(pre|code|style|script)\b[^]*?<\/\1>|<[^>]*>|[^<]+/g, (part) => (part[0] === '<' ? part : glue(part)))
