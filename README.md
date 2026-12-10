# ASC

Atlas of Supply Chains (ASC) is a supply chain collaboration demo where companies verify their identifiers (LEI, DID, GLN, vLEI), connect with suppliers and customers, and request, submit, and review data from their partners.

## Requirements

- Node.js `^22.22.2`, `^24.15.0`, or `>=26.0.0`, as `engines` in [`package.json`](package.json) declares. The tested version is in [`.nvmrc`](.nvmrc).
- npm, the version bundled with Node.js (the lockfile needs npm 7 or later)

## Quick Start

Install dependencies and start the development server:

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. If demo auto-fill or sample accounts are enabled in the demo configuration, follow the on-screen sign-in or sign-up defaults to explore.

## Build and Run

```sh
npm ci
npm run build
npm run start
```

By default, `npm run start` listens on port `3000` (for example, `npm run start -- --port 8080` to use another port). Because API routes run on the server, a static export (`output: 'export'`) is not supported.

## Verification

Run type checking, linting, and production build checks before submitting changes:

```sh
npm run typecheck
npm run lint
npm run build
```

## Configuration & Data Behavior

- **Environment variables:** None required for standalone demo mode.
- **Mock API & sample data:** Route handlers serve mock responses backed by JSON sample files (`public/mock-db/` or equivalent). Timestamps may advance relative to dataset metadata so sample records stay realistic.
- **In-memory state:** Mutations (such as sessions, accounts, messages, invites, or records) are kept in server memory rather than written back to disk. Restarting the server resets state to the sample dataset.
- **Public & multi-instance notes:** Files under `public/` are publicly accessible—do not place secrets or sensitive data there. In multi-instance or scale-to-zero deployments, each instance maintains its own in-memory state.
- **Refreshing sample data:** Update the sample JSON files and bump the seed version constant (e.g., `SEED_VERSION`) if a running dev server needs to reload updated fixtures.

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

## Project Structure

- `src/app/` — Routes, layouts, and server route handlers (`/api/*`)
- `src/component/<domain>/` — Feature-specific UI components and styles
- `src/api/`, `src/query/`, `src/schema/` — API clients, data-fetching hooks, and validation schemas
- `src/constants/`, `src/store/`, `src/hooks/`, `src/lib/` — Constants, client state, hooks, and shared utilities
- `src/layout/` & `src/shared/` — App shell and cross-feature reusable components/utilities
- `src/mocks/` — Mock API handlers and in-memory state store

## Source comments

- Use English [TSDoc](https://tsdoc.org/) for public contracts that need explanation. Document constraints, defaults, and side effects that callers cannot learn from the signature.
- Use `@param name - description`, `@returns`, and `@throws` when those details matter. Put mock limitations and framework rationale under `@remarks`. Use fenced `ts` or `tsx` examples under `@example` when they show a useful calling pattern.
- Omit comments on self-explanatory re-exports, constants, types, and UI wrappers. Keep inline comments short and explain the reason for non-obvious code. Remove commented-out code and keep `TODO:` entries actionable.

## License

This project is licensed under the [MIT License](LICENSE).


