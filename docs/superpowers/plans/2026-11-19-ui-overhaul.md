# UI Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the neo-brutalist UI with a flat, streamlined "Mate"-style UI: dark sidebar, hairline surfaces, KPI strips, tab filters and detail drawers.

**Architecture:** Rewrite the theme tokens in place, then restyle the shadcn primitives so every page inherits the new look; then sweep the leftover brutalist classes. Layout features (KPI strips, drawers) are driven by Inertia props: the drawers use an optional `selected` prop keyed off a query param, so the URL is the state.

**Tech Stack:** Laravel 13, Inertia 3, React 19, TypeScript, Tailwind 4, Radix, Pest, Vitest (Vite+).

**Spec:** `docs/superpowers/specs/2026-11-19-ui-overhaul-design.md`

## Global Constraints

- Branch `feature/ui-overhaul`. Commits have **no** Claude co-author trailer.
- No new npm or Composer dependencies.
- Keep every existing `data-test` attribute, route, permission and prop name; only add.
- Token names in `app.css` stay the same; only their values change.
- Every text and fill pair must meet WCAG AA (4.5:1) in light and dark.
- Keep the `prefers-reduced-motion` rule and a visible focus ring.
- Run Vitest on the host with `NODE_OPTIONS=--no-experimental-webstorage`, and revert any host-rewritten `package-lock.json`.
- Run PHP tests one suite at a time (the shared test DB deadlocks); run the full suite in the background with a long timeout.
- **Commands:**
  - `npm test --prefix web`
  - `docker compose exec app php artisan test --filter=<X>`
  - `docker compose exec app npm run check`
  - `docker compose exec app npm run types:check`
  - `docker compose exec app composer types:check`
  - `docker compose exec app composer lint:check`

## Review Focus

1. **A drawer param pointing at a missing or other-permission record** (`?product=999999`, or inventory staff without `catalog.view`): expect no crash and no drawer. Owning tasks: 8 and 10.
2. **Drawer open, then a filter, tab or page change:** the drawer param should survive or drop sensibly, and filters should not wipe it unexpectedly. Owning task: 9.
3. **Collapsed (icon) sidebar and the mobile sheet sidebar:** the search, notifications and user menu must still be reachable. Owning task: 4.
4. **KPI stats on an empty database:** should show zeros, not null or `NaN`. Owning task: 7.
5. **Dark mode tinted pills and the sidebar:** contrast must stay AA. Owning task: 1, checked manually in task 12.

---

### Task 1: Theme tokens and font

**Files:**
- Modify: `web/resources/css/app.css`
- Modify: `web/vite.config.ts:16` (font)

- [ ] Replace the `:root` and `.dark` values with the spec §1 table. Set the risk tokens (`critical`, `low`, `watch`, `ok`, `overstock`) to **soft tints** and add matching `--<risk>-foreground` strong-text tokens, plus `--color-<risk>-foreground` in `@theme`. Set `--success`, `--warning` and `--info` as strong text colours, with a 2px ring colour `--ring` of `oklch(0.55 0.15 255)` (light) and `oklch(0.7 0.13 255)` (dark).
- [ ] Make the sidebar tokens identical in both modes (`#0F1620` / `#0B1017` background, `#9AA3AF` text, `#1B2430` active), with `--sidebar-primary-foreground` white.
- [ ] Delete the `--shadow-brutal*` theme entries, `--shadow-color`, `--grid-line` and `--highlight`, and the `bg-grid`, `press` and `highlight` utilities. Change the focus outline to `2px solid var(--ring)`.
- [ ] In `vite.config.ts`, swap `bunny('Space Grotesk', …)` for `bunny('Inter', …)` with weights 400, 500, 600 and 700. Update `--font-sans` to `'Inter'`.
- [ ] Check the contrast of each pair with a small node script in the scratchpad (WCAG formula). Every text/fill pair should be ≥ 4.5. Record the ratios in the commit message.
- [ ] Commit: `Flat theme tokens and Inter`. The build will show missing-utility errors until Task 3; that's expected, so commit Tasks 1–3 together if the build must stay green.

