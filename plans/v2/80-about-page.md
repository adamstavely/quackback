# About page — v2 Plan

> **Status:** built (2026-12-18). Design **B — split hero and bento features**, chosen by the owner from three
> mockups. Decisions: D-AB1 … D-AB5 in `01-decisions.md`.
> **Depends on:** Foundations (`fork_settings`, fork feature flags), seam T-19 (in-app header tabs), seam T-22
> (fork portal sections on custom domains).

## 1. What it is

A marketing-style page about the product that uses this portal as its help center: `/about` on the portal, or
its own domain (about.acme.com). Admins edit it in **About page** in the admin menu; while it is on, its tab is
the **first** tab in the portal header.

## 2. Decisions (owner, 2026-12-18)

| ID    | Decision                                                                                                                                                                                                                                             |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-AB1 | Design B: split hero (logo, headline, summary, two buttons, proof points, screenshot), customer logos, bento features with one flagship, numbered steps, links to the portal's sections, closing band.                                               |
| D-AB2 | Editable in admin, by holders of `settings.branding`. Turning the page on or off needs `settings.manage`, like the other fork feature switches.                                                                                                      |
| D-AB3 | "Custom URL" means a custom domain, set where every other section's is: Settings › Portal › Custom domains. About is a fork portal section (seam T-22), so routing, links and domain checks are upstream's. The path stays `/about`.                 |
| D-AB4 | While on, the About tab is first in the portal header (seam T-25), labelled by the admin (default "About"). A header link an admin added to `/about` by hand is dropped so the tab shows once. While off, `/about` is not found and there is no tab. |
| D-AB5 | Audience: whoever the portal admits. On a private portal the page stays behind the portal's sign-in gate; on a public one it is public.                                                                                                              |

## 3. Content

One `fork_settings` row, key `about` (`lib/shared/fork/about/schema.ts`); no table, no migration. Every field has
a default, so an empty row reads as a complete page. The on/off switch is `fork_settings.features.about`.

| Section   | Fields                                                                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Page      | Header tab text (1–30 characters)                                                                                                                      |
| Hero      | Logo (empty: the workspace logo), headline (empty: workspace name), summary, main and second button, up to 3 proof points, screenshot and its alt text |
| Customers | Show or hide, heading, up to 8 logos with names (the name is the logo's alt text)                                                                      |
| Features  | Eyebrow, heading, a flagship (title, description, image) and up to 5 features (icon from a fixed set, title, description)                              |
| Steps     | Eyebrow, heading, up to 4 steps                                                                                                                        |
| Help      | Show or hide, heading, summary; the links are the portal's own tabs, read from the header nav                                                          |
| Closing   | Heading, summary, two buttons                                                                                                                          |

Buttons link to a portal path (`/hc`) or an `http(s)` address; nothing else is accepted. Images are uploaded to
the public `portal-images/` prefix (5 MB, JPEG, PNG, GIF or WebP) and only keys under it are accepted. A section
with nothing in it is not shown.

## 4. The portal page

`routes/_portal/about.tsx` reads `getAboutPageFn`: `off` while the switch is off or the portal turns the viewer
away (the route answers not found), otherwise the content with image URLs. Built from the platform's tokens and
primitives only (`bg-card`, `border-border`, `rounded-panel`, `Button`, the workspace's `primary`), logical
start/end classes, mirrored arrows; English only (`fork.about.*` messages).

## 5. Admin

`routes/admin/about.tsx`, rail item **About page** after Trust & Security. One form with a section list beside it,
a sticky Save bar, and the switch at the top. Each save writes the whole config in a transaction with an audit
row (`fork_about.config_updated`, before and after); the switch writes `features.about` and audits as the other
feature switches do.

## 6. Seams

| Seam | Where                                       | What                                                              |
| ---- | ------------------------------------------- | ----------------------------------------------------------------- |
| T-22 | upstream's section-domain files (see SEAMS) | `about` joins the fork portal sections                            |
| T-24 | `admin-route-areas.test.ts`                 | `about.tsx` is an English shell page                              |
| T-25 | `components/public/use-portal-nav-items.ts` | the fork's tabs (About) go first: `return useForkNavItems(items)` |
