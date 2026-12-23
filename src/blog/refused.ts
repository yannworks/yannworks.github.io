// Drawings that were refused, kept as they were on the day so a post can show them beside the one that
// stayed: ![label](icon:refused/ai). They move like the others (src/icons/icons.css); --r3-x and --r3-y are
// where the loose piece lies. Add one when a post needs it.
export const refused: Record<string, string> = {
  // Round 3: two chat bubbles, refused.
  ai: `<svg xmlns="http://www.w3.org/2000/svg" class="r3" style="--r3-x:4px;--r3-y:1px" data-i-tone="jade" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <g class="r3-tint"><path d="M2 2h13q1 0 1 1v6q0 1-1 1H6l-4.1 3.2Q1 14 1 13V3q0-1 1-1Z"/></g>
    <g class="r3-slot"><path d="M5.5 11.5h12q1 0 1 1v9l-4.3-3H5.5q-1 0-1-1v-5q0-1 1-1Z"/></g>
    <g class="r3-piece"><path d="M5 11h13q1 0 1 1v10q0 1-.9.2L14 19H5q-1 0-1-1v-6q0-1 1-1Z"/></g></svg>`,
}