### Task 2: UI primitives

**Files:**
- Modify: `web/resources/js/components/ui/{button,card,table,badge,input,native-select,textarea,dialog,sheet,dropdown-menu,checkbox,tooltip}.tsx`
- Modify: `web/resources/js/components/link-tabs.tsx` (this **is** the spec's "tabs" primitive; there's no new `ui/tabs.tsx`)
- Create: `web/resources/js/components/ui/stat-tile.tsx`
- Test: `web/resources/js/components/ui/stat-tile.test.tsx` and `web/resources/js/components/link-tabs.test.tsx` (existing)

**Interfaces:**
- Produces: `StatTile({ label: string; value: string; hint?: string; testId?: string })`, which renders `data-test={testId}`.
- Produces: Badge variants `default | secondary | outline | destructive | success | warning | info | critical | low | watch | ok | overstock`. Keep the existing names and add any that are missing.

- [ ] Write a failing `stat-tile.test.tsx` that renders `<StatTile label="Inventory value" value="$1.9M" testId="kpi-value" />` and asserts both texts are visible and `getByTestId('kpi-value')` exists.
- [ ] Implement `StatTile` as a flat tile (`rounded-lg border bg-card p-5`), with the value at `text-2xl font-semibold tracking-tight tabular-nums` and the label `text-sm text-muted-foreground`.
- [ ] Restyle the primitives as in spec §1:
  - **Button:** `default` is `bg-primary text-primary-foreground hover:bg-primary/90`. Sizes are `h-8` default, `h-7` sm and `h-9` lg. Remove `press`, `border-2` and `shadow-brutal*`.
  - **Card:** `rounded-lg border bg-card gap-4 py-5`, with `px-5` in its subcomponents.
  - **Table:** head is `h-10 text-xs font-normal text-muted-foreground`; rows are `border-b hover:bg-accent/60`; cells are `py-3`.
  - **Badge:** `rounded-md px-1.5 py-0.5 text-xs font-medium`, with risk variants `bg-<risk> text-<risk>-foreground`.
  - **Overlays:** `border shadow-lg rounded-lg`.
- [ ] Restyle `LinkTabs` as plain text tabs: the active tab is `bg-muted text-foreground rounded-md`, the others are `text-muted-foreground hover:text-foreground`, with no outer frame.
- [ ] Run `npm test --prefix web`. Expected: everything passes. If an existing test asserts an old class name, update the assertion, not the behaviour.
- [ ] Commit: `Restyle UI primitives; add StatTile`.

### Task 3: Sweep the brutalist classes

**Files:** every `.tsx` under `web/resources/js` that matches the grep below (about 55 files).

- [ ] Run `grep -rlE "shadow-brutal|\bpress\b|\bhighlight\b|bg-grid|border-\[3px\]|border-ink" web/resources/js --include=*.tsx`.
- [ ] Apply these mechanical rules:
  - `border-2` → `border`
  - remove `shadow-brutal*`, `press`, `bg-grid`, `border-ink` and `dark:border-border` / `dark:border-transparent` pairs
  - in `heading.tsx`, unwrap the `highlight` span
  - `bg-accent text-ink` emphasis blocks → `bg-muted`
  - `bg-critical` and other risk fills → the matching `Badge` risk variant, or `bg-<risk> text-<risk>-foreground`
- [ ] Do the edits with a Python script using `write_bytes`, assert each file's replace count is > 0, and keep the line endings as they are.
- [ ] Rerun the grep. Expected: no output.
- [ ] Run `npm test --prefix web`, `npm run check` and `npm run types:check`. Expected: all pass.
- [ ] Commit: `Remove neo-brutalist utilities`.

### Task 4: App shell (sidebar, header removal, page heading)

**Files:**
- Modify: `web/resources/js/components/app-sidebar.tsx`, `nav-main.tsx`, `nav-user.tsx`, `user-menu-content.tsx`, `app-logo.tsx`, `heading.tsx`
- Modify: `web/resources/js/layouts/app/app-sidebar-layout.tsx`
- Modify: `web/resources/js/components/notifications/notification-bell.tsx` (add a sidebar trigger variant)
- Delete usage of: `app-sidebar-header.tsx` (delete the file if nothing else imports it)
- Test: `web/resources/js/components/theme-toggle.test.tsx` and `notifications/notification-bell.test.tsx` (existing), plus a new `web/resources/js/components/heading.test.tsx`

