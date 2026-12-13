# BoardUI Design System Reference

This repository uses **pure BoardUI** (`https://www.boardui.com/`) — React 19 + Tailwind CSS v4 + React Aria Components + Remix Icon (`@remixicon/react`), with zero Astryx, zero StyleX, and zero legacy custom CSS files.

---

## 1. Stylesheets & Tokens

Loaded once in `src/app/layout.tsx`:
- `src/styles/globals.css` — `@import "tailwindcss";`, `@import "./theme.css";`, `@import "./typography.css";`, `.bui-table` rules, dark mode `@custom-variant`, RTL variants
- `src/styles/theme.css` — BoardUI `@theme`, `:root` semantic light tokens, `.dark` semantic dark tokens, `@theme inline` utility bindings, `--color-chart-1..9`
- `src/styles/typography.css` — BoardUI composite typography classes (`text-title-1-medium`, `text-title-2-medium`, `text-title-3-semibold`, `text-headline-medium`, `text-body-medium`, `text-body-regular`, `text-body-2-*`, `text-caption-1-semibold`, etc.)

### Rules
1. **No raw color palette classes or literals**: Never use `text-gray-500`, `bg-white`, `border-neutral-200`, or raw hex/oklch literals. Always use BoardUI semantic tokens:
   - Text: `text-text-primary`, `text-text-secondary`, `text-text-tertiary`, `text-text-placeholder`, `text-text-error-primary`
   - Surfaces: `bg-background-full`, `bg-background-primary-default`, `bg-background-secondary-default`, `bg-background-secondary-hover`, `bg-background-tertiary-default`
   - Borders: `border-border-button-default`, `border-border-button-hover`, `border-separator-border`, `border-border-table`, `border-border-error-default`
   - Icons: `text-foreground-icon-primary` .. `text-foreground-icon-quaternary`
   - Charts: `var(--color-chart-1)` .. `var(--color-chart-9)` (or `--color-accent-*`, `--color-status-*`)
2. **Composite typography only**: Use `text-title-*`, `text-headline-*`, `text-body-*`, `text-caption-*` rather than stacking `text-sm font-medium leading-5`.
3. **Class merging**: Always use `cx()` from `@/utils/cx`.
4. **Icons**: Always use `@remixicon/react` passed as component references (`leadingIcon={RiAddLine}`) where BoardUI props accept `IconComponent`, or rendered cleanly with semantic color/size classes.
5. **Logical layout properties**: Use `ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`, `border-s`, `border-e` for RTL compatibility via `DirectionProvider`.
6. **Scroll regions**: Wrap internal vertical scroll regions with `ScrollFade` + `useScrollFade` from `@/components/foundations/scroll-fade/scroll-fade`.

---

## 2. Installed BoardUI Components

### Foundations (`src/components/foundations/`)
- `direction/direction.tsx` (`DirectionProvider`, `useDirection`)
- `scroll-fade/scroll-fade.tsx` (`ScrollFade`, `useScrollFade`)
- `brand/logo.tsx`
- `icons/chevrons.tsx`

### Base Primitives (`src/components/base/`)
- **Actions & Navigation:** `buttons/button.tsx` (`Button`, `ButtonLink`), `buttons/button-group.tsx`, `buttons/icon-button.tsx`, `buttons/link-button.tsx`, `buttons/close-button.tsx`, `breadcrumb/breadcrumb.tsx`, `pagination/pagination.tsx`, `tabs/tabs.tsx`, `tabs/pill-tab.tsx`, `segmented-control/segmented-control.tsx`, `dropdown/dropdown.tsx`, `context-menu/context-menu.tsx`, `command-palette/command-palette.tsx`
- **Data Display:** `avatar/avatar.tsx`, `badges/badge.tsx`, `badges/chip.tsx`, `badges/counter.tsx`, `badges/status-dot.tsx`, `table/table.tsx`, `accordion/accordion.tsx`, `carousel/carousel.tsx`, `divider/divider.tsx`, `kbd/kbd.tsx`, `meter/meter.tsx`, `progress/progress.tsx`, `skeleton/skeleton.tsx`, `spinner/spinner.tsx`, `tree-view/tree-view.tsx`
- **Forms & Inputs:** `input/input.tsx`, `input/label.tsx`, `input/hint-text.tsx`, `textarea/textarea.tsx`, `select/select.tsx`, `combobox/combobox.tsx`, `checkbox/checkbox.tsx`, `checkbox/checkbox-card.tsx`, `radio/radio.tsx`, `radio/radio-card.tsx`, `switch/switch.tsx`, `switch/switch-card.tsx`, `number-field/number-field.tsx`, `search-field/search-field.tsx`, `slider/slider.tsx`, `date-picker/date-picker.tsx`, `date-picker/date-range-picker.tsx`, `date-picker/date-calendar.tsx`, `time-field/time-field.tsx`, `file-upload/file-upload.tsx`, `tag-group/tag-group.tsx`, `token-input/token-input.tsx`, `input-otp/input-otp.tsx`, `color-picker/color-picker.tsx`
- **Feedback & Overlays:** `announcement/announcement.tsx`, `notification/notification.tsx`, `toast/toast.tsx`, `modal/modal.tsx`, `drawer/drawer.tsx`, `popover/popover.tsx`, `tooltip/tooltip.tsx`

### Application Modules (`src/components/application/`)
- `dashboard/` (`DashboardSidebar`, `StatCards`, `DashboardUserMenu`, `OrdersChartCard`, `RevenueChartCard`)
- `data-table/` (`DataTable`)
- `data-grid/` (`DataGrid`)
- `auth/` (`AuthCard`, `AuthMediaCarousel`)
- `notification-center/` (`NotificationCenter`)
- `settings/` (`SettingsModal`, `SettingsProfile`, `SettingsAppearance`, etc.)
- `theme/` (`ThemeToggle`, `accent.ts`, `use-accent-selection.ts`)
