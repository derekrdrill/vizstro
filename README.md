# Vizstro

> The visual testing bistro 👨‍🍳

Vizstro is a local-first, flexible, and fast visual regression testing (VRT) tool for developers, with optional cloud-based collaboration. It prioritizes developer control, speed, seamless CI/CD integration, and scalable workflows.

## The Story

Vizstro is more than a tool—it's a bistro founded by a team of passionate professionals who left the corporate world to build something better. Built by **Chef Vizcenzo**, **Sous Tess**, and **Diffany the Expo**, Vizstro empowers developers to own their kitchen and control their results.

## Quick Start

```bash
# Initialize Vizstro in your project
npx viz init

# Sync baselines from main branch
npx viz sync

# Run visual regression tests
npx viz diff

# View interactive report
npx viz report
```

## Development

This is a monorepo built with pnpm workspaces.

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run development mode
pnpm dev
```

## Packages

- `@vizstro/cli` - Command-line interface
- `@vizstro/core` - Configuration and initialization (Chef Vizcenzo)
- `@vizstro/engine-boh` - Computation and baselines (Sous Tess)
- `@vizstro/engine-foh` - Presentation and reports (Diffany the Expo)
- `@vizstro/shared` - Shared utilities and types

## License

MIT