**Interfaces:**
- Produces: `Heading({ title, description?, variant?, actions?: ReactNode, breadcrumbs?: BreadcrumbItem[] })`. It renders `breadcrumbs` only when `breadcrumbs.length > 1`, and renders `actions` right-aligned.
- Produces: the layout passes its `breadcrumbs` down through a React context, `PageBreadcrumbsContext`, so pages don't need to change their `.layout` definitions. `Heading` reads that context when the `breadcrumbs` prop is absent.

- [ ] Write a failing `heading.test.tsx`: given 2 crumbs, the breadcrumb nav renders; given 1, it doesn't; given `actions`, a button inside is visible.
- [ ] Implement the `Heading` changes: the title is `<h1 className="text-[28px] font-semibold tracking-tight">`.
- [ ] Sidebar:
  - Render `<Sidebar collapsible="icon" variant="sidebar">` (not inset).
  - **Header:** logo plus a `SidebarTrigger` on the right, then the search button from Task 5 (render a placeholder button with `data-test="command-search-trigger"` now).
  - **Content:** `NavMain` for the main items.
  - **Lower group:** a Notifications item with an unread count badge (`bg-red-600 text-white`) that opens the existing bell dropdown, then Settings.
  - **Footer:** `NavUser`.
  - The mobile `Sheet` sidebar uses the same content.
- [ ] Move `ThemeToggle` into `user-menu-content.tsx` as a menu row. Remove `AppSidebarHeader` from the layout. On mobile, render a slim top bar with only a `SidebarTrigger`, under `md:hidden`.
- [ ] Wrap `{children}` in the layout with `<div className="px-4 py-6 md:px-8">` and remove the per-page `p-4` wrappers during Task 9 and Task 11 (not here).
- [ ] Run `npm test --prefix web`. Expected: pass. Any test that looked for the header bell now finds it in the sidebar; update its query and keep the same `data-test`.
- [ ] Manual check in the browser: collapse the sidebar to icons, and confirm notifications, settings and the user menu are still reachable (Review Focus 3).
- [ ] Commit: `Dark sidebar shell; heading with actions`.

### Task 5: Command search

**Files:**
- Create: `web/resources/js/components/command-search.tsx`
- Test: `web/resources/js/components/command-search.test.tsx`
- Modify: `web/resources/js/components/app-sidebar.tsx` (replace the placeholder)

**Interfaces:**
- Consumes: `visibleNavItems(mainNavItems, can)` from `@/lib/navigation`, and `useCan()`.
- Produces: `CommandSearch()`, a trigger button plus a `Dialog` with an input and a filtered list of links.

- [ ] Write failing tests:
  1. Pressing `Control+k` opens the dialog.
  2. Typing `inv` leaves only "Inventory" in the list.
  3. Enter on the first result calls `router.visit` with its href (mock `@inertiajs/react`).
  4. Items the user lacks permission for never appear.
- [ ] Implement it with the existing `Dialog`: filter on a case-insensitive `title.includes(query)`, use arrow keys to move the active index, and add a global `keydown` listener for `(e.metaKey || e.ctrlKey) && e.key === 'k'`. The trigger shows `⌘K` on Mac (`navigator.platform`) and `Ctrl K` elsewhere.
- [ ] Run `npm test --prefix web -- command-search`. Expected: pass.
- [ ] Commit: `Command search over nav items`.

### Task 6: Status tabs on list pages

**Files:**
- Modify: `web/resources/js/pages/products/index.tsx`, `pages/inventory/index.tsx`, `components/catalog/list-filters.tsx`
- Test: `web/resources/js/components/catalog/list-filters.test.tsx` (create it if missing)

