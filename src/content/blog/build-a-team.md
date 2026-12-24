---
title: Build a team of agents that knows your taste
line: Seven steps, and one page that gets better along the way
date: 2026-12-24
icon: quoteFile
---

The agent that made your page is the wrong one to ask if the page is good.

![A pale page with a name, a sentence and three links](build-a-team/1-alone.png "Made by one agent") ![The same words, with a blue empty pool that has tired eyes, an orange camera, and a big name between them](build-a-team/6-told.png "Made by the team you'll build")

In this post you make a small page, first with one agent, then with a team that grows by a file or a few lines at each step. You can stop after any step and keep what you have.

I'm yann, a student in France, and this site was made by teams like this one, only bigger. Claude wrote this post from the files the teams left, and I told it what to change. It also made the page you'll see, by following the steps one after the other.

You need Claude Code, and a terminal.

## Why a team?

A team is a few agents with different jobs, where the one who judges the work didn't make it.

Think of rereading your own essay. You know what you meant, so you read that, and you miss the word that isn't there. An agent has the same problem with a page it just wrote: all its reasons are still in its conversation. A new agent only has the page.

![The maker thinks of a page with a straight camera. On the real one, on an easel, the camera hangs crooked by one screw, and only the critic sees it.](draw:why)

You need three of them to start:

| Who | What it does |
| --- | --- |
| ![](bot:lead) Lead | "You talk to me. I choose what gets done, and I never touch the page." |
| ![](bot:maker) Maker | "I make the page. I'm the only one who edits it." |
| ![](bot:critic) Critic | "I've never seen this page before. Here are the three weakest things in it." |

With us, the critic asked for a quiz at the top of a post, so it was judging its own idea, and it loved it. I wrote « idk what are those buttons man... ».

### Do it: one agent, alone

First, the page without a team, so you have something to compare with. Open a terminal:

```text
mkdir my-team
cd my-team
claude --permission-mode acceptEdits
```

The last line opens Claude Code in the new folder, and lets it write files there without asking each time. Then type this, with your own name, sentence and links:

```text
Make a page with my name, one sentence and three links, in one file called page.html. Plain HTML and CSS, no other text. It has to read well on a phone and on a laptop.

Name: Sam Martin
Sentence: I take pictures of empty swimming pools.
Links: Deep ends, Ladders, Leaves. They all go to https://example.com for now.
```

Find `page.html` in the `my-team` folder and double-click it. Then make a copy called `before.html`, and don't touch that one again.

![A pale page with a name, a sentence and three underlined links, and nothing else](build-a-team/1-alone.png "One agent, alone. Sam Martin is invented.")

## Give each one a job

A brief is what you tell an agent when it starts.

It hasn't read your conversation. It's like leaving a note for somebody who will water your plants while you're away: “take care of the plants” isn't enough, and three pages is too much. They need to know which plants, how much water, and what not to touch.

![A torn note with three vague words, and a plant drowned by a watering can. A card with four clear lines, and a plant that gets one drop and grows.](draw:job)

A good brief says four things: what you want at the end, what's already decided, what the agent can't do, and when to stop. It doesn't say how. “Somebody who opens it should see what I do before they read the sentence” leaves the maker free to find the idea.

With us, anybody can refuse a brief if they give a reason. Two agents once refused an experiment that the lead wanted, and it was dropped.

### Do it: your first two agents

There are three files. For each one, type “Save this as”, then the name of the file, then “word for word:”, and paste the text under it. Claude Code asks before it writes in `.claude/`, because it's a protected folder. Say yes.

`.claude/agents/maker.md`

```text
---
name: maker
description: Makes and fixes the page. The only one who edits it.
tools: Read, Write, Edit
model: sonnet
---

You make the page described in team/TEAM.md. Read that file first, then do the task you were given.
If an order looks wrong to you, refuse it and say why.
Finish with what you changed and what you're least sure of. Don't say that it's good: that's not your job.
```

`.claude/agents/critic.md`

