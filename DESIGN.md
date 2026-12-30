# Design system — Harsh Thaker portfolio

Neo-brutalist pastel paper. The primary reference is thaisafernandes.com and the secondary is nicolasbackal.com. The page uses cream stock, 2px ink outlines, hard offset shadows and pastel blocks. The three flagship case studies lead with a short **brief** (problem, part played, result). Their pages keep the argument in the open and put supporting detail in expandable **artifacts**. Content must stay honest: no metric or claim the evidence can't back. See PRODUCT.md for why.

Source of truth: `dist/styles.css` (tokens at the top), `dist/work/work.css` (case-study pages), `dist/lab/lab.css`, and `dist/site.js` (shared behaviour).

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | #f7f1e8 | #1a1614 | Page (cream / warm charcoal) |
| `--bg-2` | #efe6d8 | #211c19 | Banded sections (numbers) |
| `--paper` | #fffaf3 | #272019 | Cards, inputs, dialog panels |
| `--ink` | #2a211d | #f3e8d8 | Text, outlines, shadows |
| `--ink-2` | #4a3f38 | #d9cbb8 | Body copy |
| `--muted` | #6a5d54 | #ab9c8b | Meta, captions |
| `--blue` `--pink` `--lilac` `--mint` `--butter` | #a9d5e4 #e5a9b5 #d7cdee #bfe4cf #f3df9c | #2c5a69 #77404c #4c426d #2d5c45 #6a5722 | Blocks, bands, chips, outcome steps |
| `--on-c` | #2a211d | #f8efe2 | Text placed on a pastel |

Each card or tile sets `--c` (and features also set `--c2`) to one of the pastels. Text on a pastel always uses `--on-c`.

## Type

- **Space Grotesk** (400–700) for everything. Buttons, nav, chips, stickers and labels are uppercase with tracking of .04–.08em.
- **Space Mono** for step numbers, dates, metric notes and metadata.
- Hero name: `clamp(48px, 6.6vw, 88px)`, uppercase. The specialisation line under it is sentence case at `clamp(25px, 2.9vw, 37px)`.
- Section h2: `clamp(36px, 5vw, 56px)`, centred, with one word marked `.hl` (a pink underline bar that draws in).

## Shape and depth

- Outline: `--bw: 2px` in solid `--ink`. Radii: 6px (`--r`) and 10px (`--r-lg`).
- Shadows are hard offsets with no blur: `--sh-sm` 2px, `--sh` 4px, `--sh-lg` 7px, and 10px on the dialog.
- **Hover:** cards lift with `translate(-3px,-3px)` and their shadow grows. Buttons lift 2px.
- **Press:** a button moves `translate(4px,4px)` and its shadow drops to 0.
- **Tilted frames:** the hero pipeline card and the project screenshots sit at ±1.5–2° over a pastel back plate. The plate is a pseudo-element on an **outer wrapper** (`.pipeline-wrap`, `.frame`), so it can paint behind the transformed card. On hover the frame straightens and the plate rotates further.
- 8pt spacing scale `--s1`–`--s9`. Container `min(1200px, 100% - 64px)`. Breakpoints are 1080, 860 and 600px.

## Components

- **Card** (`.card`): a pastel `card-band` with an icon tile that hangs over the band edge and an arrow button or status chip. The body holds the meta line, title, text, workflow, tags and a text link.
- **Workflow** (`ol.flow[data-flow]`): numbered steps. It runs vertically in cards and horizontally (`.flow-wide`, five steps with arrow connectors) in feature rows. The last step (`.flow-out`) is the outcome and is filled with `--c`. `.flow-planned` uses dashed nodes and connectors for work that hasn't been built.
- **Flagship row** (`.feature.flagship`): media beside the body. The body holds the case number, status, title, role line, `.brief`, a caveat on the evidence, tags and the link to the case study. Media without a real screenshot uses `.mock`, always captioned as an illustration.
- **Case-study page** (`.case`): pastel header with facts, a sticky contents list, the brief, nine sections, `.case-table` (stacks into labelled rows on phones) and `.artifact` (`<details>`).
- **Lab:** sliders, result tiles and two single-series step charts. They share one x axis and never one y axis. Every charted value is also in a table.
- **Sticker** (`.sticker`): a tilted label above a section heading, taken from the reference.
- **Marquee:** an ink band of honest skill phrases. It pauses on hover and stays static under reduced motion.
- **Dialog:** secondary projects, field notes and the metrics method (`data-doc`, from `<template id="doc-*">` in index.html). Flagship case studies are pages, never dialogs. LifeProve is a secondary project with a shorter page of its own, linked from its card. Each has a sticky contents list.

## Motion

Easing is `--ease` cubic-bezier(.16,1,.3,1) and `--spring` cubic-bezier(.34,1.56,.64,1). Durations: 150, 220 and 420ms.

| Effect | Where |
|---|---|
| Hero entrance: rise with a slight rotation, 70ms stagger | `.motion .hero-in` |
| Pipeline token and stage lighting, replay button and hover | `[data-pipeline]` |
| Hero shapes drift and rotate with scroll | `.shape`, `--sy` from JS |
| Marquee | `.marquee-track`, 38s linear, pauses on hover |
| Section reveals: rise and un-rotate, sticker springs in, `.hl` bar draws | `[data-reveal]`, `[data-reveal-group]` |
| Workflow assembly, then one highlight pass | `.flow.is-armed / .is-on / .is-run` |
| Count-up metrics | `[data-count]` |
| Timeline rail draws | `.timeline.is-drawn` |
| Card lift and press, icon tilt, quarter tiles hop | hover states |
| Dialog springs in with a slight rotation | `dialog[open]` |
| Toast springs up tilted | `.toast.is-visible` |
| Theme change: circular reveal | View Transitions |

**Reduced motion:** the head script adds `html.motion` only when reduced motion is off. Every hidden or entering state is scoped under `.motion` or armed by JS, so without it the page renders complete and still. The shapes stop drifting and the marquee stays static.

## Accessibility floor

WCAG 2.1 AA. There is a 3px ink focus ring. All targets are at least 44px. Decorative SVGs, shapes, the marquee and the strip are `aria-hidden`. Workflows are real ordered lists with labels. The dialog is a native `<dialog>`, and focus returns to the button that opened it.