**Interfaces:**
- Consumes: `LinkTabs` (Task 2).
- Produces: `ListFilters` loses its `extra` select when the page passes `tabs` instead. The tab hrefs are built with a new `withQuery(url: string, params: Record<string, string | number | null>): string` in `web/resources/js/lib/utils.ts`, which drops null or empty values.

- [ ] Write a failing unit test for `withQuery`: given `('/products', {status:'archived', search:'', category: 3})` it returns `'/products?status=archived&category=3'`.
- [ ] Implement `withQuery` using `URLSearchParams`.
- [ ] **Products:** render `LinkTabs` with `label="Status"` and `testPrefix="status-tab"`. The tabs are `all`, `active` and `archived`, labelled "All", "Active" and "Archived", and the current tab is `filters.status`. Each href keeps `search` and `category` and drops `page`. Remove the `extra` status select.
- [ ] **Inventory:** do the same with `filters.stock`. The tabs are `all` plus each stock status value the page already lists in its select, with the same labels. `testPrefix` is `"stock-tab"`.
- [ ] **Recommendations:** it already uses `LinkTabs`, so no change beyond the restyle.
- [ ] Run `npm test --prefix web`. Expected: pass. Update any test that used the old status select to click the tab instead.
- [ ] Commit: `Status tabs on products and inventory`.

### Task 7: KPI stats (backend)

**Files:**
- Modify: `web/app/Http/Controllers/ProductController.php` (index), `web/app/Http/Controllers/InventoryController.php` (index)
- Test: `web/tests/Feature/Catalog/ProductTest.php` and `web/tests/Feature/Catalog/InventoryOverviewTest.php`

**Interfaces:**
- Produces:
  - Products index prop `stats: { active: int, archived: int, categories: int }`, unaffected by filters.
  - Inventory index prop `stats: { value: float, at_risk: int, on_order: int }`. `value` is the sum of `unit_cost × on_hand` over active products at the current location. `at_risk` is the number of active products whose `StockStatus` is critical or low. `on_order` is the sum of `on_order`. None of these are affected by filters.
- Reuses: Sales `totals` and Recommendations `counts` already exist, so there's no backend change for those.

- [ ] Write failing Pest tests:
  - `it('gives the products page catalogue stats')`: seed 3 active and 1 archived product in 2 categories, then assert `stats` is `{active:3, archived:1, categories:2}` via `assertInertia(fn ($page) => $page->where('stats.active', 3)…)`.
  - `it('gives the inventory page stock stats')`: seed two products with known cost and on hand (e.g. 10 × 2.50 and 4 × 1.00), one of them below its reorder point, and assert `value == 29.0`, `at_risk == 1` and `on_order` matches.
  - `it('shows zero stats on an empty catalogue')`: assert every stat is `0` for both pages (Review Focus 4).
- [ ] Run `docker compose exec app php artisan test --filter=ProductTest` and the same for `InventoryOverviewTest`. Expected: FAIL (no `stats` key).
- [ ] Implement one aggregate query per stat (`selectRaw` with `COALESCE(...,0)`). For `at_risk`, reuse the existing `inStockStatus` scope with a `count()` for each of the two statuses. Cast to `int` or `float`.
- [ ] Run both suites. Expected: PASS. Run `composer types:check`. Expected: no errors.
- [ ] Commit: `Stats props for products and inventory`.

### Task 8: Product drawer data (backend)

**Files:**
- Modify: `web/app/Http/Controllers/ProductController.php` (`index`, extract from `show`), `web/app/Http/Controllers/InventoryController.php` (`index`)
- Test: `web/tests/Feature/Catalog/ProductTest.php`, `web/tests/Feature/Catalog/InventoryOverviewTest.php`

**Interfaces:**
- Produces: a private `ProductController::drawer(Product $product, User $user): array` returning `{ product: details(), stock: {on_hand, on_order, status}, can: {manage: bool} }`. Its stock part is the same data `show()` builds, and `show()` now calls the shared stock helper so nothing is duplicated. Put the shared builder in `web/app/Http/Controllers/Concerns/PresentsProductDrawer.php` (a trait used by both controllers).
- Produces: an index prop `selected: Inertia::optional(fn () => …)`, which is `null` when `?product` is absent, the id doesn't exist, or the user lacks `catalog.view` (inventory page only).

