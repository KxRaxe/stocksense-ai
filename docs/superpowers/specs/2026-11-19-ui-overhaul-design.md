# UI overhaul: flat, streamlined theme and layouts

Date: 2026-11-19 · Status: approved design, awaiting spec review

## Goal

Replace the neo-brutalist look (thick ink outlines, hard offset shadows, cream paper, saturated blocks) with a calm, flat, dense admin UI modelled on the "Mate" reference: dark navy sidebar, light grey canvas, white surfaces with hairline borders, quiet status pills, and side drawers for "look, then decide" detail.

Success means every authenticated page reads as one consistent, simpler system in light and dark mode, with no change to routes, permissions or business behaviour, and all existing test suites passing.

### Decided by the user
- Restyle **and** layout changes (KPI strips, tab filters, detail drawers).

### Assumptions (correct during spec review if wrong)
- Dark mode stays and is redesigned alongside light mode.
- The welcome page and the sign-in pages get the new theme but keep their layouts.
- No new npm or Composer dependencies.

## Non-goals
- No new features beyond the layout patterns listed here.
- No changes to the ML service, reports PDF or email templates.
- `products/show` stays as the full page (the drawer links to it).

## 1. Visual system

**Tokens** (`web/resources/css/app.css`), rewritten in place; token names stay the same so components keep compiling:

| Token | Light | Dark |
|---|---|---|
| `--background` (canvas) | `#F7F7F8` | `#111316` |
| `--card` / `--popover` | `#FFFFFF` | `#181B20` |
| `--foreground` | `#111418` | `#ECEDEF` |
| `--muted-foreground` | `#6B7280` | `#9AA0A8` |
| `--border` / `--input` | `#E5E7EB` | `#2A2E35` |
| `--primary` | `#111418` (near-black) | `#ECEDEF` |
| `--accent` (hover tint) | `#F1F2F4` | `#22262C` |
| `--sidebar` | `#0F1620` | `#0B1017` |
| `--sidebar-foreground` | `#9AA3AF` | same |
| `--sidebar-accent` (active row) | `#1B2430` | same |
| `--radius` | `0.5rem` | same |

- Remove the `shadow-brutal*` theme entries and the `press`, `highlight` and `bg-grid` utilities, then sweep every usage (about 55 files): `border-2` becomes `border`, and `shadow-brutal*` is deleted. Overlays (dialog, sheet, dropdown, popover) get `shadow-lg`.
- Risk and tone tokens (`critical`, `low`, `watch`, `ok`, `overstock`) become tinted pills: a soft background with strong text, in both modes. Each pair must meet WCAG AA (4.5:1).
- Charts use a restrained palette: the primary series is foreground ink, the comparison series is light grey, plus one accent per risk tone.
- The focus ring stays clearly visible: a 2px ring in a blue-ish `--ring`.
- **Font:** Inter replaces Space Grotesk, loaded the same way the current font is. Headings use `tracking-tight`. `font-mono` is kept for SKUs only.

**Primitives** (`web/resources/js/components/ui/*`):
- **Button:** `default` is solid near-black; `outline` is white with a hairline border; `ghost`; `destructive` is red text on a red tint; `secondary` is grey fill. Height 32px by default, with an `sm` size of 28px.
- **Card:** `border bg-card rounded-lg`, no shadow, tighter padding.
- **Table:** header cells are small muted text at normal weight; rows have a hairline divider, a hover tint, and a 44px row height; the table has no outer heavy frame.
- **Badge:** variants `success`, `warning`, `danger`, `info` and `neutral`, plus risk variants. Small, tinted, with an optional dot or check glyph.
- **Input and native select:** 32px, hairline, with a subtle focus ring.
- **Dialog, sheet and dropdown:** hairline border plus `shadow-lg`, with an 8px radius.
- **New `ui/tabs.tsx`:** text tabs where the active tab gets a muted pill, as in the reference's "All · Active · Draft". It is implemented as links (filters are query-string driven), not as a Radix dependency.
- **New `ui/stat-tile.tsx`:** a large value plus a muted label, on a flat tile.

## 2. App shell

