# Vizstro

> The visual testing bistro 👨‍🍳

Local-first visual regression testing for **Storybook**. Sync baselines from a git ref, diff your branch, open an interactive report — without giving up control of your kitchen.

Built by **Chef Vizcenzo**, **Sous Tess**, and **Diffany the Expo**.

## Prerequisites

- Node.js **≥ 18**
- A Storybook project with a **`storybook:build`** script (e.g. `storybook build`)
- Git (for `viz sync`)
- Playwright browsers available to the project (`npx playwright install` once if needed)

## Install

**Project (recommended for teams / CI):**

```bash
npm install -D @vizstro/cli
# yarn add -D @vizstro/cli
# pnpm add -D @vizstro/cli
```

Then use `npx viz …` / `yarn viz …` / `pnpm exec viz …`, or add scripts:

```json
{
  "scripts": {
    "viz:sync": "viz sync",
    "viz:diff": "viz diff",
    "viz:report": "viz report"
  }
}
```

**Global (bare `viz` anywhere):**

```bash
npm install -g @vizstro/cli
# pnpm add -g @vizstro/cli
viz --help
```

> After a new release, reinstall at the new version (`@vizstro/cli@x.y.z` or `@latest`). Registries do **not** overwrite an existing version — republishing the same number won’t update consumers.

## Quick start

```bash
viz init                 # vizstro.config.json + .gitignore entries
viz sync                 # baselines from baselineRef (default: main)
viz diff                 # compare current branch vs baselines
viz report               # open the interactive Diffany report
```

First-time / no baselines on the remote yet:

```bash
# On your baseline branch (e.g. main): generate baselines from the current checkout,
# then commit & push vizstro/baselines/. Feature branches run viz sync + viz diff.
viz sync
```

## Workflow

| Step             | When                                   | What it does                                                                               |
| ---------------- | -------------------------------------- | ------------------------------------------------------------------------------------------ |
| **`viz sync`**   | Start of a feature / in CI before diff | Pulls baselines from `baselineRef` (or generates them from that ref if none are committed) |
| **`viz diff`**   | On your feature branch                 | Builds Storybook for **this** checkout, screenshots stories, compares to baselines         |
| **`viz report`** | After a diff with failures             | Serves the static Diffany UI for expected / actual / diff review                           |

Typical loop: `sync` → change UI → `diff` → `report` → fix, or land the change and let the next `sync` pick up the updated baseline from `baselineRef`.

## Commands

```text
viz init
viz sync [--branch <ref>]     # override config baselineRef for this run
viz diff                      # compare current branch vs baselines
viz report
```

### Environment

| Variable          | Effect                                                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------- |
| `DEBUG_VIZSTRO=1` | Stream raw Storybook / Playwright logs (default CLI is staged + quiet; dumps detail on failure) |

## Configuration

`viz init` writes `vizstro.config.json`:

```json
{
  "baselineRef": "main",
  "bistroMode": true,
  "storybook": {
    "indexPath": "./storybook-static/index.json",
    "port": 6006
  }
}
```

| Field                 | Meaning                                                             |
| --------------------- | ------------------------------------------------------------------- |
| `baselineRef`         | Git branch/ref `viz sync` uses (e.g. `main`, `release/1.x`)         |
| `bistroMode`          | Character-flavored CLI copy (`true` by default)                     |
| `storybook.indexPath` | Path to Storybook’s `index.json` after `storybook:build`            |
| `storybook.port`      | Local port used while serving the static Storybook for capture/diff |

Baselines live under `./vizstro/baselines` (fixed path — not configurable).

### Baselines in git (or not)

`viz init` appends:

```gitignore
vizstro/
vizstro.visual.test.js
vizstro.reporter.cjs
playwright.config.vizstro.js
```

That ignores the whole `vizstro/` tree — including baselines. Pick a mode:

| Mode                                     | What you do                                                                             | Pros                                                                   | Cons                                                            |
| ---------------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------- |
| **Commit baselines** (simple day-to-day) | Stop ignoring baselines (see below), commit `vizstro/baselines` on your baseline branch | Fast `viz sync` (git checkout); easy to review baseline updates in PRs | Extra binary assets in the repo                                 |
| **Don’t commit**                         | Leave `vizstro/` ignored                                                                | Smaller repo; no PNG noise in git                                      | Every `viz sync` rebuilds baselines from `baselineRef` (slower) |

**Commit baselines — simplest fix:** remove the `vizstro/` line from `.gitignore`, then ignore only local junk:

```gitignore
# Vizstro — keep baselines tracked; ignore local output + ephemeral runners
vizstro/test-results/
vizstro.visual.test.js
vizstro.reporter.cjs
playwright.config.vizstro.js
```

**Or** keep `vizstro/` and un-ignore baselines:

```gitignore
vizstro/
!vizstro/baselines/
!vizstro/baselines/**
```

Either way, commit baselines on `baselineRef` (e.g. `main`). Feature branches run `viz sync` then `viz diff`.

This isn’t a `vizstro.config.json` setting — it’s just `.gitignore` + whether you commit the folder. Sync already handles both: checkout if present, otherwise generate from the ref.

## CI (sketch)

No hosted Vizstro infra required for the basic loop:

1. Checkout the PR
2. `viz sync` (baselines from `baselineRef`)
3. `viz diff`
4. Upload `vizstro/` report output (or your report dir) as a workflow artifact; link it from the PR

Ephemeral hosted preview URLs are optional later — the report is static HTML.

## Packages

| Package               | Role                            |
| --------------------- | ------------------------------- |
| `@vizstro/cli`        | `viz` binary                    |
| `@vizstro/core`       | Config + init (Chef Vizcenzo)   |
| `@vizstro/engine-boh` | Sync, capture, diff (Sous Tess) |
| `@vizstro/engine-foh` | Diffany report UI               |
| `@vizstro/shared`     | Types, constants, shared utils  |

Install **`@vizstro/cli`** only as a consumer — it pulls the rest in.

## Development (this repo)

pnpm workspace monorepo:

```bash
pnpm install
pnpm build
pnpm test
pnpm test:coverage       # text + HTML/LCOV under coverage/
pnpm publish:packages    # after bumping versions
```

`engine-foh` ships Storybook for the Diffany UI. After `pnpm --filter @vizstro/engine-foh build-storybook`, run `viz:sync` / `viz:diff` / `viz:report` in that package to visually regress its own stories (see [`packages/engine-foh/README.md`](packages/engine-foh/README.md)).

Local CLI against another project without publishing:

```bash
pnpm build
cd packages/cli && pnpm link --global
# … in the other project: viz diff
pnpm uninstall --global @vizstro/cli   # when done
```

## License

MIT