- [ ] Write failing Pest tests for both index pages:
  1. With no param, the `selected` prop is missing.
  2. A partial reload (`X-Inertia-Partial-Data: selected`) with `?product={id}` returns `selected.product.sku`.
  3. `?product=999999` returns `selected` as null with a 200 status (Review Focus 1).
  4. On inventory, a user with `inventory.view` but without `catalog.view` gets `selected` as null.
- [ ] Run them. Expected: FAIL.
- [ ] Implement the trait and wire it into both indexes. Read the param with `$request->integer('product') ?: null`.
- [ ] Run both suites. Expected: PASS. Run `composer types:check` and `composer lint:check`. Expected: clean.
- [ ] Commit: `Optional product drawer prop on products and inventory`.

### Task 9: Drawer UI, KPI strips and the list page layout

**Files:**
- Create: `web/resources/js/components/catalog/product-drawer.tsx`
- Create: `web/resources/js/hooks/use-drawer-param.ts`
- Modify: `web/resources/js/pages/products/index.tsx`, `web/resources/js/pages/inventory/index.tsx`, `web/resources/js/pages/sales/index.tsx`, and `web/resources/js/types/*` (add `ProductDrawer` and the `stats` types)
- Test: `web/resources/js/components/catalog/product-drawer.test.tsx`, `web/resources/js/hooks/use-drawer-param.test.ts`

**Interfaces:**
- Produces: `useDrawerParam(name: string): { openId: number | null; open(id: number): void; close(): void }`.
  - It reads `name` from `window.location.search`.
  - `open` calls `router.get(currentPath, {...currentQuery, [name]: id}, { only: ['selected'], preserveState: true, preserveScroll: true })`.
  - `close` does the same with the key removed.
- Produces: `ProductDrawer({ data: ProductDrawer | null; open: boolean; onClose(): void })`, built on `Sheet` with `side="right"` and `className="w-full sm:max-w-[480px]"`.

- [ ] Write failing tests:
  - **`use-drawer-param`:**
    - `open(5)` calls `router.get` with `product: 5`, `only: ['selected']`, and the existing `search` param kept.
    - `close()` removes `product` and keeps `search`.
  - **`product-drawer`:**
    - It renders the name as the heading, plus the SKU, price and status badge.
    - The "Edit" link is present only when `can.manage`.
    - The ⤢ link points to `show(id).url`.
    - The close button calls `onClose`.
- [ ] Implement both. Drawer layout:
  - The title is `text-2xl font-semibold`.
  - The actions row is Edit (default button), Print (outline, calls `window.print()`), and a `⋯` dropdown containing "Open full page".
  - Below that, the "Product info" heading and a `dl` grid (`grid-cols-[120px_1fr] gap-y-2 text-sm`) with SKU, price, cost, category, on hand, on order, reorder point and a status badge.
  - Leave out the sparkline: its data isn't in the drawer prop. A `ponytail:` comment records this as the upgrade path.
- [ ] **Products page:** use `Heading` with actions (the existing buttons), then a `StatTile` strip (`grid gap-3 sm:grid-cols-3`) with `testId`s `kpi-active`, `kpi-archived` and `kpi-categories`, then the tabs and filters, then a table on a `bg-card border rounded-lg` frame. The product name becomes a button that calls `open(product.id)` and keeps its `<Link>` as a fallback for middle-click. Render `<ProductDrawer data={selected ?? null} open={openId !== null} onClose={close} />`.
- [ ] **Inventory page:** the same pattern, with stats `kpi-value` (formatMoney), `kpi-at-risk` and `kpi-on-order`.
- [ ] **Sales page:** a KPI strip from the existing `totals` (`kpi-revenue`, `kpi-units`, `kpi-lines`), with the rest restyled only.
- [ ] Check Review Focus 2: switching a tab or filter drops `product` because the tab hrefs are built without it. Assert this in the Task 6 `withQuery` usage test by checking that the tab href has no `product`.
- [ ] Run `npm test --prefix web`, `npm run types:check` and `npm run check`. Expected: pass.
- [ ] Commit: `KPI strips and product drawer on list pages`.