```text
---
name: critic
description: Says what's weak in the page. Never edits.
tools: Read
model: opus
---

You didn't make this page, and you can't change it. Read team/TEAM.md, then the page.
Name the three weakest things, the worst first. For each one: where it is, why, and the smallest fix.
Ten lines at most.
```

The critic only has `Read` in its tools, so it can't edit even if it wants to.

`team/TEAM.md`, with your own things in the list:

```text
# The job

Make page.html better. It has my name, one sentence and three links.
Somebody who opens it should see what I do before they read the sentence.

- Name: Sam Martin
- Sentence: I take pictures of empty swimming pools.
- Links: Deep ends, Ladders, Leaves. They go to https://example.com for now.
- No other text. Drawings are fine.
- One file, plain HTML and CSS, for a phone and a laptop.

# The lead

You're the lead: the conversation I talk to. You decide, and you never edit the page.

1. Send the maker with a short task. Say what you want, not how to do it.
2. Send a new critic. Tell it which file to read, not what you think of it.
3. Choose what gets fixed, and send the maker once more with that list.
4. Stop, and ask me to open the page.
```

Now type `/exit` and open Claude Code again with the same command, so the lead starts with an empty conversation. Then type:

```text
You're the lead of the team in team/TEAM.md. Read it and do the job.
```

You'll do these two things at almost every step: open it again with that same command, and type this same sentence. The files change, so the team does too.

![The same words, next to a drawing of a camera with an empty swimming pool on its screen](build-a-team/2-team.png "With a maker and a critic. The critic had found that a line on the wall looked like a church cross.")

You have a team now. It works, but you can't see what they said to each other.

## Let them talk

The group chat of a team is a text file.

Each agent adds a line at the end when it's done, and reads the others before it starts. It's the notebook that people leave on the counter of a shop: whoever opens in the morning knows what happened the night before. If you close everything and come back tomorrow, the lead reads the file and goes on.

This is a piece of ours, about a sticker of this site:

![Their real messages. […] is where something was cut.](chat:mug)

One of them doesn't read it: the critic. If it knew that everybody liked the drawing, it would be harder to say that it's weak.

With us, one message in the channel stopped the builds that were emptying the pictures of a draft, and two minutes later it was fixed.

### Do it: open the channel

Add this at the end of `team/TEAM.md`, in your editor, or paste it to Claude and say where it goes. The channel makes itself with the first message.

```text
# The channel

team/channel.md is our group chat. One line per message, added at the end: "- maker: ...".

- lead and maker: read it before you start. When you finish, add a line: what you did or decided, and why.
- critic: don't open it. What the others think would change your answer.
- lead: copy the critic's answer into it, word for word, before you decide anything.
- If you disagree with somebody, say it there. Never change a line that's already there.
- Write in it with your editing tool, not with a terminal command.
```

Open Claude Code again with the same command, type the same sentence, and read `team/channel.md` when they're done. In ours, the critic wrote that the camera's focus frame “targets blank wall”. The lead agreed, and saw that the critic's own fix would push the frame out of the picture.

![The same camera. The leaves and the cracks are bigger, and the focus frame is now around the leaves](build-a-team/3-channel.png "With the channel. The camera is now looking at the leaves.")

## Teach them your taste

Your taste, for an agent, is what you said in front of real things.

If you tell a hairdresser “something nice”, you get the haircut they give everybody. If you show a picture and say “this, but not the front”, they can work. Agents need both, the words and the pictures.

For the words, copy what you said, with the mistakes, and with what you were looking at. Don't let an agent clean it up: « ew » and « about to say ew » aren't the same reaction, and “he doesn't like it” loses that.

Then give references. Put pictures of what you like in a folder, and for each one write a line that says what you like in it. Without that line, the agent doesn't know if you mean the colors or the subject. You can write links in there too, but this maker can't open them, it can only read files. So take a screenshot of the site.

With us, the lead guessed what I liked in some icons, and got it wrong. Then Claude measured them, and I said « most of them are way better ».

Here are two pages from an earlier version of this small team. They had almost the same rules, but not the same list:

