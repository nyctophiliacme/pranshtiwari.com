# Working on pranshtiwari.com

A one-page resume site (Next.js 16, React 19, Tailwind 3, TypeScript), deployed on Vercel. Everything on it comes from one data file. Every other file decides how that data looks in one of four forms: the web page, plain text for `curl`, markdown, and the social card. A small game lives on `/play`, linked from a card at the end of the resume and from the command menu. `/resume` serves the owner's PDF resume from Google Drive.

Read this file before changing anything. The README covers the same ground in brief.

## Rules

1. **Content comes from the owner's resume.** Change wording, numbers or dates only to match what the owner gave you. Never invent or "improve" claims.
2. **No phone number anywhere**: not on the site, not in tracked files, not in commit messages. `pnpm verify` fails on a phone number in any output, and on a run of 8 or more digits in a tracked file. Exceptions are the lockfile, binaries, icon paths and one allowlisted public ID; GitHub CI runs this check. The one deliberate exception is the PDF on `/resume`: it comes from the owner's Google Drive, carries the phone number by the owner's choice, and is never committed.
3. **Write the check first.** A change in behaviour comes with a check in `scripts/verify/checks/` that fails before the change and passes after it. Run it and watch it fail.
4. **Every check passes before you hand off.** Run `pnpm check && pnpm typecheck && pnpm build && pnpm verify`. Vercel runs `pnpm verify` too, and a failing check blocks the deploy.
5. **One change per pull request**, branched from `main`. Open it as a draft; the owner reviews and merges.
6. **Keep it small.** Don't add dependencies, config or abstractions the change doesn't need. A helper earns its place when two or more files use it.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Dev server on http://localhost:3000 |
| `pnpm check` | Biome lint and format check on `src/` and `scripts/` (`pnpm check:fix` repairs) |
| `pnpm typecheck` | TypeScript, without a full build |
| `pnpm build` | Production build |
| `pnpm verify` | Starts the built site and runs every check against it. Needs `pnpm build` first and Node 22.15+ |
| `pnpm balance` | Plays the game with simulated players and prints how far they get. Run it after changing the game's difficulty |

## How it fits together

```
src/data/resume-data.ts   the content (typed by src/lib/types.ts)
        │
        ├─► src/app/page.tsx + src/app/components/*   the web page (one component per section)
        │
        ├─► src/lib/document.ts   the same content as format-neutral blocks
        │        ├─► src/lib/text.ts       → /index.txt  (80-column text with ANSI styles)
        │        └─► src/lib/markdown.ts   → /index.md, /llms.txt
        │
        ├─► src/app/opengraph-image.tsx, src/app/icon.tsx   social card and favicon (drawn at build time)
        ├─► src/app/photo.png/route.tsx   the photo on a dark tile, Google's preferred thumbnail
        ├─► src/lib/structured-data.ts   JSON-LD for search engines (names /photo.png as the page image)
        └─► src/app/resume/route.ts   /resume: the PDF from the Drive link in `resumePdf`

src/app/play/   the game, "A Day in the Life of a Developer"
        ├─ engine/config.ts    every tuning number: times, speeds, spacing, coffee
        ├─ engine/hazards.ts   the obstacle labels, by time of day
        ├─ engine/kinds.ts     each kind of obstacle: its size and height
        ├─ engine/engine.ts    the rules: a run is plain data, step() moves it on
        ├─ draw.ts             paints a run on the canvas, one painter per kind
        ├─ sprites.ts          the runner as pixel maps
        └─ game.tsx, page.tsx  the React shell (input, loop, end screens) and the page
```

- `next.config.js` serves `/index.txt` to `curl` and `/index.md` to requests that send `Accept: text/markdown`.
- `src/lib/resume.ts` holds the shared helpers: which sections show, the current role, contact links and URL display. It is server-only. `src/lib/dates.ts` formats date ranges for every version.
- `src/components/` holds the parts the sections share. `src/components/ui/` has the small building blocks (`ExternalLink`, `EntryLogo`, `TagList`, `DateRange`, `Section`).
- Sections whose lists are empty disappear everywhere: the page, text, markdown and headings. `SECTION_TITLES` at the bottom of the data file sets their order and names.
- A few checks need data to exercise a feature: a company with several roles, an inline link, a bold lead-in, a skills list, and an entry without a link. If you remove the last such entry, the check says so. Update the check rather than adding fake data.

### Theme

- **Colours:** the palette lives in `src/app/globals.css` as OKLCH values. `tailwind.config.js` maps it to class names such as `bg-background`, `text-body` and `text-muted-foreground`. Use those classes; never hard-code colours in components.
- **Dark mode:** it follows the device until the visitor toggles it. The choice is stored in `localStorage`, and `src/lib/theme.ts` applies it before the first paint. Dark styles are screen-only, so print is always light.
- **Fonts:** Inter for the name and headings (`font-sans`), Geist Mono for everything else.