### Task 10: Recommendation drawer

**Files:**
- Modify: `web/app/Http/Controllers/RecommendationController.php` (index), `web/resources/js/pages/recommendations/index.tsx`
- Create: `web/resources/js/components/recommendations/recommendation-drawer.tsx`
- Test: `web/tests/Feature/Replenishment/RecommendationPagesTest.php`, `web/resources/js/pages/recommendations/index.test.tsx`

**Interfaces:**
- Consumes: `useDrawerParam('recommendation')` (Task 9), the existing `present(Recommendation)` row shape, and `RecommendationCard` and `DecisionDialog`.
- Produces: an index prop `selected: Inertia::optional(...)` holding `present($recommendation)` for `?recommendation={id}`, or null if it's missing.

- [ ] Write failing tests:
  - **Pest:** a partial reload with `?recommendation={id}` returns `selected.id`, and an unknown id returns null with a 200 status.
  - **Vitest:** clicking a row's product name calls `router.get` with `recommendation: id`. With `selected` given, the drawer shows the card's reasoning text and, when `can.decide`, the decision buttons.
- [ ] Implement it. The drawer reuses `RecommendationCard` inside a `Sheet` (480px). The list rows become compact table rows (product, risk badge, suggested quantity, status) instead of full cards. Add a KPI strip from the existing `counts` prop.
- [ ] Run the Pest test (`--filter=RecommendationPagesTest`) and `npm test --prefix web`. Expected: pass.
- [ ] Commit: `Recommendation drawer and compact list`.

### Task 11: Dashboard and the remaining pages

**Files:**
- Modify: `web/resources/js/pages/dashboard.tsx` and `web/resources/js/components/dashboard/*`
- Modify (padding and heading only): every other page under `web/resources/js/pages` that still wraps itself in `p-4`, plus `layouts/auth/auth-simple-layout.tsx` and `pages/welcome.tsx` (tokens only)
- Test: `web/resources/js/pages/dashboard.test.tsx` (existing)

- [ ] Dashboard layout: `Heading`, then the existing KPI cards turned into `StatTile`-styled tiles (keep the `kpi-*` test ids), then `grid gap-4 lg:grid-cols-[1fr_340px]`. The left column is the sales trend chart card and then the categories card. The right rail is the alerts or risk list ("Needs attention"), then top movers ("Top sellers"), then slow movers. Use only the existing props.
- [ ] Chart colours: in `forecast-chart.tsx` and the dashboard chart, use `var(--foreground)` for the main series and `var(--muted-foreground)` dashed for the comparison/forecast series. The risk colours come from tokens.
- [ ] Remove the per-page `p-4` and `space-y-6 p-4` wrappers, since the layout pads now. Replace each `Heading` plus a separate actions div with `Heading actions={…}`.
- [ ] Run `npm test --prefix web`. Expected: pass.
- [ ] Commit: `Dashboard grid and page padding`.

### Task 12: Verification

- [ ] Run `docker compose exec app npm run check`, `npm run types:check`, `composer types:check` and `composer lint:check`. Expected: all clean.
- [ ] Run `npm test --prefix web`. Expected: all pass.
- [ ] Run the PHP suite in the background (`docker compose exec app php artisan test`), about 10 minutes, one at a time. Expected: all pass.
- [ ] Run the e2e accessibility and journey specs (`e2e/tests/06-accessibility.spec.ts` and `05-journey.spec.ts`, per `e2e/README.md`). Expected: pass. Fix any contrast violations at the token level.
- [ ] In the in-app browser, as Owner and as Inventory staff, check every nav page in light and dark at desktop width and at 375px. Check the drawer deep link and reload, the back button, and the collapsed sidebar. Take screenshots of Products, Inventory and the Dashboard for the user.
- [ ] Update `CHANGELOG.md` (one entry), and update `docs/user-guide.md` only where it describes the old header or bell location.
- [ ] Commit: `UI overhaul: changelog and docs`.