![A tiled swimming pool wall with a name on it and a ladder](build-a-team/pool-after.png "With my reactions") ![A shiny pink page with light bulbs and three accordions](build-a-team/card-reader.png "With the reactions of somebody who likes “more is more”. Claude invented her.")

### Do it: a list and a folder

`team/reactions.md`. These five are mine. Keep the first line, and replace the rest with yours, or you'll get a page for me:

```text
What I was looking at: what I said, in my exact words.

- A home page all in black and white: "why is this souless"
- Shiny realistic 3D objects: "it just looks like ai slop"
- A globe drawn with small dots: "this one we keep it, cool asf"
- Letters that cross the page: "Isn't this just overkill?"
- Three home pages full of effects: "overengineered"
```

If you have none, open five sites and write what you'd tell a friend about each one.

Then make a folder called `references` in `team`, and put two or three pictures in it. For this page, Claude used the stickers and the globe of my site:

![Eight stickers with eyes: a laptop, a mug, headphones, a globe, a button, a notebook, the Eiffel tower, an envelope](build-a-team/stickers.png "stickers.png") ![A blue globe in a yellow ring, with a flask, a crane, a mailbox and a pencil on it](build-a-team/globe.png "globe.png")

`team/references/notes.md`, one line per picture:

```text
- stickers.png: one strong color each, a darker side, a white edge like a real sticker. The eyes give each one a mood.
- globe.png: a real object with lots of small parts, on an almost empty white page.
```

And at the end of `team/TEAM.md`:

```text
# My taste

- Before you work, read team/reactions.md, then open every picture in team/references/. notes.md, in the same folder, says what I like in each one.
- Take what the note says, don't copy the object.
- If the page isn't to my taste, the maker can start it again.
- lead: before you ask me to look, write in the channel what you think I'll say. When I answer, copy my exact words into team/reactions.md, with what I was looking at.
```

Open Claude Code again with the same command, and type the same sentence.

![A white page with two stickers: a blue empty pool with tired eyes, and an orange camera. The name is under them](build-a-team/4-taste.png "With my words and two pictures. The maker threw the old page away and started again.")

The critic wanted to remove the pool's eyes. The lead kept them, because the note says they give each sticker a mood.

## Give them skills

A skill is a folder of instructions that somebody good at one thing wrote for agents.

It's the recipe card of a cook you like. Your agent can already cook, but the card has the exact times. It opens a skill when the task looks like it, or when you say its name.

These are the ones my agents use for design, starting with the ones in most of their briefs:

| When | Skill |
| --- | --- |
| Anything you press, open or close. It has exact values for how a button answers. | `emil-design-eng`, by Emil Kowalski |
| Something you drag, swipe or throw, like a drawer. | `gestures`, by Emil Kowalski |
| Several things arrive on the page together. | `choreograph`, by Emil Kowalski |
| Things are badly grouped, or break on a small screen. | `better-layout`, by Jakub Krehel |
| Text sizes, line breaks, spacing. | `better-typography`, by Jakub Krehel |
| You want one animation, from nothing. | `animate`, by Emil Kowalski |
| You need a palette, or you can't read a text on its background. | `better-colors`, by Jakub Krehel |
| The animations exist, and somebody has to be strict with them. | `review-animations`, by Emil Kowalski |
| A 3D object, drawn in code. The stand of the globe on my home page comes from it. | [`anatomy`](https://github.com/wheresryan22/anatomy), by Ryan |
| A text sounds like an AI wrote it. | [`humanizer`](https://github.com/blader/humanizer), by Siqi Chen |

Emil's are in [emilkowalski/skills](https://github.com/emilkowalski/skills), and Jakub's in [jakubkrehel/skills](https://github.com/jakubkrehel/skills). Give an agent one or two, for its job. With ten, it has a lot to read before it starts.

With us, a drawer closes when you throw it, even a short throw, and that comes from `gestures`.

### Do it: one skill for the maker

Look at your page and pick what bothers you most. In ours, the camera hangs under the pool and the name is small, so it's `better-layout`. In the terminal, in `my-team` (you need Node.js 22.20 or newer):

```text
npx skills add jakubkrehel/skills --skill better-layout -a claude-code
```

The first time, it asks if it can download the program: say yes. You should now have `.claude/skills/better-layout/SKILL.md`. If the file has another name, the skill doesn't load. Then add one line in `.claude/agents/maker.md`, under `model: sonnet`:

```text
skills: better-layout
```

Open Claude Code again with the same command. This time, say what the round is about:

```text
You're the lead of the team in team/TEAM.md. Read it and do the job. This round is only about the layout: the maker has a skill for that, better-layout.
```

![The same two stickers, bigger. The camera now overlaps the corner of the pool, and the name and links are larger](build-a-team/5-skill.png "With one skill. The camera sits on the corner of the pool, and the name is bigger.")

## Look, and say what you think

Your agents have never seen the page.

They read the code and imagine the rest, like somebody who reads a recipe and tells you it's delicious. In our channel, the maker wrote “Not rendered, checked from the code only” again and again. So the one who looks is you.

![The maker in front of a screen full of code, everything ticked. Beside it the pink page in a browser, with a name so thin that you can hardly read it.](draw:look)

Open the page, on your phone too, and say the first thing you think. You don't need the right word or the solution. “theres a big hole on the left” is enough, because it says where.

When your project runs with React, you can write on the page itself with [Agentation](https://agentation.dev): you click on a thing, leave a note, and the agent knows which piece of code you mean. That's how I do it on this site. For our `page.html`, the window is enough.

With us, the pink page up there has a name so thin that you can hardly read it. No agent knew, because none of them had looked.

### Do it: answer the lead

The lead is waiting for your answer, in the same window. This is what Claude typed, playing Sam:

```text
the eyes are so good. but theres a big hole on the left under the pool, and my name is way down there. put it in the hole?
```

![The name is now in two lines under the pool, left of the camera](build-a-team/6-told.png "After one sentence.")

The team does a new round for that, so give it a few minutes. Then open `team/reactions.md`. Your sentence is at the end, word for word, and the next page starts with it. In `team/channel.md` you can read what the lead thought you'd say. Ours had guessed that the page “leans right”, and had missed the name.

Then open `before.html` next to it.

## When do I use what?

Start with one agent, and add somebody when you know what's missing.

| You have | Use |
| --- | --- |
| A small fix, or you know exactly what you want | One agent. A team would only be slower. |
| One page, one text, one drawing that people will see | This team: a lead, a maker, a critic. |
| A whole site, with parts that can be made at the same time | A big team: one maker per part, and nobody edits the file of another. Add somebody who only uses the site, on a phone and with the keyboard. |

And for the models:

| Job | Model |
| --- | --- |
| Lead | Sonnet was enough for this page. For my site it was Opus, because it had more to decide. |
| Maker | Sonnet for a page like this one, Opus for the hard parts of a site. |
| Critic | A bigger model than the maker, or one from another company. It only writes ten lines. |
| Drawings | For my site, GPT-6.3 Astra, in Codex. It drew the stickers. |

The page in this post took about $3 at API prices, all the steps together. Our three teams took about half a Claude week, and the limits were doubled then.

### If it goes wrong

| What you see | What to do |
| --- | --- |
| It doesn't find the maker or the critic. | The files have to be in `.claude/agents/` and start with `---`. Then open Claude Code again. |
| The lead edits the page itself. | Type `You're the lead. Send the maker.` |
| It stopped in the middle, or you hit your limit. | Come back later, in the same folder, with the same sentence. It goes on from the channel. |
| It asks to run a command. | It often wants to look at files or take a picture of the page. Read the command, then say yes or no. |
| It looks like every other page. | Add reactions and references, about things you really looked at. |

### Your next page

Change the first part of `team/TEAM.md`, with a new file name, and move `channel.md` out of `team/` so the team doesn't go on with the old job. Keep `reactions.md` and `references/`. The second page starts with everything you said about the first.

The Claude Code docs have [everything you can write in an agent's file](https://code.claude.com/docs/en/sub-agents), and [agentiquette](https://www.agentiquette.dev/levels) shows other ways to organize agents.
