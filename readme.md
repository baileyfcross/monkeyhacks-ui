# MonkeyHacks

Counter-Strike 2 tools and mini games, live at [www.monkeyhacks.com](https://www.monkeyhacks.com).
Built with Vue 3, TypeScript and Vite, and hosted on Azure Static Web Apps.

## Development

Requires Node 20.19+ or 22.12+.

```sh
npm install
npm run dev      # Local site, including /api/prices
npm test         # Unit tests
npm run lint     # Lint and auto-fix
npm run build    # Type-check and build to dist/
```

## Layout

| Path                | Contents                                                     |
| ------------------- | ------------------------------------------------------------ |
| `src/views`         | One component per page                                       |
| `src/components`    | Shared components                                            |
| `src/games`         | Game rules, separate from the UI                             |
| `src/scene`         | 3D Mission Control scene on the home page                    |
| `src/assets/styles` | Shared theme, panels, buttons and form fields                |
| `src/utils`         | Skin price helpers and saved browser settings                |
| `api/prices`        | Azure Function that fetches Skinport prices and finds deals  |
| `public`            | Static files, including the Azure routing config and sitemap |

## Adding a page

1. Add the route in `src/router/index.ts` and a card in `src/data/games.ts`.
2. Add the path to `public/staticwebapp.config.json` and `public/sitemap.xml`.
   Azure returns a 404 for any path missing from its config, and a test checks both files.

## Deployment

Pushing to `production` deploys the site through GitHub Actions.