- **Sidebar** (`app-sidebar.tsx`, `nav-main.tsx`, `nav-user.tsx`, `ui/sidebar.tsx`):
  - Always dark navy in both modes. Logo and collapse button at the top, a search button styled as an input with a `⌘K` / `Ctrl K` hint, then the main nav with 16px icons and muted text. The active row gets a lighter fill and white text.
  - Notifications (with a red unread-count badge, reusing the notification-bell data) and Settings sit in a lower group, and the avatar and name are at the bottom with a `⋯` user menu.
  - Collapsing to icons keeps working.
- **The top header bar is removed.** The theme toggle moves into the user menu. The notification bell's dropdown is reached from the sidebar item, keeping its existing component.
- **Command search:** a dialog listing the visible nav items (`visibleNavItems(mainNavItems, can)`), filtered as you type and opened with ⌘K or Ctrl K. There are no backend changes.
- **Page header** (`heading.tsx`): a 28px semibold title, an optional muted description, and an action slot on the right. Breadcrumbs render above the title only when there is more than one crumb.
- **Content area:** the canvas background with a max width of none, a 32px horizontal page padding, and hairline section dividers instead of boxes where possible.

## 3. Page layouts

**List pages** (Products, Inventory, Sales, Recommendations, Users, Categories, Audit log, imports lists):
- Header with actions, then (where listed below) a KPI strip, then status tabs, then pill filters (search and category), then the table and pagination.
- **Status tabs** replace the status select:
  - Products: All / Active / Archived.
  - Inventory: All plus the stock statuses.
  - Recommendations: its existing decision states.

  Each tab is a link that keeps the other query params.
- **KPI strips.** The backend adds a `stats` prop, computed with one aggregate query each and never per row:
  - Products: active products, archived, categories.
  - Inventory: inventory value (cost × on hand), items at critical or low, on order.
  - Sales: revenue this month, units this month, sales count.
  - Recommendations: pending, approved this month, estimated reorder value.

**Detail drawers:**
- Products, Inventory and Recommendations rows open a right-hand `Sheet` that is 480px wide (full width on mobile).
- The open state is the `?product=<id>` (or `?recommendation=<id>`) query param, so deep links, the back button and a reload all work. Opening uses a partial `router.get` with `preserveState` and `only: ['selected']`; closing removes the param.
- The controller returns `selected` as `Inertia::optional(...)`, reusing the data builders already used by `show()` (extracted into a private method or the existing `details()` so nothing is duplicated). Authorisation is unchanged: the same policy check as the show page.
- **Product drawer content:** title, Edit (if the user can manage) / Print / ⋯ actions, a ⤢ link to the full `products/show`, a "Product info" key-value list (SKU, price, cost, category, on hand, on order, reorder point, status pill), and a small sales sparkline from data already used by the forecast chart if it's available, otherwise left out.
- **Recommendation drawer:** the existing `recommendation-card` content plus the decision buttons (reusing `decision-dialog`).

**Dashboard:**
- A KPI tile row, then a two-column grid: the main chart card (wide) and a right rail with "Needs attention" (critical or low items) and "Top sellers". Both rails reuse data the dashboard already receives; anything missing is dropped rather than computed new.

**Forms, settings, auth and welcome:** retheme only.

## Testing
- **Vitest:** update tests whose selectors or markup change, keep every `data-test` hook, and add tests for `tabs`, `stat-tile`, command search filtering, and the drawer open and close behaviour that follows the URL.
- **Pest:**
  - `stats` props for each list page: values are correct on seeded fixtures, and they respect filters where stated.
  - `selected` is absent by default and present when the param is given.
  - A user without permission gets a 403 or no `selected`, matching `show()`.
- **Checks:** `npm run check`, `npm run types:check`, `composer types:check`, `composer lint:check`.
- **e2e smoke test** if it's affected. Run one PHP suite at a time, in the background.
- **Manual:** every page in the in-app browser, in light and dark, at desktop and 375px width.

## Rollout
Work on a feature branch off `develop`, delivered in this order: tokens and primitives → shell → list pages and tabs → KPI stats → drawers → dashboard → sweep and polish. Each step leaves the app working.
