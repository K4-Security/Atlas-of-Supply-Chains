# ASC

Atlas of Supply Chains (ASC) is a supply chain collaboration demo where companies verify business identifiers (LEI, DID, GLN, vLEI), connect with partners, and request, submit, and review supply chain data.
a from their partners.

## Requirements

- Node.js `^22.22.2`, `^24.15.0`, or `>=26.0.0`, as `engines` in [`package.json`](package.json) declares. The tested version is in [`.nvmrc`](.nvmrc).
- npm, the version bundled with Node.js (the lockfile needs npm 7 or later)

## Quick Start

Install dependencies and start the development server:

```sh
npm ci
npm run dev
```

Open `http://localhost:3000` and use the provided demo options or sample credentials to explore.

## Build and Run

```sh
npm ci
npm run build
npm run start
```

`npm run start` needs `ASC_ALLOW_MOCK=1` to run the standalone demo; otherwise `/api/*` returns `502`. It listens on port `3000` by default (pass `-- --port <port>` to change it). Static export (`output: 'export'`) is not supported because API routes run on the server.

## Verification

Run type checking, linting, and production build checks before submitting changes:

```sh
npm run typecheck
npm run lint
npm run build
```

## Configuration & Data Behavior

- **Environment variables:** None required for standalone demo
  - `ASC_ALLOW_MOCK`: Set to `1` to let a production build (`npm run start`) answer from the built-in mock. Demo servers only: it also enables the demo sign-ins.
- **Data & state:** Standalone mode uses local sample fixtures and keeps runtime changes in memory; restarting the server resets state. Do not place secrets in `public/`, as those files are publicly served.
- **Refreshing sample data:** Edit the sample JSON fixtures and bump the seed version constant (`SEED_VERSION`) to reload changes in a running dev server.

### Exercise mock scenarios

The Next.js `/api/*` route runs MSW handlers on the server. The demo needs no browser service worker or upstream API.

| Scenario | How to reproduce |
| --- | --- |
| Empty company search | Search for a company name absent from `public/mock-db/companies.json`. |
| Identifier verification in progress | Start a check from My Company. The mock schedules completion after roughly one to two seconds and settles the result on a later API request. |
| Failed DID verification | Save `did:example:fail` under My Company and start verification. The mock reports `DID_NOT_RESOLVED` once the check settles. |
| Invalid vLEI credential | Submit an invalid credential to the vLEI precheck. The mock waits 500 ms and validates the shape and any supplied LEI locally. |
| Failed data-reference check | Save a draft link containing `404` or `dead` to see the unreachable-link reason. The mock settles the draft after about 800 ms without fetching the link. |

To build a different scenario, edit the relevant JSON tables in `public/mock-db/` and restart the server or increment `SEED_VERSION`. Keep referenced IDs in sync when changing fixture rows across tables. Reloading fixtures resets in-memory edits and sessions.

## Source Comments

- Write English [TSDoc](https://tsdoc.org/) for public contracts, documenting non-obvious constraints, defaults, and side effects (`@param`, `@returns`, `@throws`, `@remarks`, and `@example` as needed).

## License

This project is licensed under the [MIT License](LICENSE).