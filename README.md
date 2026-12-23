# yannworks.github.io

<p>
<a href="https://yannworks.github.io">
  <img src="docs/readme/tour.gif" width="960" alt="The page opens: icons circle a globe and land in the text. Pointing at the word france raises an Eiffel tower on the globe. Then a flask flies off the globe and pours stickers into a drawer.">
</a>
</p>

I'm Yann, a student in France, and this is my portfolio. It's live at [yannworks.github.io](https://yannworks.github.io).

I have no finished projects to show yet. You get five small experiments you can play with, and a globe that works as the menu.

## Things to try

- Point at the word "france" (on a phone, tap it).
- Click the flask on the globe.
- Pick up a sticker and throw it. Then leave them alone for a few seconds.
- Move your mouse close to the sleepy button.
- Open a few drawers and reload the page. They stay open.

<p>
  <img src="docs/readme/globe.png" width="49%" alt="The top of the globe: a mailbox for X, a crane for GitHub and a flask for the experiments">
  <img src="docs/readme/tower.png" width="49%" alt="The same globe turned toward France, with a red Eiffel tower standing on it">
</p>

## How it was made

A team of AI agents wrote the code, and I decided what stayed. Claude Opus 5.6 led the team and built most of the page. GPT-6.3 Astra drew the icons, the stickers and what stands on the globe. Claude Sonnet 5.5 tried the page the way a visitor would. I looked at each version and said what I liked and what had to go.

[Astro](https://astro.build) builds the site, and [React](https://react.dev) runs the drawers. There's no animation library. Almost everything that moves uses one of three springs and five durations, written in `src/motion.ts` and `src/motion.css`. The text sizes, gaps and colors around the experiments are in `src/scale.css`. The globe is an SVG that the page redraws while it turns.

| Folder | What's in it |
| --- | --- |
| `src/globe` | the globe, and the tower that rises on it |
| `src/places` | the things standing on the globe, and the flight of the flask |
| `src/openings` | what happens when the page arrives |
| `src/experiments` | the five experiments |
| `src/icons`, `src/name` | the icons and my name, drawn in SVG |
| `src/blog` | how to write a post, with a [guide](src/blog/README.md) |

The experiments also have [their own site](https://yannworks.github.io/experiments/), where you can copy the code of four of them. The tape measure only lives here for now.

## Run it

You need Node 24.

```bash
npm install
npm run dev
```

The page opens on http://localhost:4440. `npm run build` checks the types, builds the site into `dist/`, and stops if a private file or a local address ended up in it.

## Thanks

- [agentiquette.dev](https://agentiquette.dev), for icons with two tones that still look grown up
- [Winkfold](https://winkfold.akoder.xyz), whose Bauhaus pack inspired the stickers
- [teki.gg](https://www.teki.gg), where one 3D object is the whole menu
- [Stick It Up](https://x.com/samirande_/status/2119023597406568742) by Sam, for how the stickers move

The font is [Instrument Sans](https://github.com/Instrument/instrument-sans), and the land on the globe comes from Natural Earth. Their licenses, and those of the code this site uses, are in [licenses.txt](public/licenses.txt).
