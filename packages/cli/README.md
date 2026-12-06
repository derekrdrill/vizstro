# `@vizstro/cli`

CLI for [Vizstro](https://github.com/derekrdrill/vizstro) — local-first Storybook visual regression testing. Consumers install **this package only**. Same `viz` binary on a laptop and in CI; there is no Vizstro cloud.

```bash
npm install -D @vizstro/cli
# yarn add -D @vizstro/cli
# pnpm add -D @vizstro/cli

# or globally: npm i -g @vizstro/cli  |  pnpm add -g @vizstro/cli

npx viz init && npx viz sync && npx viz diff && npx viz report
```

Full usage, config, and workflow: **[root README](https://github.com/derekrdrill/vizstro#readme)**.
