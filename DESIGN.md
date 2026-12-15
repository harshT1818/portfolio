# Design system — Harsh Thaker portfolio

Minimal, technical and editorial, in the spirit of Linear, Vercel and Stripe. Light is the primary theme and dark is its charcoal twin. The site uses one accent colour. Content must stay honest: no metric or claim the evidence can't back. See PRODUCT.md for why.

Source of truth: `dist/styles.css` (tokens at the top), `dist/app.js` (motion behaviour).

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | #fafafa | #0a0a0b | Page |
| `--surface` | #ffffff | #141416 | Cards, dialog, form |
| `--sunken` | #f4f4f5 | #0f0f11 | Wells, previews |
| `--line` | #e5e7eb | #26262b | Borders, dividers |
| `--line-strong` | #d4d4d8 | #36363d | Hover and focus borders |
| `--ink` | #0f172a | #f8fafc | Headings, primary text |
| `--secondary` | #475569 | #b4b4bd | Body copy |
| `--muted` | #5f6b7c | #8e8e98 | Meta and mono labels (still ≥ 4.5:1) |
| `--accent` | #2563eb | #2563eb | Primary button, focus, active nav |
| `--accent-ink` | #1d4ed8 | #86a8ff | Accent-coloured text and links |
| `--accent-soft` / `--accent-line` | #eff4ff / #c7d7fb | #111a2e / #263b66 | Chips, badges, highlights |

Use only one accent. Status colours (`--ok`, `--error`) appear only on form feedback.

## Typography

- **Geist** for all text. **Geist Mono** for metrics, badges, tags, crumbs and the status pill.
- h1: `clamp(42px, 5.6vw, 68px)`, line-height 1.02, tracking -0.035em, weight 600.
- Section h2: `clamp(28px, 3.2vw, 38px)`, line-height 1.12, tracking -0.03em.
- Body: 16px, line-height 1.6. Minimum text size is 12px.
- Headings use `text-wrap: balance` and paragraphs use `text-wrap: pretty`.
- Button and nav labels are in Title Case.

## Space, layout and shape

- 8pt grid: `--s1` 4 · `--s2` 8 · `--s3` 12 · `--s4` 16 · `--s5` 24 · `--s6` 32 · `--s7` 48 · `--s8` 64 · `--s9` 96.
- Container: `min(1120px, 100% - 64px)`. Breakpoints are 1020, 860 and 560px.
- Radii: 8 for controls, 10 for chips and small cards, 14 for cards and the dialog.
- Cards are bordered surfaces in a bento grid. Never nest a card inside a card, never put a one-sided accent bar on a box, and never put an eyebrow or kicker above a heading (case meta sits below the title).
- Touch targets are at least 44px.

## Motion

Easing is `--ease: cubic-bezier(.16,1,.3,1)`. Durations: `--t-fast` 150ms for hover and press, `--t` 220ms for state changes, `--t-slow` 420ms for the dialog and disclosures.

| Effect | Where | Notes |
|---|---|---|
| Hero entrance | `.motion .hero-in` | Opacity, 14px rise and blur. 0.6s with a 50ms stagger. |
| Pipeline token | `[data-pipeline]` | Plays once. Can be replayed with a button or by hovering. |
| Scroll reveals | `[data-reveal]`, `[data-reveal-group]` | IntersectionObserver. Armed only below the fold. |
| Count-up metrics | `[data-count]` | easeOutExpo. Screen readers get the final values in sr-only text. |
| Timeline draw | `.is-drawn` | Rail scales in when the section enters view. |
| Disclosures | `::details-content` + `interpolate-size` | Height and opacity. |
| Dialog | `@keyframes` in and out, `.is-closing` | TOC marker follows the active section. |
| Theme switch | View Transitions | Circular reveal from the toggle. |
| Spotlight | `--mx` / `--my` on cards | Pointer only. |
| Nav | Sliding indicator, scroll progress bar | |
| Toast | Copy email | `role=status`. |
| Status pulse | `.pulse` | Runs 3 times and then stops. No infinite decorative loops. |

**Reduced motion:** the inline head script adds `html.motion` only when `prefers-reduced-motion` is not `reduce`. All entrance states live under `.motion`, so without it everything renders in its final state. Counters show final values and the pipeline replay button is hidden.

## Accessibility floor

WCAG 2.1 AA, with a visible `:focus-visible` ring in the accent colour. Decorative SVGs carry `aria-hidden`. Every control has a real label. The dialog uses native `<dialog>` with `overscroll-behavior: contain`.
