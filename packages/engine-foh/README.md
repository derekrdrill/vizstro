# `@vizstro/engine-foh`

Static Diffany report UI for [Vizstro](https://github.com/derekrdrill/vizstro) (**Diffany the Expo**).

Consumed via `@vizstro/cli`. Docs: **[root README](https://github.com/derekrdrill/vizstro#readme)**.

## Storybook + visual regression

```bash
pnpm --filter @vizstro/engine-foh storybook          # component stories
pnpm --filter @vizstro/engine-foh build-storybook    # static build → storybook-static/
pnpm --filter @vizstro/engine-foh viz:sync           # capture / sync baselines
pnpm --filter @vizstro/engine-foh viz:diff           # diff against baselines
pnpm --filter @vizstro/engine-foh viz:report         # open Diffany report
```

`vizstro.config.json` in this package points at `./storybook-static/index.json` so Vizstro can dogfood its own Storybook.