### The game (`/play`)

- **What it is:** an original endless runner, from 09:00 to the 08:00 on-call handover, about 2⅓ minutes.
  - The day shift ends at 18:00 with a banner while the run carries on. On call is faster and denser.
  - There is one INCIDENT at 04:00. A coffee on the road is a spare life.
  - At 08:00 the road clears and the runner runs on briefly before the win screen invites a screenshot.
- **How it's split:** the engine (`src/app/play/engine/`) knows nothing of the DOM.
  - A run is plain data. `step(run, dt, world)` moves it on, and `draw.ts` paints it.
  - `game.tsx` only wires the two to the canvas, the keyboard and touch, and shows the end screens.
  - Because the engine is plain data, the checks play whole runs in Node, and `pnpm balance` copies a run with `structuredClone` to look ahead.
- **Fairness is built in:** a new obstacle waits until the road behind the last one is a full jump plus `landingRoom` long, so there is always time to land and jump again. A check plays twelve seeded runs to hold that, and that no label repeats.
- **Input:** keys, clicks and taps all act on press. During a run the whole page takes touch, except links and buttons, and is locked against scrolling, zoom and text selection; mouse and pen play on the canvas only. A downward swipe ducks: it starts as a tap, which jumps, so ducking within `duckCancelsJump` of take-off cancels the jump. Jump keys and taps don't restart for a moment after a crash, so the end screen is seen.
- **Out of search:** `/play` is `noindex` and isn't in the sitemap. A card at the end of the resume (`src/app/components/game-card.tsx`), with the runner drawn from the game's own sprite, invites readers to play. The text and markdown versions leave it out.

## Common changes

**Edit content.** Change `src/data/resume-data.ts` and nothing else.
- A bullet has an optional bold `lead` and a `text`. Write links inline as `[label](https://url)`.
- A company with several roles lists them newest first under `roles`, and `end: null` marks the current one.
- A role's `team` shows beside its title and stays out of the page title.

**Update the PDF resume.** Upload a new version of the same file on Google Drive; the share link stays the same.
- `/resume` fetches it from Drive, and Vercel's CDN keeps a copy for an hour, so the new version shows within about an hour. No deploy.
- It opens in the browser as `Pransh_Tiwari_Resume.pdf`, is kept out of search, and the command menu's "Download resume (PDF)" opens it.
- If Drive can't be reached, `/resume` sends the visitor to the Drive link instead. To use a different file, change `resumePdf` in the data file.

**Add a blog post or project.** Add an entry to `blog` or `projects`. The section appears once its list is non-empty.

**Add or change a logo.** Companies, projects and schools show a 24px logo before their name, on the web page only.
1. Save it as a square PNG, 96px, in `src/data/logos/`, with its metadata stripped; the check reads the PNG chunks and fails on EXIF or text, and on sizes outside 72–128px.
2. Import it in `src/data/resume-data.ts` and set the entry's `logo`. A file nothing imports fails the check too.
3. Use the brand's own square icon, unaltered. LinkedIn's company-page logos are a good source.

**Replace the photo.**
1. Save the new photo as `src/data/avatar.png`: a transparent PNG cutout, about 800px square, with the head near the top.
2. Strip its metadata; the check reads the PNG chunks and fails on EXIF or text.
3. `src/app/components/header.tsx` sets the circle and how the cutout sits in it. `src/app/opengraph-image.tsx` does the same for the social card. `src/app/photo.png/route.tsx` puts it on a dark tile for search results, since Google fills transparency with white.

