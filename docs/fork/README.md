# Quackback fork: handoff guide

This repository is a maintained fork of upstream Quackback
([QuackbackIO/quackback](https://github.com/QuackbackIO/quackback)). It adds a
small set of features on top of upstream and is kept current with upstream
releases. This page says what the fork adds, where that code lives, and how to
build, release and upgrade it. Start here, then follow the links.

**Current base:** upstream **v0.18.0** (`6ca7a1f78`), merged 2026-12-16.

## The fork at a glance

- About **265 files** differ from upstream. About 215 are new files the fork
  owns; about 50 are upstream files the fork edits in a few lines each.
- Fork code lives in `fork/` folders, with a `fork_` or `fork-` prefix, so an
  upstream merge rarely touches it. The exceptions are routes, because the
  router derives URLs from file paths (see [Code map](#code-map)).
- Every edit to an upstream file is a **seam**. It is marked in code with a
  `FORK-SEAM(<id>)` comment and listed in [`plans/v2/SEAMS.md`](../../plans/v2/SEAMS.md).
- Fork tables have **their own migration history**, separate from upstream's.
- Each feature sits behind a **feature flag** that is off by default.

The rules that keep all of this mergeable are in
[`plans/v2/02-fork-conventions.md`](../../plans/v2/02-fork-conventions.md).
They are binding for any new fork work.

## What shipped

Only the features below are built. Everything else in `plans/v2/` is design
work that has not started; see [Planned, not built](#planned-not-built).

### 1. Help hub as the portal home

`/hub` is a landing page for the portal: help-center search, action cards
(start a chat, release notes, roadmap), the user's recent requests and
feedback, a short status card, and a Trust & Security card when that feature
is on.

- A plain `GET /` from outside the portal (a typed URL, a bookmark, the SSO
  return) is redirected (307) to `/hub`. Portal links to the board still open
  the board. A section's own custom domain keeps its own home.
- The portal logo links to the hub.
- No feature flag; the hub is always on.
- Plan and decisions: `plans/v2/30-tiered-support.md` (hub section),
  `plans/v2/01-decisions.md` D-T15.

Code: `components/fork/hub/`, `components/fork/portal/`,
`routes/_portal/hub.tsx`, `lib/server/functions/fork/hub.ts`,
`lib/server/fork/middleware/portal-home.ts`, `lib/shared/fork/portal-home.ts`.
Seams: T-16 (`start.ts`), T-17 and T-19 (`portal-header.tsx`), T-18, A11Y-1..3.

### 2. Announcement banners

Admins write banners that show at the top of the portal and, optionally, inside
internal apps that embed them.

- **Kinds:** info, warning, critical, maintenance, success, tip ("Pro Tip").
  The kind sets colour, icon and how screen readers announce it.
- **Lifecycle:** draft → published → archived, with a publish time, an
  optional expiry and a priority.
- **Audience:** every signed-in user, or members of chosen segments.
- **Status page:** open status incidents and scheduled maintenance appear in
  the banner strip too.
- **Live updates:** open portal tabs and embeds update through a server-sent
  event stream, without a reload.
- **Embedding:** internal apps add `<quackback-banner>` with one script tag.
  See [`embedding-the-announcement-banner.md`](embedding-the-announcement-banner.md).
  Embeds only ever show "Everyone" banners.
- **Admin:** **Announcements** in the admin rail (`/admin/announcements`):
  list, editor, templates, settings (including the feature flag) and install
  instructions.
- **Flag:** `announcements`. When it is off, banners cost a portal page nothing.
- **Permissions:** `announcement.view` (Contributors and up),
  `announcement.manage` (Managers and up).
- Plan: [`plans/v2/60-announcements-banner.md`](../../plans/v2/60-announcements-banner.md).

Code: `lib/server/fork/announcements/`, `lib/shared/fork/announcements/`,
`components/fork/announcements/`, `lib/server/functions/fork/announcements*.ts`,
`lib/client/fork/announcements.ts`, `routes/admin/announcements.tsx`,
`routes/api/fork-announcements/`, and the web component in
`packages/widget/src/fork/banner/`.
Seams: N-1 (`_portal.tsx`), N-3 (`packages/widget/tsup.config.ts`), N-5, F-4, F-7, F-9.

### 3. Trust & Security page

A public-facing trust centre at `/trust`, shown as a portal tab, with an admin
side to manage it.

- **Portal pages:** overview, controls, documents, subprocessors, updates, FAQ
  (`routes/_portal/trust*.tsx`).
- **Documents:** open documents download for signed-in viewers. Restricted
  documents need an approved access request; each request is linked to a
  support ticket. Downloads use short-lived presigned links and are audited.
- **Updates:** admins post updates; subscribers get notifications (tracked per
  recipient so failed deliveries can be retried), linked from the bell (seam T-20).
- **Controls feed:** monitoring tools set a control's status through
  `PUT /api/fork-trust/controls/{externalId}` (API key with `trust.manage`) or
  the MCP tool `set_trust_control_status`.
- **Custom domain:** Trust can be served on its own domain (for example
  `trust.acme.com`), through upstream's per-section custom domains (seam T-22).
- **Admin:** **Trust & Security** in the admin rail (`/admin/trust`).
- **Flag:** `trust`. When it is off, `/trust` returns 404.
- **Permissions:** `trust.view` (Contributors and up), `trust.manage` and
  `trust.approve` (Managers and up).
- Plan: [`plans/v2/70-trust-security.md`](../../plans/v2/70-trust-security.md).

Code: `lib/server/fork/trust/`, `lib/shared/fork/trust/`,
`components/fork/trust/`, `lib/server/functions/fork/trust*.ts`,
`lib/client/fork/trust.ts`, `routes/_portal/trust*.tsx`,
`routes/admin/trust.tsx`, `routes/api/fork-trust/`.
Seams: T-19..T-23 and the MCP seams in T-21.

### 4. About page

A marketing-style page about the product the portal supports, at `/about`,
edited in admin. Design B of three mockups: split hero (logo, headline,
summary, two buttons, proof points, screenshot), customer logos, bento
features with one flagship, numbered steps, links to the portal's own
sections, and a closing band. Built from platform components and tokens only,
so each workspace's branding carries through. English only.

- **Portal page:** `routes/_portal/about.tsx`. Shown to whoever the portal
  admits (anyone on a public portal, signed-in viewers on a private one).
  Sections with nothing filled in are hidden; an empty headline or logo falls
  back to the workspace's name and logo.
- **Header tab:** while the page is on, its tab is the **first** tab in the
  portal header, with a label the admin sets (default "About"). A header link
  an admin added to `/about` by hand is dropped so the tab shows once (seam
  T-25).
- **Custom domain:** About can be served on its own domain (for example
  `about.acme.com`) from Settings › Portal › Custom domains, as a fork portal
  section (seam T-22), the same way as Trust.
- **Admin:** **About page** in the admin rail (`/admin/about`). One form with
  a section list beside it, image uploads to the public `portal-images/`
  prefix, and a Save bar. Each save is audited (`fork_about.config_updated`).
- **Flag:** `about`. When it is off, `/about` returns 404 and there is no tab.
- **Permissions:** upstream's `settings.branding` to edit, `settings.manage`
  to turn the page on or off. No new permissions.
- **Storage:** one `fork_settings` row (key `about`); no table or migration.
- Plan: [`plans/v2/80-about-page.md`](../../plans/v2/80-about-page.md);
  decisions D-AB1..D-AB5.

Code: `lib/server/fork/about/`, `lib/shared/fork/about/`,
`components/fork/about/`, `components/fork/portal/fork-nav-items.ts`,
`lib/server/functions/fork/about*.ts`, `lib/client/fork/about.ts`,
`routes/_portal/about.tsx`, `routes/admin/about.tsx`.
Seams: T-22, T-24 and T-25.

### 5. Custom roles on MCP resources

A teammate's custom role decides which MCP resources they can read
(`lib/server/fork/rbac/mcp-resource-gate.ts`, seam R-11). The fork originally
also applied custom roles to API keys, REST routes and MCP tools; upstream
v0.15.0 and v0.16 shipped the same behaviour, so those seams (R-1..R-10, R-12,
R-16) were retired. See `plans/v2/10-rbac-persona-extensions.md` for the
original design; most of that plan (personas, team-scoped roles) is not built.

### 6. Shared groundwork

These pieces support every feature:

- **`fork_settings` table and feature flags.** `lib/server/fork/settings/`
  and `lib/shared/fork/features.ts`. Flags are cached per workspace for 30
  seconds; each feature's admin settings page turns its flag on or off.
- **Fork permissions.** `packages/db/src/fork/rbac.ts`, merged into upstream's
  catalogue at seam F-7. `lib/shared/permissions.ts` is generated from it.
- **Audit events.** `lib/server/fork/audit-events.ts`, merged into upstream's
  audit types at seam F-9.
- **Accessibility fixes** in upstream's help-center search and portal layout
  (A11Y-1..3). See [`accessibility-review.md`](accessibility-review.md).

## Code map

| What                              | Where                                                                   |
| --------------------------------- | ----------------------------------------------------------------------- |
| Server logic                      | `apps/web/src/lib/server/fork/`                                         |
| Server functions (called from UI) | `apps/web/src/lib/server/functions/fork/`                               |
| Shared types, schemas, helpers    | `apps/web/src/lib/shared/fork/`                                         |
| Client helpers                    | `apps/web/src/lib/client/fork/`                                         |
| UI components                     | `apps/web/src/components/fork/`                                         |
| Portal pages                      | `apps/web/src/routes/_portal/hub.tsx`, `trust*.tsx`, `about.tsx`        |
| Admin pages                       | `apps/web/src/routes/admin/announcements.tsx`, `trust.tsx`, `about.tsx` |
| HTTP API                          | `apps/web/src/routes/api/fork-announcements/`, `fork-trust/`            |
| DB schema and migration runner    | `packages/db/src/fork/` (import as `@quackback/db/fork`)                |
| SQL migrations                    | `packages/db/drizzle-fork/`                                             |
| Banner web component              | `packages/widget/src/fork/banner/`                                      |
| Docker image layer                | `apps/web/Dockerfile.fork`                                              |
| Fork docs                         | `docs/fork/`                                                            |
| Plans, decisions, seam registry   | `plans/v2/`                                                             |

Tests sit next to the code in `__tests__/` folders and run with the normal
`bun run test`.

## Database

Fork tables are all named `fork_*` and are defined in
`packages/db/src/fork/schema/`:

- `fork_settings`: key/value settings, including the feature flags and the
  About page's content (key `about`).
- `fork_announcements`, `fork_announcement_revision`: banners and the revision
  counter that drives live updates.
- `fork_trust_*`: document groups, documents, compliance items, control groups,
  controls, subprocessors, access requests, updates, subscriptions, update
  deliveries and storage cleanup.

Migrations are hand-written SQL in `packages/db/drizzle-fork/` (`0000` to
`0007`), with their own journal and their own ledger table
(`drizzle.__fork_migrations`). They run **after** upstream's migrations in the
same upgrade (seam F-1, in `packages/db/src/upgrade.ts`). Fork tables may point
at upstream tables; upstream tables never point at fork tables. Never add files
to upstream's `packages/db/drizzle/` or edit upstream schema files. Details:
conventions §3.

## Build and release

- **Image:** CI builds upstream's Dockerfile as a base, then
  `apps/web/Dockerfile.fork` on top, which adds the fork SQL. Only the final
  image is published. Never deploy the base image: without the fork SQL,
  startup fails with `ForkMigrationsFolderMissing`. Local build commands are at
  the top of `Dockerfile.fork`.
- **Pooled fleets:** after upstream's fleet migration, run the fork pass with
  the same image: `bun /app/fleet-migrator.mjs fork --cohort <cohort>`.
- Full steps and pre-release checks:
  [`release-checklist.md`](release-checklist.md).
- Intranet (no internet) deployment notes:
  [`plans/v2/04-intranet-deployment.md`](../../plans/v2/04-intranet-deployment.md).

## Taking an upstream release

Follow conventions §7. In short:

1. Merge the upstream tag on a branch (recent ones: `chore/upstream-v0.18.0`).
2. Don't hand-merge generated files (`permissions.ts`, `MATRIX.md`,
   `MODULE-STATE.md` and others). Take upstream's copy and regenerate.
3. Resolve conflicts with `SEAMS.md`: each row says what the seam does and how
   to re-apply it. `grep -rn "FORK-SEAM" apps packages` lists every live seam.
4. Run the drift check, tests, typecheck and lint.
5. Update `SEAMS.md` when a seam moves, is absorbed by upstream, or is added,
   and add a line to the sync log in `plans/v2/README.md`.

What the recent merges taught:

- **Upstream often ships what a seam did.** v0.15.0 made most RBAC seams
  unnecessary; retire the seam rather than keep both.
- **Upstream moves code.** v0.17.0 moved `runMigrations` into `upgrade.ts` and
  the message-area table into a new file; the seams moved with it.
- **Upstream adds new registries the fork must join.** v0.16 per-section custom
  domains (T-22), v0.17 request body limits (T-23) and admin page areas (T-24).
- **Fork features may add seams of their own.** The About page added T-25 (its
  tab goes first in upstream's header nav hook) and a second fork section to
  T-22; both are one-line spreads or wraps.
- v0.18.0 needed no fork changes.

## Planned, not built

`plans/v2/` also designs features that have **not** been started:

- Control tower for a fleet of instances (`20-control-tower.md`)
- Tiered support, escalation and per-tier SLAs (`30-tiered-support.md`, except the hub)
- Account actions in connected apps (`40-support-account-actions.md`)
- RICE prioritization scoring (`50-prioritization-scoring.md`)
- Personas and team-scoped roles (`10-rbac-persona-extensions.md`)

Their seams are still `planned` in `SEAMS.md`. Read `01-decisions.md` for the
open questions before starting any of them.

## Further reading

- [`plans/v2/README.md`](../../plans/v2/README.md): plan index and upstream sync log
- [`plans/v2/02-fork-conventions.md`](../../plans/v2/02-fork-conventions.md): binding rules
- [`plans/v2/SEAMS.md`](../../plans/v2/SEAMS.md): every edit to upstream files
- [`plans/v2/01-decisions.md`](../../plans/v2/01-decisions.md): owner decisions (`D-…` ids cited in code)
