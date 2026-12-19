# Fork Plans — v2

v2 supersedes the original plans in `plans/v1/`. It fixes the issues found in the v1 review, records the
owner's decisions, and puts every feature under one set of fork conventions so that upstream Quackback
releases keep merging cleanly.

> **New to the fork?** Start with [`docs/fork/README.md`](../../docs/fork/README.md), the handoff guide: what has
> shipped, where the code lives, and how to build, release and take upstream releases. This folder holds the
> designs behind it, most of which are not built yet.

## Read in this order

| #   | Document                                                                      | What it is                                                                                                       |
| --- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 00  | [`00-v1-review.md`](00-v1-review.md)                                          | Review of the six v1 plans against the code: cross-cutting and per-plan issues.                                  |
| 01  | [`01-decisions.md`](01-decisions.md)                                          | Owner answers (✅), proposed defaults awaiting confirmation (🟡), pending (⏳).                                  |
| 02  | [`02-fork-conventions.md`](02-fork-conventions.md)                            | **Binding** rules for all fork code: layout, migrations, seams, merge steps.                                     |
| 03  | [`03-staff-review.md`](03-staff-review.md) · [original](REVIEW-2026-09-19.md) | Staff engineer review of v2 (summary + full original) and how each finding was resolved.                         |
| 04  | [`04-intranet-deployment.md`](04-intranet-deployment.md)                      | Intranet, no-internet deployment: required fork changes, config baseline, features to disable.                   |
| —   | [`SEAMS.md`](SEAMS.md)                                                        | Registry of every planned edit to upstream-owned files (merge checklist).                                        |
| 10  | [`10-rbac-persona-extensions.md`](10-rbac-persona-extensions.md)              | Custom roles on REST/MCP, fork permission keys, team-scoped RBAC, personas.                                      |
| 20  | [`20-control-tower.md`](20-control-tower.md)                                  | Multi-app fleet: provisioner + separate control-tower app acting via MCP.                                        |
| 30  | [`30-tiered-support.md`](30-tiered-support.md)                                | Tier 1/2/3 on teams, ticket escalation, per-tier SLA and reporting, support hub.                                 |
| 40  | [`40-support-account-actions.md`](40-support-account-actions.md)              | Tier-gated actions on accounts in connected customer apps, with request→approve.                                 |
| 50  | [`50-prioritization-scoring.md`](50-prioritization-scoring.md)                | RICE (BRICE pending) scoring on posts, with Reach derived from votes.                                            |
| 60  | [`60-announcements-banner.md`](60-announcements-banner.md)                    | Announcements banner (portal + embed), folding in live status incidents.                                         |
| 70  | [`70-trust-security.md`](70-trust-security.md)                                | Trust & Security portal page: compliance, documents with access requests, controls, subprocessors, updates, FAQ. |
| 80  | [`80-about-page.md`](80-about-page.md)                                        | About page: a marketing page about the product, edited in admin, first header tab, optional custom domain.       |

## Implementation roadmap

See [05-implementation-plan.md](05-implementation-plan.md) for the dependency-ordered work packages, PR boundaries,
release gates, external prerequisites and first implementation slice, based on `fa68658da` (including the third-review fixes).
The provisioner migration/maintenance core is built with Foundations; fleet membership and the tower UI follow their RBAC and feature dependencies.

## Delivery order

The owner-selected product phases are:

1. Deploy separate app instances (isolated hostnames/databases on the planned shared runtime).
2. Add the per-app portal page using existing support surfaces.
3. Add the portal and embedded announcement banner.
4. Create the control tower, including access management and fleet announcements.
5. Layer in tiered support, account actions, automation, email and reporting; retain prioritization and portfolio in this phase.

See [05-implementation-plan.md](05-implementation-plan.md) for the supporting work, acceptance gates and estimates inside each phase. Foundations and production verification start in Phase 1; authorization ships before the capabilities that depend on it. The early portal does not depend on tiered support, and the initial tower does not expose tier-specific functionality until Phase 5.

## Upstream sync log

| Date       | Upstream merged                                                           | Effect on the plans                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-10-10 | `upstream/main` @ `ff4e94bf1` (113 commits since the 2026-09-19 baseline) | **Clean merge, no conflicts** — the fork still changes no upstream file. Upstream migrations moved `0283 → 0297` with no fork impact (separate lineage working). **Labs was removed** (`c314414e8`: registry, server functions and operator script gone; the Labs page is an empty shell and stored `workspace_experiments` rows are ignored) ⇒ shared seam **F-6 is retired** and fork features are gated by a `fork_settings` feature flag instead. Upstream renamed the **Quinn** assistant to **Quackback AI** (`c02eb63ff`) — a naming change only; older review documents keep the old name. Every other seam anchor in `SEAMS.md` was re-verified and still exists. |
| 2026-11-15 | v0.15.0                                                                   | Upstream added API-key authority and per-tool `permissions`, which do what the fork's RBAC seams did. **R-1..R-10 retired**; R-11 (MCP resources) stays.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 2026-12-06 | v0.16.1                                                                   | Upstream added per-section custom domains; the Trust section joins them (**T-22**, `trust.acme.com`). R-12 and R-16 retired.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-12-16 | v0.17.0                                                                   | Upstream moved `runMigrations` into `upgrade.ts` (F-1 moved with it) and the message-area table into `area-message-areas.ts` (T-18). New seams **T-23** (request body limits) and **T-24** (admin page areas).                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 2026-12-16 | v0.18.0                                                                   | No fork changes needed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

## Status

**Built so far (2026-12-18):** the help hub as the portal home (from plan 30), announcement banners (plan 60), the
Trust & Security page (plan 70), custom roles on MCP resources (R-11, from plan 10), and the shared foundations
(`fork_settings`, feature flags, fork migration lineage, fork image). Everything else here is **plans only**: the
control tower (20), tiered support beyond the hub (30), account actions (40), prioritization scoring (50), and
personas and team-scoped roles (10). [`docs/fork/README.md`](../../docs/fork/README.md) describes what is built.

In `01-decisions.md`, ✅ items are decided, 🟡 items are
**adopted defaults** the plans are built on (the owner may still override them), and ⏳ items block the phases that
depend on them.

**Scope honesty.** Several capabilities arrive in later phases: workflow/macro escalation, non-close stage emails,
Quinn account actions and the tower portfolio view. An early release with manual escalation or a local-only banner
does **not** deliver the full requested capability set, and release notes must say so.

**Upgrade promise.** The fork is a _maintained, tested fork that can take upstream releases_, not a conflict-free
one. Every upgrade follows `02-fork-conventions.md` §7, including semantic review, negative authorization tests and
a populated-database upgrade rehearsal.
