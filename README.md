# pranshtiwari.com

Source for [pranshtiwari.com](https://pranshtiwari.com), the personal site of Pransh Tiwari: a one-page resume that prints cleanly on two A4 pages and follows the device's light or dark mode. Its PDF resume is on [`/resume`](https://pranshtiwari.com/resume), served from Google Drive. It opens a command menu with ⌘J / Ctrl+J, and is also served as plain text (`curl pranshtiwari.com`) and markdown ([`/index.md`](https://pranshtiwari.com/index.md)). There's a small game on [`/play`](https://pranshtiwari.com/play): an endless runner through a developer's day and on-call night.

## Quick start

Requires Node 22.15+ and pnpm.

```sh
pnpm install
pnpm dev                                                  # http://localhost:3000
pnpm check && pnpm typecheck && pnpm build && pnpm verify # lint, types, build, checks
```

## Editing content

All content lives in [`src/data/resume-data.ts`](src/data/resume-data.ts), typed by [`src/lib/types.ts`](src/lib/types.ts). Edit it and every version of the site follows: the page, the text, the markdown and the social card. A section shows only when its list has entries, so `projects: []` keeps Projects hidden.

- Bullets take an optional bold `lead` and a `text`; write links inline as `[label](https://url)`.
- A company with several roles lists them newest first under `roles`.
- The photo is `src/data/avatar.png`, a transparent cutout that sits on the light or dark page. Strip its metadata before committing; `pnpm verify` fails otherwise.

[`AGENTS.md`](AGENTS.md) walks through other changes (colours, fonts, adding a section, the game's obstacles and difficulty) and how the code fits together. It's written for coding agents and works as a maintainer's guide for anyone.

## Checks and deployment

`pnpm verify` starts the built site and checks what it serves: headings and sections, links, metadata, accessibility, the text and markdown versions, dark mode, the photo, the game's rules (played out on its engine), and that no phone number appears anywhere. The checks live in [`scripts/verify/checks/`](scripts/verify/checks), grouped by topic.

Pushes to `main` deploy to Vercel; pull requests get a preview. Vercel runs `pnpm build && pnpm verify` (see [`vercel.json`](vercel.json)), so a change that fails a check doesn't replace the live site. GitHub CI runs the same checks on every pull request.

## Credits

Built on [Minimalist CV](https://github.com/BartoszJarocki/cv) by Bartosz Jarocki (MIT). See [LICENSE](LICENSE).