**Change a colour.** Edit the value in `src/app/globals.css`. Dark values appear twice there (device setting and visitor's choice); change both, which a check enforces. `src/lib/palette.ts` has hex copies of `bg`, `wash`, `ink`, `body` and the dark `bg` and `wash`, used for the browser bar, the social card (including the photo circle), the favicon and the search thumbnail. Update the copy whenever its colour changes.

**Change the heading font.** Inter is named in six files; change them together:
1. The `next/font` import and its CSS variable in `src/app/layout.tsx`.
2. `fontFamily.sans` in `tailwind.config.js`.
3. `src/lib/og-fonts.ts`: the font name and the WOFF files it reads. Add the font's `@fontsource` package, since the image renderer (Satori) can't read WOFF2.
4. `fontFamily` in `src/app/icon.tsx` and `src/app/opengraph-image.tsx`.
5. The check "the name and headings use Inter, and Geist Sans is gone" in `scripts/verify/checks/look.mjs`. Change it first, so it fails until the swap is done.

**Add a section.**
1. Add its list to `ResumeData` in `src/lib/types.ts`, and its title to `SECTION_TITLES`.
2. Write a component in `src/app/components/`, and add it to the `content` map in `src/app/page.tsx`.
3. Add its blocks to the `sections` map in `src/lib/document.ts`.
4. TypeScript flags each place you miss, because both maps are typed `Record<SectionKey, …>`.

**Add or change an obstacle.** Edit the label lists in `src/app/play/engine/hazards.ts`. Each phase's lists take over at its `from` time.
- Labels must be unique, ignoring case.
- A check fails if a phase has too few labels to last its stretch of the day without repeats.

**Tune the difficulty.** Change `src/app/play/engine/config.ts`, then run `pnpm balance`.
- `SHIFTS` holds speed, obstacle gaps, landing room and coffee timing for the day shift and on call.
- `landingRoom` is the strongest lever: 0.01s on call moves the share of sharp players who reach 08:00 by several points.
- Aim for most players getting past 15:00, and 08:00 staying rare: about one sharp player in ten.

**Add a kind of obstacle.**
1. Add it to `ObstacleKind` in `src/app/play/engine/kinds.ts`, with its size and `lift` in `KINDS`.
2. Add how it looks to `PAINTERS` in `src/app/play/draw.ts`. TypeScript flags the missing entry, because both tables are typed `Record`.
3. Give it labels in `hazards.ts`.

**Change the game's words.**
- The page text is in `src/app/play/page.tsx`.
- The start and end screens are in `src/app/play/game.tsx`.
- The 18:00 banner is in `draw.ts`.
- Times come from `TIMELINE` in `config.ts`, so moving the handover moves the copy with it.

**Add a contact link.** Add it to `contact.social`. A new icon type also needs a `SocialIcon` entry in `src/lib/types.ts` and an icon in `ICON_MAP` (`src/app/components/header.tsx`).

## Checks (`pnpm verify`)

`scripts/verify/site.mjs` loads the data straight from `src/` and starts `next start` on a free port. It fetches the page, the text and markdown versions, robots and sitemap, and the stylesheets. Each file in `scripts/verify/checks/` then exports `[name, check]` pairs:

| File | Covers |
| --- | --- |
| `page.mjs` | HTML structure, metadata, JSON-LD, accessibility |
| `content.mjs` | every entry, link and skill shows up, in order, in the page, text and markdown |
| `formats.mjs` | the text and markdown versions, and the inline-link parser |
| `look.mjs` | fonts, sizes, colours, dark mode, motion |
| `photo.mjs` | the cutout, its metadata, sharpness, and the logos' files |
| `game.mjs` | `/play`, its links from the resume and command menu, and the rules of a run, played on the engine |
| `resume.mjs` | `/resume` serves the PDF from Drive, and the command menu opens it (skipped when Drive can't be reached) |
| `repo.mjs` | no phone number, no template leftovers, package and docs (these docs included) |

A check returns nothing when it passes, a string saying what's wrong when it fails, or `{ skip: reason }` when it can't run (Vercel builds have no git history; GitHub CI runs those checks). Put a new check in the group it belongs to and name it as a statement of what's true: "the photo is served sharp on high-density screens".

Check what the built site **serves**, never files under `.next/`. Vercel's build adapter moves those, so a check that reads them passes locally and breaks the deploy.

## Deploying

- Pushes to `main` deploy to production on Vercel. Pull requests get a preview URL, which needs a Vercel login to open.
- Vercel runs `pnpm build && pnpm verify` (see `vercel.json`), so a failing check blocks the deploy. The few checks that need git history skip there and run in GitHub CI.
- GitHub CI (`.github/workflows/ci.yml`) runs `pnpm check`, `pnpm build` and `pnpm verify` on every pull request.
- DNS is on Cloudflare. The apex domain is primary; `www` redirects to it.

## Gotchas

- **Print:** the page prints to two A4 pages. Elements with `print:` classes control that layout; after layout changes, check the print preview.
- **Text version:** keep it within 80 columns; a check fails on longer lines.
- **Markdown version:** `markdown.ts` escapes text, so put links in the data as `[label](url)`, never as raw markdown elsewhere.
- **Files the checks load directly:** plain Node imports `src/data/resume-data.ts`, `src/lib/inline.ts`, everything in `src/app/play/engine/`, and `src/app/play/sprites.ts`. `scripts/load-typescript.mjs` lets it strip the TypeScript types and resolve relative imports without `.ts`, but Node knows nothing of the `@/` alias.
  - In those files, import from `@/` only with `import type`.
  - Use only TypeScript that Node can strip: no `enum`, no `namespace`.
  - Otherwise `pnpm verify`, and with it the deploy, fails.
- **Images:** `next.config.js` allows only image quality 90. Using another quality needs an entry there.
- **Template history:** this started from the Minimalist CV template. A check fails if template names or content come back.
