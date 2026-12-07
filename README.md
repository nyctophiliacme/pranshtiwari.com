# pranshtiwari.com

Source for [pranshtiwari.com](https://pranshtiwari.com), the personal site of Pransh Tiwari: a one-page resume that prints cleanly, opens a command menu with ⌘J / Ctrl+J, and is also served as plain text (`curl pranshtiwari.com`) and markdown ([`/index.md`](https://pranshtiwari.com/index.md)).

## Editing content

All content lives in [`src/data/resume-data.ts`](src/data/resume-data.ts). Each section shows only when it has entries, so `projects: []` keeps Projects hidden.

- Bullets take an optional bold `lead` and a `text`; write links inline as `[label](https://url)`.
- A company with several roles lists them newest first under `roles`.
- The photo is `src/data/avatar.png`, a cutout with a transparent background so it sits on the light or dark page. Strip camera metadata before committing; `pnpm verify` fails otherwise.

## Development

Requires Node 22.15+ and pnpm.

```sh
pnpm install
pnpm dev                                  # http://localhost:3000
pnpm check && pnpm build && pnpm verify   # what CI runs
```

`pnpm verify` starts the built site and checks the page, text, and markdown it serves: headings and sections, links, metadata, accessibility rules, and that no phone number appears anywhere.

## Deployment

Pushes to `main` deploy to Vercel; pull requests get a preview URL. Vercel runs `pnpm build && pnpm verify` (see [`vercel.json`](vercel.json)), so a change that fails any check never replaces the live site.

## Credits

Built on [Minimalist CV](https://github.com/BartoszJarocki/cv) by Bartosz Jarocki (MIT). See [LICENSE](LICENSE).
