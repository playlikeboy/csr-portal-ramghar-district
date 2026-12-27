# Graph Report - csr-portal-ramghar-district  (2026-12-28)

## Corpus Check
- 609 files · ~537,450 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 15 file(s) not represented in the graph (top: (none) 4, .css 3, .example 2)

## Summary
- 4111 nodes · 17263 edges · 113 communities (109 shown, 4 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 293 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ba4704fa`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- client.tsx
- requireActor
- server.ts
- fund-workspace.tsx
- data-table.tsx
- analytics.ts
- admin/monitoring/page.tsx
- common.tsx
- input.tsx
- revenue-chart-card.tsx
- modal.tsx
- schema.ts
- portal-content.ts
- data-grid.tsx
- blocks.tsx
- README.md
- data-grid-example.tsx
- 2. Database Tables
- dashboard-sidebar.tsx
- settings-billing-modals.tsx
- services/public.ts
- settings-git.tsx
- package.json
- features.spec.ts
- settings-appearance-preview.tsx
- lib/seo.ts
- next
- services/home-showcase.ts
- GridEditor
- illustrations/index.ts
- DiscoveryView
- Skeleton
- services/public.ts
- accent.ts
- devDependencies
- home-landing.tsx
- auth-card.tsx
- settings-developer.tsx
- ButtonLink
- token-input.tsx
- bindTokenEditing
- project-queries.ts
- steps
- seed.ts
- explorer.tsx
- news-manager.tsx
- theme-toggle.tsx
- rbac.test.ts
- hero-rays.tsx
- seed.ts
- getDb
- actions/public.ts
- toast.tsx
- use-accent-selection.ts
- workspace-layout.tsx
- radio.tsx
- reports.ts
- ref_node_fs
- settings-plugins-parts.tsx
- token-input-view.ts
- guide-content.ts
- DataGrid
- createTokenEngine
- scripts
- date-range-picker.tsx
- formatINRCompact
- template-copy.tsx
- cx
- token-input-model.ts
- compilerOptions
- db/index.ts
- token-input-editing.ts
- free-landing-previews.tsx
- useTemplateCopy
- button.tsx
- settings-appearance.tsx
- command-palette.tsx
- select.tsx
- agent-log.tsx
- components-catalog.tsx
- notification-center.tsx
- en.ts
- combobox.tsx
- Button
- Ramgarh CSR Connect
- Sector
- environment
- demo-transport.ts
- refdjksvbhdvhvdbbfdvsb/page.tsx
- useDirection
- project-filters.tsx
- Chip
- link-button.tsx
- trigger-match.ts
- useT
- components-index.ts
- governance-sections.tsx
- BoardUI design rules
- db
- sw.js
- app
- next.config.ts
- cx.ts
- http.test.ts
- services
- build
- migrate
- color-picker.tsx
- healthcheck
- postcss.config.mjs
- can

## God Nodes (most connected - your core abstractions)
1. `cx` - 451 edges
2. `Button()` - 249 edges
3. `next` - 247 edges
4. `getDb()` - 241 edges
5. `useTemplateCopy()` - 238 edges
6. `react` - 236 edges
7. `PageHeader()` - 152 edges
8. `requirePageActor()` - 151 edges
9. `SurfaceCard()` - 147 edges
10. `@remixicon/react` - 146 edges

## Surprising Connections (you probably didn't know these)
- `1. PostgreSQL Enums (`src/server/db/schema.ts`)` --references--> `Role`  [INFERRED]
  docs/03-DATABASE-AND-WORKFLOW.md → src/server/db/schema.ts
- `Auth & RBAC` --references--> `Role`  [INFERRED]
  docs/03-DATABASE-AND-WORKFLOW.md → src/server/db/schema.ts
- `Application Modules (`src/components/application/`)` --references--> `AuthCard()`  [INFERRED]
  docs/05-DESIGN-SYSTEM-BOARDUI.md → src/components/application/auth/auth-card.tsx
- `Application Modules (`src/components/application/`)` --references--> `AuthMediaCarousel()`  [INFERRED]
  docs/05-DESIGN-SYSTEM-BOARDUI.md → src/components/application/auth/auth-media-carousel.tsx
- `Application Modules (`src/components/application/`)` --references--> `DashboardSidebar()`  [INFERRED]
  docs/05-DESIGN-SYSTEM-BOARDUI.md → src/components/application/dashboard/dashboard-sidebar.tsx

## Import Cycles
- 4-file cycle: `src/components/application/agent-chat/agent-chat.tsx -> src/components/application/app-shell/app-shell.tsx -> src/components/application/app-shell/components-catalog.tsx -> src/components/application/docs/component-previews-free.tsx -> src/components/application/agent-chat/agent-chat.tsx`
- 5-file cycle: `src/components/application/agent-chat/agent-chat-history.tsx -> src/components/application/app-shell/app-shell.tsx -> src/components/application/app-shell/components-catalog.tsx -> src/components/application/docs/component-previews-free.tsx -> src/components/application/agent-chat/agent-chat.tsx -> src/components/application/agent-chat/agent-chat-history.tsx`

## Communities (113 total, 4 thin omitted)

### Community 0 - "client.tsx"
Cohesion: 0.10
Nodes (26): devanagari, generateMetadata(), inter, jakarta, mono, RootLayout(), viewport, Providers() (+18 more)

### Community 1 - "requireActor"
Cohesion: 0.04
Nodes (147): 3. Server Actions (`src/server/actions/`), 2. Authentication & Shared Routes, 3. District Administration Workspace (`src/app/admin/`), 5. Corporate Workspace (`src/app/corporate/`), 6. Implementing Agency Workspace (`src/app/agency/`), Routes, Workspaces & Frontend Map, zod, handleDisable() (+139 more)

### Community 2 - "server.ts"
Cohesion: 0.14
Nodes (24): AccessDenied(), generateMetadata(), generateMetadata(), generateMetadata(), generateMetadata(), generateMetadata(), generateMetadata(), generateMetadata() (+16 more)

### Community 3 - "fund-workspace.tsx"
Cohesion: 0.11
Nodes (53): metadata, RolesPage(), DcOverviewPage(), metadata, DepartmentProjectsPage(), metadata, DemoLoginsTable(), PitchPage() (+45 more)

### Community 4 - "data-table.tsx"
Cohesion: 0.03
Nodes (80): NavTabList(), DEFAULT_FOOTER_STATS, DEFAULT_STATS, DELTA_STYLES, DeltaPill(), DEMO_MONTHS, FooterStatCard(), IconComponent (+72 more)

### Community 5 - "analytics.ts"
Cohesion: 0.10
Nodes (43): AnalyticsPage(), metadata, one(), projectListParams(), SP, values(), GROUPS, metadata (+35 more)

### Community 6 - "admin/monitoring/page.tsx"
Cohesion: 0.07
Nodes (80): CorporatesPage(), metadata, CAT, CATEGORY_KEYS, CategoryKey, FinancialsPage(), fy(), GroupKey (+72 more)

### Community 7 - "common.tsx"
Cohesion: 0.04
Nodes (113): GuideCard(), AccountPage(), metadata, AuditLogsPage(), metadata, tone(), AdminAwardsPage(), metadata (+105 more)

### Community 8 - "input.tsx"
Cohesion: 0.07
Nodes (54): react, react-aria-components, @remixicon/react, CollapsibleSection(), RulesEditorShell(), WorkflowEditor(), ComboBox(), ComboBoxProps (+46 more)

### Community 9 - "revenue-chart-card.tsx"
Cohesion: 0.14
Nodes (16): describeDelta(), MONTHS, MONTHS_FULL, ORDERS_DATA, OrdersChartCard(), OrdersPoint, ActiveDot(), describeDelta() (+8 more)

### Community 10 - "modal.tsx"
Cohesion: 0.06
Nodes (75): AdminGalleryRow, BLOCKS, CATEGORIES, CTA_PRESETS, GalleryManager(), addBatchFiles(), handleBatchUpload(), titleFromFilename() (+67 more)

### Community 11 - "schema.ts"
Cohesion: 0.03
Nodes (66): BatchQueuedSlide, account, administrativeUnit, adminUnitTypeEnum, auditEvent, awardEntry, contactMessage, csrFundAccount (+58 more)

### Community 12 - "portal-content.ts"
Cohesion: 0.05
Nodes (68): Meta, POST(), BaseGallerySchema, parseGalleryFormData(), PATCH(), PatchGallerySchema, POST(), revalidateGalleryRoutes() (+60 more)

### Community 13 - "data-grid.tsx"
Cohesion: 0.16
Nodes (15): Bounds, paste(), DataGridProps, GridFilters(), GridScrollFade(), GridTransaction, menuTrigger, Range (+7 more)

### Community 14 - "blocks.tsx"
Cohesion: 0.07
Nodes (63): ABOUT_ROLE_BADGES, AboutPage(), generateMetadata(), revalidate, AccessibilityPage(), generateMetadata(), revalidate, AwardsPage() (+55 more)

### Community 15 - "README.md"
Cohesion: 0.14
Nodes (9): 1. Tech Stack, 2. User Roles (9 Roles), 3. Core Project Lifecycle, 4. Environment & Scripts, Ramgarh CSR Connect — Project Overview & Context, 1. Stylesheets & Tokens, 2. Installed BoardUI Components, Base Primitives (`src/components/base/`) (+1 more)

### Community 16 - "data-grid-example.tsx"
Cohesion: 0.17
Nodes (11): DataGridColumn, DataGridPreview(), ACCOUNTS, COLUMNS, DataGridExample(), FIRST_ROWS, makeRows(), OWNERS (+3 more)

### Community 17 - "2. Database Tables"
Cohesion: 0.18
Nodes (10): 1. PostgreSQL Enums (`src/server/db/schema.ts`), 2. Database Tables, 3. Workflow Transitions & Guards (`src/server/workflow.ts`), Auth & RBAC, Database Schema, RBAC Matrix & Workflow Rules, Engagement, Partnerships & Monitoring, Master Data & Organizations, Platform (+2 more)

### Community 18 - "dashboard-sidebar.tsx"
Cohesion: 0.06
Nodes (51): AI_ROWS, CHAT_ROWS, CHAT_TAB, CollapseGlyph(), Collapsible(), DASHBOARD_NAV, DASHBOARD_NAV_TABS, DASHBOARD_ROWS (+43 more)

### Community 19 - "settings-billing-modals.tsx"
Cohesion: 0.07
Nodes (57): MeterPreviewCard(), BILLING_ACCOUNT, BILLING_PLANS, BillingCycle, BillingPlan, BillingPlanId, BillingSubscription, CARD_BRAND_NAMES (+49 more)

### Community 20 - "services/public.ts"
Cohesion: 0.13
Nodes (38): GET(), PUBLIC_REPORTS, FIN_KEYS, ImpactPage(), revalidate, MapPage(), revalidate, facetDefs() (+30 more)

### Community 21 - "settings-git.tsx"
Cohesion: 0.13
Nodes (29): GIT_AUTHOR, GIT_BRANCH_EXAMPLE, GIT_BRANCH_PREFIX, GIT_PROVIDERS, GIT_PULL_REQUEST_MODES, GIT_SIGNING_KEYS, GitProvider, GitProviderId (+21 more)

### Community 22 - "package.json"
Cohesion: 0.06
Nodes (48): dependencies, @ai-sdk/anthropic@^4.0.120, @ai-sdk/google@^4.0.139, @ai-sdk/openai@^4.0.134, @ai-sdk/react@^4.0.201, better-auth@^1.7.29, drizzle-orm@^0.45.4, @internationalized/date@^3.12.4 (+40 more)

### Community 23 - "features.spec.ts"
Cohesion: 0.08
Nodes (30): RFC-4180, ACCOUNTS, as(), AUTH_DIR, captureNextAction(), contexts, fillDate(), fillNumber() (+22 more)

### Community 24 - "settings-appearance-preview.tsx"
Cohesion: 0.19
Nodes (11): ACCENT_OPTIONS, AccentOption, FONT_SIZES, THEME_CHOICES, ThemeChoice, AppDrawing(), BARS, DARK (+3 more)

### Community 25 - "lib/seo.ts"
Cohesion: 0.09
Nodes (41): dynamicParams, Fact(), generateMetadata(), generateStaticParams(), MILESTONE_CHIP, projectDescription(), ProjectDetailPage(), RecordPara() (+33 more)

### Community 26 - "next"
Cohesion: 0.05
Nodes (34): next, metadata, NewPartnershipPage(), metadata, Page(), metadata, Page(), metadata (+26 more)

### Community 27 - "services/home-showcase.ts"
Cohesion: 0.10
Nodes (40): GET(), parseForm(), PartnerSchema, POST(), revalidateShowcaseRoutes(), POST(), revalidateShowcaseRoutes(), move() (+32 more)

### Community 28 - "GridEditor"
Cohesion: 1.00
Nodes (3): GridEditor(), finish(), keyDown()

### Community 29 - "illustrations/index.ts"
Cohesion: 0.19
Nodes (14): EMPTY_SCENE_SRC, EmptyIllustrationProps, EmptyIllustrationScene, IllustrationProps, DEFAULT_CORNERS, PageDecorCorners, PageDecorProps, DEFAULT_LABEL (+6 more)

### Community 30 - "DiscoveryView"
Cohesion: 0.19
Nodes (10): metadata, Page(), SP, metadata, Page(), SP, metadata, Page() (+2 more)

### Community 31 - "Skeleton"
Cohesion: 0.13
Nodes (22): AdminLoading(), WorkspaceLoading(), AwardsLoading(), GalleryLoading(), ImpactLoading(), PublicSectionLoading(), MapLoading(), NewsDetailLoading() (+14 more)

### Community 32 - "services/public.ts"
Cohesion: 0.09
Nodes (38): dynamic, HomePage(), cachedQuery(), getPublicPartnerPortals(), getPublicTokrieShowcase(), getHomeSuccessStoriesEnabled(), getPublicSuccessStories(), arr() (+30 more)

### Community 33 - "accent.ts"
Cohesion: 0.10
Nodes (29): ACCENT_CHANGE_EVENT, ACCENT_HUES, ACCENT_SHADES, ACCENT_STORAGE_KEY, AccentChangeDetail, AccentChangeSource, accentCssSnippet(), AccentRamp (+21 more)

### Community 34 - "devDependencies"
Cohesion: 0.06
Nodes (30): eslintConfig, devDependencies, drizzle-kit@^0.31.11, eslint@^10, eslint-config-next@16.5.0, tsx@^4.23.15, @types/leaflet@^1.9.23, @types/node@^22.20.7 (+22 more)

### Community 35 - "home-landing.tsx"
Cohesion: 0.08
Nodes (41): dynamic, PartnersPage(), handleSave(), HeroSlider(), HOME_SECTOR_BADGES, HomeLanding(), HomeStats, HomeVisualStrip() (+33 more)

### Community 36 - "auth-card.tsx"
Cohesion: 0.11
Nodes (24): AuthCard(), AuthCardProps, AuthLayout, AuthMode, COPY, AuthMediaSlide, LinkButton(), Divider() (+16 more)

### Community 37 - "settings-developer.tsx"
Cohesion: 0.14
Nodes (27): DEVELOPER_CONFIG_PATH, DEVELOPER_DEFAULTS, DEVELOPER_INITIAL, DEVELOPER_LOG_LEVELS, DEVELOPER_LOGS_PATH, DEVELOPER_SERVER_ADDRESS, DEVELOPER_SERVER_PORT, DEVELOPER_TOKEN_ACCESS (+19 more)

### Community 38 - "ButtonLink"
Cohesion: 0.06
Nodes (85): CorporateDetailPage(), metadata, AgencyDetailPage(), metadata, ACTIVITY_LABEL, InterestDetailPage(), metadata, metadata (+77 more)

### Community 39 - "token-input.tsx"
Cohesion: 0.11
Nodes (26): Bivariant, DefaultToken(), TokenInputChangeReason, Engine, EngineProps, IconComponent, Loaded, Menu (+18 more)

### Community 40 - "bindTokenEditing"
Cohesion: 0.16
Nodes (25): bindTokenEditing(), edit(), insertText(), onBeforeInput(), onCompositionEnd(), onCopy(), onCut(), onDragStart() (+17 more)

### Community 41 - "project-queries.ts"
Cohesion: 0.12
Nodes (28): AdminMapPage(), metadata, sectorLabels, statusLabels, FilterChips(), PROJECT_STATUSES, activeFilterChips(), baseFrom() (+20 more)

### Community 42 - "steps"
Cohesion: 0.07
Nodes (26): concurrency, cancel-in-progress, group, env, name, runs-on, steps, timeout-minutes (+18 more)

### Community 43 - "seed.ts"
Cohesion: 0.17
Nodes (15): dotenv@^18.0.10, dotenv, {db, close}, email, connect(), ScriptDb, DbHandle, ensurePartnerLogins() (+7 more)

### Community 44 - "explorer.tsx"
Cohesion: 0.25
Nodes (18): AXIS, axisFmt(), BarView(), CompareView(), DATA_COLORS, DonutView(), Frame(), StackedView() (+10 more)

### Community 45 - "news-manager.tsx"
Cohesion: 0.15
Nodes (27): AdminAwardRow, AwardFilter, AwardsManager(), BLOCKS, CmsEditorBar(), CmsFilterPill(), CmsStat(), CmsToolbar() (+19 more)

### Community 46 - "theme-toggle.tsx"
Cohesion: 0.18
Nodes (12): createBlurCircleMask(), elementCenter(), installThemeTransitionStyle(), normalizedOrigin(), storedTheme(), THEME_CHANGE_EVENT, THEME_STORAGE_KEY, ThemeMode (+4 more)

### Community 47 - "rbac.test.ts"
Cohesion: 0.21
Nodes (10): NavItem, ROLES, Permission, PERMISSIONS, ROLE_PERMISSIONS, WORKSPACE_ROLES, TransitionRule, rows (+2 more)

### Community 48 - "hero-rays.tsx"
Cohesion: 0.12
Nodes (20): COLOR_KEYS, compile(), HERO_RAYS_COLOR_KEYS, HERO_RAYS_CONTROLS, HERO_RAYS_DEFAULTS, HERO_RAYS_PRESETS, HERO_RAYS_UNIFORM_KEYS, HeroRaysConfig (+12 more)

### Community 49 - "seed.ts"
Cohesion: 0.23
Nodes (13): main(), ago(), d(), {db, close}, main(), reset(), uuid(), partnership (+5 more)

### Community 50 - "getDb"
Cohesion: 0.05
Nodes (99): 1. Directory Structure, 2. Core Server Modules (`src/server/`), 4. Services (`src/server/services/`), 5. API Route Handlers (`src/app/api/`), Architecture, Backend Modules, Actions, Services & APIs, 4. Department Workspace (`src/app/department/`), TransitionOption, zText() (+91 more)

### Community 51 - "actions/public.ts"
Cohesion: 0.25
Nodes (6): CONTACT_SUBJECTS, contactSchema, registerSchema, SECTORS, Level, log

### Community 52 - "toast.tsx"
Cohesion: 0.16
Nodes (19): NotificationAction, NotificationAvatar, NotificationPosition, NotificationStatus, emit(), IconComponent, listeners, ownerListeners (+11 more)

### Community 53 - "use-accent-selection.ts"
Cohesion: 0.53
Nodes (5): AccentSelection, getAccentSelection(), subscribeAccent(), getServerSelection(), useAccentSelection()

### Community 54 - "workspace-layout.tsx"
Cohesion: 0.17
Nodes (16): AdminLayout(), DcLayout(), DepartmentLayout(), NAV_ICONS, RemixIcon, WorkspaceLayout(), WorkspaceShellProps, lookup() (+8 more)

### Community 55 - "radio.tsx"
Cohesion: 0.33
Nodes (5): dotStyles, RadioDotProps, RadioGroupProps, RadioProps, RadioSize

### Community 56 - "reports.ts"
Cohesion: 0.11
Nodes (33): GET(), GET(), GET(), aggregate, AuditFilters, buildReport(), Cell, ColumnKind (+25 more)

### Community 58 - "settings-plugins-parts.tsx"
Cohesion: 0.09
Nodes (35): ProgressPreviewCard(), IconComponent, INSTALLED_PLUGINS, InstalledPlugin, Plugin, PLUGIN_CATALOG, PLUGIN_CATEGORIES, PluginCategory (+27 more)

### Community 59 - "token-input-view.ts"
Cohesion: 0.18
Nodes (21): TextRange, createTokenView(), hostFor(), hostOf(), lengthOf(), offsetOf(), pointAt(), read() (+13 more)

### Community 61 - "guide-content.ts"
Cohesion: 0.20
Nodes (9): FAQ, GLOSSARY, GuidePlacement, GuideStep, LIFECYCLE, ROLE_GUIDES, RoleGuide, SHELL_FALLBACKS (+1 more)

### Community 63 - "DataGrid"
Cohesion: 0.17
Nodes (15): DataGrid(), commitCell(), commitEdits(), copy(), copySelectedRows(), deleteSelectedRows(), exportCsv(), keyDown() (+7 more)

### Community 65 - "createTokenEngine"
Cohesion: 0.21
Nodes (21): caretAt(), createTokenEngine(), choose(), commit(), end(), enter(), insertAt(), markSelected() (+13 more)

### Community 66 - "scripts"
Cohesion: 0.10
Nodes (20): scripts, build, build:node, cf:build, db:create-admin, db:generate, db:import-official, db:migrate (+12 more)

### Community 67 - "date-range-picker.tsx"
Cohesion: 0.06
Nodes (62): @internationalized/date, DateCalendarPreviewCard(), Alert, ALERT_KINDS, alertDate(), AlertKind, IconComponent, ImportantAlertsCard() (+54 more)

### Community 68 - "formatINRCompact"
Cohesion: 0.09
Nodes (38): AdminNewProjectPage(), metadata, DepartmentDashboard(), KpiLink(), metadata, STAGE_TO_TAB, metadata, NewProposalPage() (+30 more)

### Community 69 - "template-copy.tsx"
Cohesion: 0.05
Nodes (58): AgentChat(), deriveTitle(), EmptyState(), headerTitle(), ChatThreadSummary, ActionButton(), AgentMessage(), AgentMessageProps (+50 more)

### Community 70 - "cx"
Cohesion: 0.19
Nodes (32): ACTION_BUTTON, AgentChatActions(), AgentChatActionsProps, AccountMenu(), AgentChatHistory(), AgentChatHistoryProps, formatBytes(), measureStoredBytes() (+24 more)

### Community 72 - "token-input-model.ts"
Cohesion: 0.20
Nodes (13): onSelectionChange(), defaultCodec, isToken(), nextId(), normalizeValue(), offsetOfToken(), removedTokens(), reserveId() (+5 more)

### Community 73 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 74 - "db/index.ts"
Cohesion: 0.04
Nodes (77): drizzle-orm, server-only, DashboardData, DashboardRange, getDashboardData(), n(), projectRange(), OrganizationRedirect() (+69 more)

### Community 75 - "token-input-editing.ts"
Cohesion: 0.23
Nodes (13): crossToken(), onKeyDown(), charLength(), deletionTarget(), EditDetails, EditingHost, escapeHtml(), isApple() (+5 more)

### Community 76 - "free-landing-previews.tsx"
Cohesion: 0.10
Nodes (29): AgentThinking(), AgentThinkingProps, AgentThinkingTone, AgentThinkingVariant, dotOpacities(), DOTS_SEED, dotScalar(), DotsIndicator() (+21 more)

### Community 77 - "useTemplateCopy"
Cohesion: 0.05
Nodes (96): Application Modules (`src/components/application/`), paintFallbackArt(), PlanArtFlame(), CheckState, DesktopReveal(), SettingsDesktop(), SettingsGeneral(), SettingsModalContext (+88 more)

### Community 79 - "button.tsx"
Cohesion: 0.07
Nodes (38): describeAgent(), SessionRow, SessionsCard(), MfaCard(), confirmEnrollment(), startEnrollment(), MfaClient(), handleSkip() (+30 more)

### Community 80 - "settings-appearance.tsx"
Cohesion: 0.27
Nodes (14): AccentGloss(), AppearanceRow(), deviceTheme(), readFollowsSystem(), SettingsAppearance(), subscribeFollowsSystem(), ThemeTile(), writeFollowsSystem() (+6 more)

### Community 81 - "command-palette.tsx"
Cohesion: 0.11
Nodes (22): CommandPalettePreviewCard(), ROWS, DesktopRow(), DEFAULT_SHORTCUT, DesktopShortcutRow(), keyName(), MODIFIER_KEYS, modifiersOf() (+14 more)

### Community 82 - "select.tsx"
Cohesion: 0.09
Nodes (34): Mechanics, 1. Public Portal (`src/app/(public)/`), Foundations (`src/components/foundations/`), Rules, Popover(), PopoverContext, PopoverContextValue, PopoverFooter() (+26 more)

### Community 83 - "agent-log.tsx"
Cohesion: 0.15
Nodes (12): branchTransition(), LogRow(), REVEAL_MASK, RevealTickerOptions, RowConnector(), SOFT_EASE, TAIL_TRANSITION, UNIT_ANIMATE (+4 more)

### Community 84 - "components-catalog.tsx"
Cohesion: 0.11
Nodes (23): CatalogCard(), CatalogTier, ComponentsCatalog(), hasImage(), livePreview(), PreviewCard(), slugOf(), Tag() (+15 more)

### Community 85 - "notification-center.tsx"
Cohesion: 0.14
Nodes (17): STARTER_NOTIFICATIONS, STARTER_UNREAD_COUNT, NotificationCenterDemo(), notifications, IconComponent, NotificationCenter(), NotificationCenterAction, NotificationCenterCategory (+9 more)

### Community 87 - "en.ts"
Cohesion: 0.24
Nodes (11): Dict, en, enExplore, enTax, hiExplore, hiTax, hi, enPwa (+3 more)

### Community 88 - "combobox.tsx"
Cohesion: 0.07
Nodes (42): MATCHES, ChipColor, CheckboxCard(), CheckboxCardProps, CheckboxGlyph(), CheckboxGlyphState, checkboxSizes, animateTag() (+34 more)

### Community 89 - "Button"
Cohesion: 0.08
Nodes (75): PasswordForm(), ProfileForm(), PublicError(), RegisterForm(), PurchaseSelect(), RuleEditor(), Button(), Input() (+67 more)

### Community 90 - "Ramgarh CSR Connect"
Cohesion: 0.13
Nodes (15): Current context for discussion, Demo accounts (demo database only), District coverage, Documentation, Important boundaries, License and use, Project lifecycle, Quick start (+7 more)

### Community 92 - "Sector"
Cohesion: 0.10
Nodes (30): SECTOR_COLOR_VAR, DistrictMapInner(), esc(), MapBlock, MapPoint, Inner, ProjectCardData, BEN_BANDS (+22 more)

### Community 93 - "environment"
Cohesion: 0.16
Nodes (14): environment, APP_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL, DATABASE_DRIVER, DATABASE_URL, DEMO_MODE, EMAIL_API_KEY (+6 more)

### Community 94 - "demo-transport.ts"
Cohesion: 0.16
Nodes (7): ai@^7.1.5, ai, ANSWERS, DemoAnswer, pickDemoAnswer(), lastUserText(), SwitchingTransport

### Community 95 - "refdjksvbhdvhvdbbfdvsb/page.tsx"
Cohesion: 0.20
Nodes (14): metadata, QUICK_LINKS, DEMO_SCRIPT, FEATURES, FILES, HOW_TO, LEGACY_HIDDEN_ROLES, PARTNER_ACCOUNTS (+6 more)

### Community 96 - "useDirection"
Cohesion: 0.05
Nodes (47): AuthMediaCarousel(), NEXT_PHASE, Phase, TreeViewPreview(), Carousel(), CarouselItemProps, CarouselProps, ContextMenu() (+39 more)

### Community 98 - "project-filters.tsx"
Cohesion: 0.10
Nodes (31): NotificationFilters(), DateRangeFilter(), iso(), FacetOption, FilterBarFacets, ProjectFilterBar(), CatalogTierFilter(), AccordionPreviewCard() (+23 more)

### Community 101 - "Chip"
Cohesion: 0.08
Nodes (34): Collapsible(), DashboardTeamMenu(), Group(), GROUPS, IconComponent, MenuGroup, MenuRow, mobileSnapshot() (+26 more)

### Community 102 - "link-button.tsx"
Cohesion: 0.24
Nodes (9): IconComponent, LinkButtonAnchorProps, LinkButtonBaseProps, LinkButtonButtonProps, LinkButtonProps, LinkButtonSize, linkButtonStyles, LinkButtonVariant (+1 more)

### Community 103 - "trigger-match.ts"
Cohesion: 0.23
Nodes (12): characterPattern(), DismissedMatch, findTriggerMatch(), fullWidth, isAtBoundary(), isValidQuery(), lookBehind(), normalizeTriggerText() (+4 more)

### Community 105 - "useT"
Cohesion: 0.06
Nodes (55): ForgotPasswordPage(), DemoCredentialPreset, LoginForm(), DEMO_PRESETS, LoginPage(), metadata, MfaPage(), PublicLayout() (+47 more)

### Community 113 - "components-index.ts"
Cohesion: 0.18
Nodes (10): blocks, charts, COMPONENT_SECTIONS, components, Entry, foundations, generativeUi, TEAM_SETTINGS_PAGE_ENTRIES (+2 more)

### Community 119 - "governance-sections.tsx"
Cohesion: 0.25
Nodes (7): en, hi, HOME_LANDING_COPY, HomeLandingCopy, audienceHrefs, audienceIcons, trustIcons

### Community 121 - "BoardUI design rules"
Cohesion: 0.25
Nodes (7): BoardUI design rules, Color: semantic tokens only, Components first, Next.js upgrade reminders, Spacing and shape, This is NOT the Next.js you know, Typography: composite utilities only

### Community 122 - "db"
Cohesion: 0.25
Nodes (8): environment, image, restart, volumes, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, db

### Community 123 - "sw.js"
Cohesion: 0.25
Nodes (4): KEEP, PRECACHE_URLS, PRIVATE_PREFIXES, STATIC_PREFIXES

### Community 127 - "app"
Cohesion: 0.29
Nodes (7): depends_on, ports, restart, volumes, migrate, condition, app

### Community 128 - "next.config.ts"
Cohesion: 0.29
Nodes (5): newsMediaHeaders, nextConfig, securityHeaders, @opennextjs/cloudflare@^1.20.19, @opennextjs/cloudflare

### Community 129 - "cx.ts"
Cohesion: 0.03
Nodes (85): CarouselPreviewCard(), Center(), CheckboxPreview(), InlineScaled(), InputOtpPreviewCard(), InputPreviewCard(), PreviewOptions, RadioPreview() (+77 more)

### Community 130 - "http.test.ts"
Cohesion: 0.18
Nodes (5): vitest@^5.1.2, vitest, ACCOUNTS, cookies, Who

### Community 131 - "services"
Cohesion: 0.33
Nodes (5): services, volumes, pgdata, uploads, x-db-url

### Community 132 - "build"
Cohesion: 0.47
Nodes (6): build, DEMO_MODE, args, context, target, build

### Community 133 - "migrate"
Cohesion: 0.33
Nodes (6): condition, db, command, depends_on, restart, migrate

### Community 134 - "color-picker.tsx"
Cohesion: 0.26
Nodes (10): ColorPickerPreviewCard(), PRESETS, ColorPicker(), ColorPickerProps, ColorWell(), ColorWellProps, Editor(), EditorProps (+2 more)

### Community 137 - "healthcheck"
Cohesion: 0.40
Nodes (5): healthcheck, interval, retries, test, timeout

### Community 144 - "can"
Cohesion: 0.09
Nodes (71): UserFacingError, LEGAL_FIELDS, optEmail, optUrl, optYear, ProfileSchema, setAuthorizedContactAction(), updateOrganizationProfileAction() (+63 more)

## Knowledge Gaps
- **1 isolated node(s):** `RFC-4180`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1313 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cx` connect `cx` to `client.tsx`, `cx.ts`, `server.ts`, `fund-workspace.tsx`, `data-table.tsx`, `admin/monitoring/page.tsx`, `common.tsx`, `color-picker.tsx`, `revenue-chart-card.tsx`, `modal.tsx`, `input.tsx`, `data-grid.tsx`, `blocks.tsx`, `dashboard-sidebar.tsx`, `settings-billing-modals.tsx`, `settings-git.tsx`, `settings-appearance-preview.tsx`, `next`, `illustrations/index.ts`, `Skeleton`, `home-landing.tsx`, `auth-card.tsx`, `settings-developer.tsx`, `ButtonLink`, `token-input.tsx`, `explorer.tsx`, `news-manager.tsx`, `theme-toggle.tsx`, `toast.tsx`, `radio.tsx`, `settings-plugins-parts.tsx`, `DataGrid`, `date-range-picker.tsx`, `template-copy.tsx`, `free-landing-previews.tsx`, `useTemplateCopy`, `button.tsx`, `settings-appearance.tsx`, `command-palette.tsx`, `select.tsx`, `agent-log.tsx`, `components-catalog.tsx`, `notification-center.tsx`, `combobox.tsx`, `Button`, `Sector`, `useDirection`, `project-filters.tsx`, `Chip`, `link-button.tsx`, `useT`?**
  _High betweenness centrality (0.171) - this node is a cross-community bridge._
- **What connects `RFC-4180` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `client.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0962566844919786 - nodes in this community are weakly interconnected._
- **Why does `react` connect `input.tsx` to `client.tsx`, `cx.ts`, `server.ts`, `fund-workspace.tsx`, `data-table.tsx`, `admin/monitoring/page.tsx`, `common.tsx`, `revenue-chart-card.tsx`, `modal.tsx`, `data-grid.tsx`, `blocks.tsx`, `data-grid-example.tsx`, `dashboard-sidebar.tsx`, `settings-billing-modals.tsx`, `services/public.ts`, `settings-git.tsx`, `package.json`, `lib/seo.ts`, `illustrations/index.ts`, `Skeleton`, `home-landing.tsx`, `auth-card.tsx`, `settings-developer.tsx`, `token-input.tsx`, `explorer.tsx`, `news-manager.tsx`, `theme-toggle.tsx`, `hero-rays.tsx`, `toast.tsx`, `use-accent-selection.ts`, `workspace-layout.tsx`, `radio.tsx`, `settings-plugins-parts.tsx`, `date-range-picker.tsx`, `template-copy.tsx`, `cx`, `db/index.ts`, `free-landing-previews.tsx`, `useTemplateCopy`, `button.tsx`, `settings-appearance.tsx`, `command-palette.tsx`, `select.tsx`, `agent-log.tsx`, `components-catalog.tsx`, `notification-center.tsx`, `combobox.tsx`, `Button`, `Sector`, `useDirection`, `project-filters.tsx`, `Chip`, `link-button.tsx`, `useT`?**
  _High betweenness centrality (0.155) - this node is a cross-community bridge._
- **Should `requireActor` be split into smaller, more focused modules?**
  _Cohesion score 0.03519532676159182 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `next.config.ts`, `client.tsx`, `server.ts`, `fund-workspace.tsx`, `requireActor`, `analytics.ts`, `admin/monitoring/page.tsx`, `common.tsx`, `input.tsx`, `modal.tsx`, `portal-content.ts`, `blocks.tsx`, `can`, `dashboard-sidebar.tsx`, `settings-billing-modals.tsx`, `services/public.ts`, `package.json`, `lib/seo.ts`, `services/home-showcase.ts`, `DiscoveryView`, `services/public.ts`, `home-landing.tsx`, `ButtonLink`, `project-queries.ts`, `explorer.tsx`, `news-manager.tsx`, `getDb`, `actions/public.ts`, `reports.ts`, `date-range-picker.tsx`, `formatINRCompact`, `template-copy.tsx`, `cx`, `db/index.ts`, `free-landing-previews.tsx`, `button.tsx`, `select.tsx`, `components-catalog.tsx`, `Button`, `Sector`, `refdjksvbhdvhvdbbfdvsb/page.tsx`, `project-filters.tsx`, `Chip`, `useT`, `governance-sections.tsx`?**
  _High betweenness centrality (0.109) - this node is a cross-community bridge._
- **Should `server.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13756613756613756 - nodes in this community are weakly interconnected._