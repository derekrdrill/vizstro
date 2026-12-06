# `@vizstro/docs`

Fumadocs documentation site for Vizstro. **Private** — not published to npm.

## Local

From the repo root:

```bash
pnpm docs:dev
pnpm docs:build
```

## Vercel

Create a project with **Root Directory** set to `docs/`. `vercel.json` builds only the docs app; `/demo` is the committed static Diffany export (Vercel cannot run engine-foh’s Next 15 `next build` alongside docs’ Next 16).
