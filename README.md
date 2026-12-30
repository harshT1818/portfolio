# Harsh Thaker — Product portfolio

A static portfolio built around three case studies: AI survey cleaning, Focused Question View and Kitna. HTML, CSS and JavaScript, with no framework, build step or dependencies.

## Features

- Three case studies, each at its own address under `/work/`
- A shorter case study for LifeProve, linked from More Projects
- A branching survey walkthrough with skip logic, saved answers, per-question timing and validation
- An AI Product Decision Lab at `/lab/`, using 60 made-up survey answers
- Ship It, a product management simulator, at `/simulator/`
- Light and dark themes, reduced-motion support, and keyboard access throughout

## Local preview

With Node.js installed, open a terminal in this repository and run:

```powershell
npm run dev
```

Open **http://127.0.0.1:5173**. Keep the terminal running; refresh the page after edits. Press Ctrl+C to stop. No `npm install` is needed: the preview server uses Node's built-in modules only.

Use this server rather than opening the HTML files directly: pages link to each other with addresses like `/work/kitna/`, which need a server.

## Checks

```powershell
npm run check
```

It takes about a second and checks script syntax, internal links and anchors, duplicate ids, leftover placeholder text, and the rules behind the lab and the survey walkthrough.

## Deploy to Vercel

1. In Vercel, select **Add New → Project** and import `harshT1818/portfolio`.
2. Keep **Root Directory** at the repository root.
3. Confirm these settings, supplied by `vercel.json`:

| Setting | Value |
| --- | --- |
| Framework Preset | Other |
| Output Directory | `dist` |
| Build Command | Empty |
| Install Command | Empty |
| Environment variables | None required |

4. Click **Deploy**. Push updates to the connected production branch to deploy subsequent changes.

Alternatively, run `npx vercel@latest` from the repository root for a preview deployment, then `npx vercel@latest --prod` for production. Choose the intended account and project when prompted.

[Vercel configuration documentation](https://vercel.com/docs/project-configuration/vercel-json)

## Editing

```text
dist/
  index.html      Home page. Secondary projects and notes are <template>s near the end
  styles.css      Shared design: tokens, components, home sections
  site.js         Shared behaviour: theme, menu, toast, reveals, contents list
  app.js          Home page only: pipeline, dialog, contact form
  interact.*      Cursor and hover layer. The site works without it
  icons.svg       Every icon, used as /icons.svg#name
  work/           Case studies: one folder each, sharing work.css
    focused-question-view/survey-model.js   Survey questions and rules
    focused-question-view/walkthrough.js    Draws the walkthrough
  lab/            Decision Lab: lab-model.js (data and sums), lab.js (interface)
  simulator/      Ship It
scripts/          Local server and checks
```

To change a case study, edit its `index.html`. The header and footer are repeated in each page under `work/` and `lab/`, so change them in every one, and in the home page. To add one, copy an existing folder, then add it to the home page and the "Next case study" links.

Add figures only with their reporting period and what they do and don't show.

Google Fonts supplies the display fonts, with system fallbacks. Theme preference is stored in the visitor's browser. Walkthrough answers and lab settings are never stored or sent. The site has no backend or analytics.

## Contact form

The contact section carries a form requiring name, email, and message. All three are mandatory and
are validated in the browser: on blur, again on input once a field has been flagged, and on submit,
which focuses the first invalid field. Errors are announced through `aria-describedby`, and a
`role="status"` region reports the outcome.

There is no server receiving submissions. By default the form opens the visitor's mail client with
a pre-filled `mailto:`, and the form says so before and after. A Copy Message button appears in case no app opens. To receive submissions
directly, set one constant in `dist/app.js`:

```js
const CONTACT_ENDPOINT = 'https://formspree.io/f/xxxxxxx';
```

Any endpoint accepting a JSON `POST` of `{name, email, message}` works, such as Formspree,
Web3Forms, or a serverless function. The form's wording switches to a normal send by itself. The submit button disables while the
request is in flight, success clears the form, and a failure keeps what the visitor typed and
points them at the email address.

An off-screen `cf-note` field acts as a honeypot. It is `aria-hidden` and removed from the tab
order, and its name avoids the standard autofill tokens so browsers will not populate it and cause
real messages to be dropped.
