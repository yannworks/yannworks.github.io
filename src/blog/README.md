# Writing a post

One Markdown file in `src/content/blog/`. `my-post.md` is served at `/blog/my-post/`, and the blog section of the home page shows up with the first one.

```md
---
title: The title
line: What it's about, in a few words
date: 2026-12-30
icon: experiments
---
```

`icon` is a name from `src/icons/icons.js`, a different one for each post. Without it the post wears the pencil.
Name the file `draft-….md` and it stays on your Mac: you see it with `npm run dev`, and it's never published.

## The voice

A post is written in normal sentences. The home page keeps its lowercase, and shows the title of a post the way the post writes it.

| Rule | Before | After |
| --- | --- | --- |
| Whole sentences, with capitals and full stops. | heres a smaller one. press both | Here's a smaller one. Press both. |
| Say who did it. | I redrew every icon. | Claude redrew every icon, and I said which ones were still bad. |
| A number or an object, no adjective that praises. | The results were impressive. | One model guessed 14 of my 16 reactions. Luck gives 8. |
| Admit it flat, without an excuse. | The paper clip went through several iterations. | I called the first paper clip the worst of all. |
| Words you'd say to a friend. | Taste isn't taught, it's distilled. | I write what I think of each version, and Claude reads it before it changes the page. |
| Your quotes keep their mistakes. | I found that it “did not work”. | I wrote « it dont work ». |

And for the whole post:

- Start with a sentence somebody could disagree with. Then say who you are and why you'd know.
- A title says what the chapter finds (« Both models got the croissants wrong »), or a step. One question is fine, four in a row read like an FAQ.
- One idea, then the thing that proves it, then a sentence that says what we just saw. Nothing is there to decorate.
- One or two jokes, about something that really happened.
- End with what the reader can do now.

## A pair

The same thing twice, with one difference. It's the best way to prove a sentence, because the reader presses both sides. Under each side, a short label says what it is, without « good » or « bad ».

**With CSS.** Write `pair` after `css`. A comment alone on its line starts a side, and becomes its label. What comes before the first one is for both sides. The buttons do what the code under them says.

````md
```css pair
/* Only the color changes */
.button:active { background: #3a3933 }

/* It also gets 3% smaller */
.button { transition: transform 160ms ease-out }
.button:active { transform: scale(0.97) }
```
````

**With icons.** Two images in the same paragraph. Each one plays when the reader gets to it, then on every press. The first text describes the drawing, the second is the label.

```md
![Two chat bubbles](icon:refused/ai "The one that got a 🤢") ![A chip](icon:ai "The one I picked")
```

`icon:` takes a name from `src/icons/icons.js`. The refused drawings are in `refused.ts`, add one there when a post needs it.

**With pictures.** The first text describes the picture for somebody who can't see it, the second is the label.

```md
![A page in black and white](my-post/a.png "Before") ![The same page in color](my-post/b.png "After")
```

## A table

An ordinary Markdown table. The first column is quieter (what it's about), the others are in ink (what matters: your words, an answer). Two columns fit on a phone.

## The rest

| You write | You get |
| --- | --- |
| `![what it shows](my-post/a.png "A caption")` | one picture |
| more than two pictures in the same paragraph | the pictures two by two, each with its label |
| `![A caption](try:snooze-button)` | your experiment, live: `tape-measure`, `snooze-button`, `die-cut`, `gem-clip`, `color-bloom` |
| ` ```text ` | a prompt or a piece of a file. Long lines wrap, and the paper clip copies it |
| ` ```css ` | code, with the same paper clip |
| `> a sentence` | something somebody said. The « » come by themselves |
| `[yann: a question]` | a yellow reminder. A build refuses to pass while one is left |

If you make a mistake in one of these (a name that doesn't exist, a pair with three sides), the page says which one.

## How it works

- `markdown.ts` turns those lines into HTML when the page is made. After a change in it, save `astro.config.mjs`, then change something in your post: the dev server keeps a post as it was until its text changes.
- `pieces.ts` plays the pairs in the browser, `live.tsx` brings an experiment (and React) when the reader gets near one.
- `clips.ts` puts the paper clip on the code, and « copy » beside it.
- `src/post.css` is the look of the page.
