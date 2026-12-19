# Contributing

## Delivery Defaults

This repository now treats TDD, DDD, and BDD as working defaults rather than
optional slogans.

## TDD

- For behavior changes and bug fixes, prefer red-green-refactor.
- Start with the smallest failing unit, integration, or behavior test that
  proves the requirement.
- If you intentionally skip test-first for a task, explain why in the PR or
  change summary.

## DDD

- Preserve bounded contexts and domain language.
- Backend flows should keep domain, application, and infrastructure concerns
  separate when the slice has real business behavior.
- The contact, chat, and portfolio flows are the reference bounded contexts in this repo:
  `domain` objects, application services, ports, and adapters.

## BDD

- User-visible backend behavior belongs in executable scenarios.
- Gherkin features live in `backend/features/**/*.feature`.
- Step definitions live in `backend/features/step-definitions/**/*.ts`.
- Run them with `corepack pnpm -F backend test:bdd`.
- Contact and chat are the baseline examples; new user-visible backend flows
  should extend that coverage pattern.

## Required Checks

Install dependencies with `corepack pnpm install --frozen-lockfile` and install the
Playwright browser for frontend E2E with `corepack pnpm -F frontend exec playwright install chromium`.

```bash
./.codex/check quick
./.codex/check plan --base origin/dev
./.codex/check changed --base origin/dev
./.codex/check full
```

`quick` runs the workflow and ADR checks, lint and types. `plan` shows the changed
files, selected tests, images and local commands. `changed` uses that plan to add
backend BDD and integration tests or frontend Playwright. Use the `backend` and
`frontend` presets to explicitly run the corresponding unit and end-to-end
suites. `full` runs `./.codex/verify`, including builds and both test suites.
The `check:quick` and `check:changed` pnpm scripts are aliases. The default
comparison is local `origin/main`. Use `origin/dev` for feature PRs based on `dev`.

## Pull Requests

- Keep changes scoped and explain public contract changes.
- Update docs when setup, architecture, or behavior changed.
- If you changed user-visible behavior, update or add the matching BDD
  scenario.

## PR impact and timing

The reusable impact plan classifies backend, frontend and Prisma changes. Unmapped paths and changes to shared pipeline files select the full plan. The canonical gate and compatibility jobs remain required. Release PRs from dev to main build the selected candidate images, and main stages the affected GHCR images by digest. After a successful CI push on the exact preceding main commit, isolated frontend or backend changes only update that image. Documentation-only pushes leave both tags unchanged. Shared inputs, unknown paths, manual runs and missing evidence select both images. Each image has its own BuildKit cache. The publish job validates all selected digests before promoting any tag after verification. The production smoke still checks both deployed revisions on every main push.

The Actions timing report starts at the opening of the earliest PR merged into
`dev` that is included in the release. It also shows timing from the release PR
opening. The goal is under ten minutes through the later of green CI on
`main` (including GHCR promotion) and the production smoke.

The smoke checks the canonical Vercel homepage and `/api/release` on the same
host. That route reads `VERCEL_GIT_COMMIT_SHA` and probes the configured Render
backend's readiness endpoint for `RENDER_GIT_COMMIT`. Both versions must match
the merged commit. Vercel system environment variables must be exposed.

GitHub auto-merge is opt-in. The currently required GitHub checks cover only
part of the validation. Keep the release PR open until `verify`, browser E2E,
and applicable candidate images also pass. Merge the reviewed head immediately
after the checks pass.

Install actionlint locally before running the shared gate. CI reports the full dependency audit separately while the existing advisories are being addressed.
