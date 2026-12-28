# Graph Report - csr-portal-ramghar-district  (2026-12-28)

## Corpus Check
- 612 files · ~542,343 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 15 file(s) not represented in the graph (top: (none) 4, .css 3, .example 2)

## Summary
- 4132 nodes · 17421 edges · 142 communities (135 shown, 7 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 295 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `970ff56c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- settings-rules-parts.tsx
- requireActor
- Illustration
- portal-content.ts
- data-table.tsx
- analytics.ts
- admin/monitoring/page.tsx
- PageHeader
- NumberField
- stat-cards.tsx
- Button
- schema.ts
- combobox.tsx
- BrandMark
- server.ts
- infographics.tsx
- install-app.tsx
- projects/route.ts
- dashboard-sidebar.tsx
- settings-billing-modals.tsx
- (public)/impact/page.tsx
- requirePageActor
- package.json
- features.spec.ts
- settings-appearance.tsx
- lib/seo.ts
- component-previews-free.tsx
- services/home-showcase.ts
- settings-storage.tsx
- illustrations/index.ts
- Switch
- Skeleton
- [slug]/page.tsx
- accent.ts
- devDependencies
- home-landing.tsx
- settings-git.tsx
- settings-modal.tsx
- admin/projects/[id]/page.tsx
- token-input.tsx
- bindTokenEditing
- project-queries.ts
- steps
- seed.ts
- explorer.tsx
- common.tsx
- GalleryCategory
- services/partner.ts
- hero-rays.tsx
- seed.ts
- services/department.ts
- app-shell.tsx
- toast.tsx
- important-alerts-card.tsx
- rbac.ts
- refdjksvbhdvhvdbbfdvsb/page.tsx
- reports.ts
- components-index.ts
- settings-plugins-parts.tsx
- token-input-view.ts
- guide-host.tsx
- guide-host.tsx
- switch-card.tsx
- DataGrid
- dashboard-team-links.ts
- createTokenEngine
- scripts
- date-range-picker.tsx
- settings-desktop-shortcut.tsx
- agent-chat.tsx
- cx
- SearchField
- token-input-model.ts
- compilerOptions
- authz.ts
- token-input-editing.ts
- ref_node_fs
- settings-developer.tsx
- useDirection
- mfa-client.tsx
- data-grid.tsx
- cx
- dashboard-team-menu.tsx
- agent-log.tsx
- @remixicon/react
- tree-view.tsx
- file-upload.tsx
- en.ts
- template-copy.tsx
- fund-workspace.tsx
- Ramgarh CSR Connect
- README.md
- Sector
- environment
- agent-chat.tsx
- data-grid-example.tsx
- context-menu.tsx
- cx.ts
- project-filters.tsx
- command-palette.tsx
- 2. Database Tables
- Avatar
- agent-chat-message.tsx
- trigger-match.ts
- drawer.tsx
- button.tsx
- agent-composer.tsx
- free-landing-previews.tsx
- switch.tsx
- link-button.tsx
- counter.tsx
- tooltip.tsx
- chip.tsx
- button-group.tsx
- checkbox-glyph.tsx
- slider.tsx
- Tooltip
- carousel.tsx
- dashboard/data.ts
- Popover
- InputBase
- BoardUI design rules
- db
- sw.js
- openGuide
- inputFieldClassName
- Chip
- app
- next.config.ts
- react
- http.test.ts
- services
- build
- migrate
- Spinner
- GridEditor
- plan-art-flame.tsx
- healthcheck
- postcss.config.mjs
- can

## God Nodes (most connected - your core abstractions)
1. `cx` - 455 edges
2. `next` - 249 edges
3. `Button()` - 249 edges
4. `react` - 239 edges
5. `getDb()` - 239 edges
6. `useTemplateCopy()` - 238 edges
7. `PageHeader()` - 152 edges
8. `requirePageActor()` - 151 edges
9. `@remixicon/react` - 147 edges
10. `SurfaceCard()` - 147 edges

## Surprising Connections (you probably didn't know these)
- `1. PostgreSQL Enums (`src/server/db/schema.ts`)` --references--> `Role`  [INFERRED]
  docs/03-DATABASE-AND-WORKFLOW.md → src/server/db/schema.ts
- `Auth & RBAC` --references--> `Role`  [INFERRED]
  docs/03-DATABASE-AND-WORKFLOW.md → src/server/db/schema.ts
- `Application Modules (`src/components/application/`)` --references--> `DashboardSidebar()`  [INFERRED]
  docs/05-DESIGN-SYSTEM-BOARDUI.md → src/components/application/dashboard/dashboard-sidebar.tsx
- `Application Modules (`src/components/application/`)` --references--> `DashboardUserMenu()`  [INFERRED]
  docs/05-DESIGN-SYSTEM-BOARDUI.md → src/components/application/dashboard/dashboard-user-menu.tsx
- `Application Modules (`src/components/application/`)` --references--> `OrdersChartCard()`  [INFERRED]
  docs/05-DESIGN-SYSTEM-BOARDUI.md → src/components/application/dashboard/orders-chart-card.tsx

## Import Cycles
- 4-file cycle: `src/components/application/agent-chat/agent-chat.tsx -> src/components/application/app-shell/app-shell.tsx -> src/components/application/app-shell/components-catalog.tsx -> src/components/application/docs/component-previews-free.tsx -> src/components/application/agent-chat/agent-chat.tsx`
- 5-file cycle: `src/components/application/agent-chat/agent-chat-history.tsx -> src/components/application/app-shell/app-shell.tsx -> src/components/application/app-shell/components-catalog.tsx -> src/components/application/docs/component-previews-free.tsx -> src/components/application/agent-chat/agent-chat.tsx -> src/components/application/agent-chat/agent-chat-history.tsx`

## Communities (142 total, 7 thin omitted)

### Community 0 - "settings-rules-parts.tsx"
Cohesion: 0.14
Nodes (26): Rule, RULE_PROJECTS, RULE_SCOPES, RuleDraft, RULES, RuleScope, TRIGGER_PATTERN, Workflow (+18 more)

### Community 1 - "requireActor"
Cohesion: 0.02
Nodes (182): 3. Server Actions (`src/server/actions/`), 2. Authentication & Shared Routes, 3. District Administration Workspace (`src/app/admin/`), 4. Department Workspace (`src/app/department/`), 5. Corporate Workspace (`src/app/corporate/`), 6. Implementing Agency Workspace (`src/app/agency/`), Routes, Workspaces & Frontend Map, next (+174 more)

### Community 2 - "Illustration"
Cohesion: 0.11
Nodes (52): generateMetadata(), generateMetadata(), AwardsPage(), dynamic, generateMetadata(), ContactPage(), dynamic, generateMetadata() (+44 more)

### Community 3 - "portal-content.ts"
Cohesion: 0.07
Nodes (43): 1. Directory Structure, 2. Core Server Modules (`src/server/`), 5. API Route Handlers (`src/app/api/`), Architecture, Backend Modules, Actions, Services & APIs, AdminGalleryPage(), metadata, EXT_BY_MIME, IMAGE_MIMES (+35 more)

### Community 4 - "data-table.tsx"
Cohesion: 0.09
Nodes (20): Customer, CUSTOMERS, FIRST_NAMES, LAST_NAMES, LOADING_WIDTHS, makeRng(), MONTHS, MORE_MENU_ACTIONS (+12 more)

### Community 5 - "analytics.ts"
Cohesion: 0.09
Nodes (45): AnalyticsPage(), metadata, one(), projectListParams(), SP, values(), GROUPS, metadata (+37 more)

### Community 6 - "admin/monitoring/page.tsx"
Cohesion: 0.09
Nodes (76): CAT, CATEGORY_KEYS, CategoryKey, FinancialsPage(), fy(), GroupKey, GROUPS, metadata (+68 more)

### Community 7 - "PageHeader"
Cohesion: 0.05
Nodes (142): Base Primitives (`src/components/base/`), AuditLogsPage(), tone(), BlocksPage(), metadata, toValue(), Unit, VerifiedBadge() (+134 more)

### Community 8 - "NumberField"
Cohesion: 0.10
Nodes (28): ChipColor, ComboBoxProps, SelectedTagProps, TagFieldProps, HintText(), hintTextClassName(), HintTextProps, InputSize (+20 more)

### Community 9 - "stat-cards.tsx"
Cohesion: 0.07
Nodes (35): describeDelta(), MONTHS, MONTHS_FULL, ORDERS_DATA, OrdersChartCard(), OrdersPoint, ActiveDot(), describeDelta() (+27 more)

### Community 10 - "Button"
Cohesion: 0.05
Nodes (136): describeAgent(), GuideCard(), PasswordForm(), ProfileForm(), SessionRow, SessionsCard(), LoginForm(), PublicError() (+128 more)

### Community 11 - "schema.ts"
Cohesion: 0.03
Nodes (64): account, administrativeUnit, adminUnitTypeEnum, auditEvent, awardEntry, contactMessage, csrFundAccount, csrFundAllocation (+56 more)

### Community 12 - "combobox.tsx"
Cohesion: 0.11
Nodes (24): MATCHES, animateTag(), ComboBoxItemProps, ComboBoxSection(), ComboBoxSectionProps, ComboBoxSelectionMode, IconComponent, PresentTag (+16 more)

### Community 13 - "BrandMark"
Cohesion: 0.28
Nodes (8): metadata, OfflinePage(), FooterDirectory(), FooterGroup, buildFooterGroups(), PublicFooter(), RetryButton(), BrandMark()

### Community 14 - "server.ts"
Cohesion: 0.09
Nodes (36): generateMetadata(), AccessibilityPage(), generateMetadata(), revalidate, generateMetadata(), generateMetadata(), generateMetadata(), PrivacyPage() (+28 more)

### Community 15 - "infographics.tsx"
Cohesion: 0.10
Nodes (33): ABOUT_ROLE_BADGES, AboutPage(), revalidate, en, hi, HOME_LANDING_COPY, HomeLandingCopy, audienceHrefs (+25 more)

### Community 16 - "install-app.tsx"
Cohesion: 0.18
Nodes (16): BeforeInstallPromptEvent, compute(), dismissListeners, InstallBanner(), InstallState, isIosSafari(), isStandalone(), listeners (+8 more)

### Community 17 - "projects/route.ts"
Cohesion: 0.23
Nodes (16): POST(), GET(), GET(), GET(), PUBLIC_REPORTS, GET(), toActionError(), numOrNull() (+8 more)

### Community 18 - "dashboard-sidebar.tsx"
Cohesion: 0.09
Nodes (36): AI_ROWS, CHAT_ROWS, CHAT_TAB, CollapseGlyph(), Collapsible(), DASHBOARD_NAV, DASHBOARD_NAV_TABS, DASHBOARD_ROWS (+28 more)

### Community 19 - "settings-billing-modals.tsx"
Cohesion: 0.06
Nodes (56): BILLING_ACCOUNT, BILLING_PLANS, BillingCycle, BillingPlan, BillingPlanId, BillingSubscription, CARD_BRAND_NAMES, CardBrand (+48 more)

### Community 20 - "(public)/impact/page.tsx"
Cohesion: 0.06
Nodes (71): FIN_KEYS, ImpactPage(), revalidate, MapPage(), revalidate, facetDefs(), FacetKey, Facets (+63 more)

### Community 21 - "requirePageActor"
Cohesion: 0.03
Nodes (67): CorporateDetailPage(), metadata, CorporatesPage(), metadata, AgencyDetailPage(), metadata, AgenciesPage(), metadata (+59 more)

### Community 22 - "package.json"
Cohesion: 0.06
Nodes (47): dependencies, @ai-sdk/anthropic@^4.0.120, @ai-sdk/google@^4.0.139, @ai-sdk/openai@^4.0.134, @ai-sdk/react@^4.0.201, better-auth@^1.7.29, drizzle-orm@^0.45.4, @internationalized/date@^3.12.4 (+39 more)

### Community 23 - "features.spec.ts"
Cohesion: 0.08
Nodes (30): RFC-4180, ACCOUNTS, as(), AUTH_DIR, captureNextAction(), contexts, fillDate(), fillNumber() (+22 more)

### Community 24 - "settings-appearance.tsx"
Cohesion: 0.08
Nodes (44): AccentGloss(), AppearanceRow(), ACCENT_OPTIONS, AccentOption, FONT_SIZES, THEME_CHOICES, ThemeChoice, deviceTheme() (+36 more)

### Community 25 - "lib/seo.ts"
Cohesion: 0.07
Nodes (46): devanagari, generateMetadata(), inter, jakarta, mono, RootLayout(), viewport, dynamicParams (+38 more)

### Community 26 - "component-previews-free.tsx"
Cohesion: 0.13
Nodes (25): CarouselPreviewCard(), Center(), CheckboxPreview(), DataGridPreview(), InlineScaled(), InputOtpPreviewCard(), InputPreviewCard(), PreviewOptions (+17 more)

### Community 27 - "services/home-showcase.ts"
Cohesion: 0.10
Nodes (40): GET(), GET(), parseForm(), PartnerSchema, POST(), revalidateShowcaseRoutes(), POST(), revalidateShowcaseRoutes() (+32 more)

### Community 28 - "settings-storage.tsx"
Cohesion: 0.11
Nodes (23): SortChevron(), AnimatedRow(), FILE_ICONS, FileKind, GENERATED_NAMES, KIND_LABELS, kindForFile(), makeRng() (+15 more)

### Community 29 - "illustrations/index.ts"
Cohesion: 0.16
Nodes (17): AccessDenied(), generateMetadata(), EMPTY_SCENE_SRC, EmptyIllustration(), EmptyIllustrationProps, EmptyIllustrationScene, IllustrationProps, DEFAULT_CORNERS (+9 more)

### Community 30 - "Switch"
Cohesion: 0.25
Nodes (21): SettingsBilling(), CheckState, DesktopReveal(), SettingsDesktop(), SettingsGeneral(), useSettingsModal(), SettingsModal(), PluginsMarketplace() (+13 more)

### Community 31 - "Skeleton"
Cohesion: 0.16
Nodes (19): AdminLoading(), WorkspaceLoading(), AwardsLoading(), GalleryLoading(), ImpactLoading(), PublicSectionLoading(), NewsDetailLoading(), NewsLoading() (+11 more)

### Community 32 - "[slug]/page.tsx"
Cohesion: 0.14
Nodes (20): dynamicParams, Fact(), generateMetadata(), generateStaticParams(), MILESTONE_CHIP, projectDescription(), ProjectDetailPage(), RecordPara() (+12 more)

### Community 33 - "accent.ts"
Cohesion: 0.09
Nodes (33): ACCENT_CHANGE_EVENT, ACCENT_HUES, ACCENT_SHADES, ACCENT_STORAGE_KEY, AccentChangeDetail, AccentChangeSource, accentCssSnippet(), AccentRamp (+25 more)

### Community 34 - "devDependencies"
Cohesion: 0.06
Nodes (31): eslintConfig, devDependencies, drizzle-kit@^0.31.11, eslint@^10, eslint-config-next@16.5.0, tsx@^4.23.15, @types/leaflet@^1.9.23, @types/node@^22.20.7 (+23 more)

### Community 35 - "home-landing.tsx"
Cohesion: 0.08
Nodes (30): handleSave(), BEN_BANDS, BLOCK_SHAPES, BUDGET_BANDS, CHART_PALETTE, FUNDING_KEYS, HomeStats, MapMetricMode (+22 more)

### Community 36 - "settings-git.tsx"
Cohesion: 0.06
Nodes (55): 2. Installed BoardUI Components, Application Modules (`src/components/application/`), AuthCard(), AuthCardProps, AuthLayout, AuthMode, COPY, AuthMediaCarousel() (+47 more)

### Community 37 - "settings-modal.tsx"
Cohesion: 0.12
Nodes (17): SettingsModalContext, SettingsModalContextValue, IconComponent, NAV_GROUPS, NavEntry, PAGE_TITLES, SettingsModalProps, SettingsPage (+9 more)

### Community 38 - "admin/projects/[id]/page.tsx"
Cohesion: 0.20
Nodes (21): loadProjectWorkItem(), AdminProjectDetail(), LongText(), metadata, SUBMISSION_BADGE, TabKey, TABS, DepartmentProjectPage() (+13 more)

### Community 39 - "token-input.tsx"
Cohesion: 0.11
Nodes (26): Bivariant, DefaultToken(), TokenInputChangeReason, Engine, EngineProps, IconComponent, Loaded, Menu (+18 more)

### Community 40 - "bindTokenEditing"
Cohesion: 0.16
Nodes (25): bindTokenEditing(), edit(), insertText(), onBeforeInput(), onCompositionEnd(), onCopy(), onCut(), onDragStart() (+17 more)

### Community 41 - "project-queries.ts"
Cohesion: 0.13
Nodes (25): AdminMapPage(), PROJECT_STATUSES, READINESS, activeFilterChips(), baseFrom(), conditions(), dateOrUndef(), facet() (+17 more)

### Community 42 - "steps"
Cohesion: 0.07
Nodes (26): concurrency, cancel-in-progress, group, env, name, runs-on, steps, timeout-minutes (+18 more)

### Community 43 - "seed.ts"
Cohesion: 0.20
Nodes (13): dotenv@^18.0.10, dotenv, connect(), ScriptDb, DbHandle, ensurePartnerLogins(), OFFICIAL_PARTNER_LOGINS, PartnerLoginSpec (+5 more)

### Community 44 - "explorer.tsx"
Cohesion: 0.32
Nodes (15): AXIS, axisFmt(), BarView(), CompareView(), DATA_COLORS, DonutView(), Frame(), StackedView() (+7 more)

### Community 45 - "common.tsx"
Cohesion: 0.06
Nodes (72): AdminAwardsPage(), metadata, AdminNewsPage(), metadata, AdminPartnerPortalsPage(), metadata, AdminSuccessStoriesPage(), metadata (+64 more)

### Community 47 - "services/partner.ts"
Cohesion: 0.09
Nodes (30): metadata, NewPartnershipPage(), TransitionOption, listProjectDocuments(), discoverProjects(), DiscoverySort, Facet, getPartnerProject() (+22 more)

### Community 48 - "hero-rays.tsx"
Cohesion: 0.12
Nodes (19): COLOR_KEYS, compile(), HERO_RAYS_COLOR_KEYS, HERO_RAYS_CONTROLS, HERO_RAYS_DEFAULTS, HERO_RAYS_PRESETS, HERO_RAYS_UNIFORM_KEYS, HeroRaysConfig (+11 more)

### Community 49 - "seed.ts"
Cohesion: 0.39
Nodes (7): ago(), d(), {db, close}, main(), reset(), uuid(), partnership

### Community 50 - "services/department.ts"
Cohesion: 0.14
Nodes (26): EditProposalPage(), metadata, metadata, NewProposalPage(), EMPTY_WIZARD, WizardValues, canAccessDepartment(), deptDashboard() (+18 more)

### Community 51 - "app-shell.tsx"
Cohesion: 0.17
Nodes (17): AppShell(), IconComponent, STARTER_SITE_PREFIX, useStarterBase(), useStarterSelected(), CatalogTier, NotificationBell(), ProOfferCard() (+9 more)

### Community 52 - "toast.tsx"
Cohesion: 0.11
Nodes (25): NotificationAction, NotificationAvatar, NotificationPosition, NotificationStatus, emit(), IconComponent, listeners, ownerListeners (+17 more)

### Community 53 - "important-alerts-card.tsx"
Cohesion: 0.18
Nodes (17): Alert, ALERT_KINDS, alertDate(), AlertKind, IconComponent, ImportantAlertsCard(), weekAlerts(), BASE_WEEK_START (+9 more)

### Community 54 - "rbac.ts"
Cohesion: 0.04
Nodes (70): vitest, {db, close}, email, main(), AccountPage(), metadata, metadata, AdminLayout() (+62 more)

### Community 55 - "refdjksvbhdvhvdbbfdvsb/page.tsx"
Cohesion: 0.20
Nodes (14): metadata, QUICK_LINKS, DEMO_SCRIPT, FEATURES, FILES, HOW_TO, LEGACY_HIDDEN_ROLES, PARTNER_ACCOUNTS (+6 more)

### Community 56 - "reports.ts"
Cohesion: 0.12
Nodes (25): aggregate, AuditFilters, buildReport(), Cell, ColumnKind, csvCell(), display(), ExportFormat (+17 more)

### Community 57 - "components-index.ts"
Cohesion: 0.18
Nodes (10): blocks, charts, COMPONENT_SECTIONS, components, Entry, foundations, generativeUi, TEAM_SETTINGS_PAGE_ENTRIES (+2 more)

### Community 58 - "settings-plugins-parts.tsx"
Cohesion: 0.08
Nodes (34): MeterPreviewCard(), ProgressPreviewCard(), IconComponent, INSTALLED_PLUGINS, InstalledPlugin, Plugin, PLUGIN_CATALOG, PLUGIN_CATEGORIES (+26 more)

### Community 59 - "token-input-view.ts"
Cohesion: 0.18
Nodes (21): TextRange, createTokenView(), hostFor(), hostOf(), lengthOf(), offsetOf(), pointAt(), read() (+13 more)

### Community 60 - "guide-host.tsx"
Cohesion: 0.31
Nodes (11): 1. Public Portal (`src/app/(public)/`), PublicLayout(), PopoverFooter(), findTourTarget(), GuideHost(), isTypingTarget(), isVisible(), subscribeNoop() (+3 more)

### Community 61 - "guide-host.tsx"
Cohesion: 0.20
Nodes (9): FAQ, GLOSSARY, GuidePlacement, GuideStep, LIFECYCLE, ROLE_GUIDES, RoleGuide, SHELL_FALLBACKS (+1 more)

### Community 62 - "switch-card.tsx"
Cohesion: 0.43
Nodes (6): IconComponent, SwitchCard(), SwitchCardProps, SwitchShape, SwitchSize, SwitchTrack()

### Community 63 - "DataGrid"
Cohesion: 0.18
Nodes (17): DataGrid(), commitCell(), commitEdits(), copy(), copySelectedRows(), deleteSelectedRows(), exportCsv(), keyDown() (+9 more)

### Community 64 - "dashboard-team-links.ts"
Cohesion: 0.16
Nodes (15): DashboardNavTab, DashboardSidebar(), IconComponent, TEAM_MENU_LINKS, TEAM_SETTINGS_BASE, TEAM_SETTINGS_PAGES, TEAM_SUPPORT_PAGE, teamMenuLinks() (+7 more)

### Community 65 - "createTokenEngine"
Cohesion: 0.21
Nodes (21): caretAt(), createTokenEngine(), choose(), commit(), end(), enter(), insertAt(), markSelected() (+13 more)

### Community 66 - "scripts"
Cohesion: 0.10
Nodes (20): scripts, build, build:node, cf:build, db:create-admin, db:generate, db:import-official, db:migrate (+12 more)

### Community 67 - "date-range-picker.tsx"
Cohesion: 0.06
Nodes (57): @internationalized/date, react-aria-components, ColorPickerPreviewCard(), PRESETS, DateCalendarPreviewCard(), ColorPicker(), ColorPickerProps, ColorWell() (+49 more)

### Community 68 - "settings-desktop-shortcut.tsx"
Cohesion: 0.18
Nodes (13): CommandPalettePreviewCard(), ROWS, DesktopRow(), DEFAULT_SHORTCUT, DesktopShortcutRow(), keyName(), MODIFIER_KEYS, modifiersOf() (+5 more)

### Community 69 - "agent-chat.tsx"
Cohesion: 0.22
Nodes (15): AgentChat(), deriveTitle(), EmptyState(), headerTitle(), ChatThreadSummary, messageText(), newThreadId(), orderThreads() (+7 more)

### Community 70 - "cx"
Cohesion: 0.07
Nodes (66): ACTION_BUTTON, AgentChatActions(), AgentChatActionsProps, AccountMenu(), AgentChatHistory(), AgentChatHistoryProps, formatBytes(), measureStoredBytes() (+58 more)

### Community 71 - "SearchField"
Cohesion: 0.24
Nodes (12): IconComponent, SearchField(), FilterBar(), FilterOption, MultiFilterDef, FacetDef, FacetOption, DebouncedText() (+4 more)

### Community 72 - "token-input-model.ts"
Cohesion: 0.20
Nodes (13): onSelectionChange(), defaultCodec, isToken(), nextId(), normalizeValue(), offsetOfToken(), removedTokens(), reserveId() (+5 more)

### Community 73 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 74 - "authz.ts"
Cohesion: 0.06
Nodes (55): drizzle-orm, server-only, metadata, metadata, STATUSES, SUBJECTS, metadata, sectorLabels (+47 more)

### Community 75 - "token-input-editing.ts"
Cohesion: 0.23
Nodes (13): crossToken(), onKeyDown(), charLength(), deletionTarget(), EditDetails, EditingHost, escapeHtml(), isApple() (+5 more)

### Community 77 - "settings-developer.tsx"
Cohesion: 0.13
Nodes (30): DEVELOPER_CONFIG_PATH, DEVELOPER_DEFAULTS, DEVELOPER_INITIAL, DEVELOPER_LOG_LEVELS, DEVELOPER_LOGS_PATH, DEVELOPER_SERVER_ADDRESS, DEVELOPER_SERVER_PORT, DEVELOPER_TOKEN_ACCESS (+22 more)

### Community 78 - "useDirection"
Cohesion: 0.27
Nodes (14): Mechanics, Foundations (`src/components/foundations/`), Rules, ComboBox(), CommandPalette(), SelectList(), SuggestionMenu(), Direction (+6 more)

### Community 79 - "mfa-client.tsx"
Cohesion: 0.12
Nodes (32): MfaCard(), confirmEnrollment(), handleDisable(), startEnrollment(), MfaClient(), handleSkip(), submitCode(), InputOtp() (+24 more)

### Community 80 - "data-grid.tsx"
Cohesion: 0.17
Nodes (12): Bounds, DataGridProps, GridFilters(), GridScrollFade(), GridToolbarContent(), GridTransaction, menuTrigger, Range (+4 more)

### Community 81 - "cx"
Cohesion: 0.25
Nodes (11): FILES, TokenInputPreviewCard(), AnimatedLabel(), NAV_BUTTON, WeekRangePill(), McpMark(), ChevronLeft16(), ChevronRight16() (+3 more)

### Community 82 - "dashboard-team-menu.tsx"
Cohesion: 0.24
Nodes (12): Collapsible(), DashboardTeamMenu(), Group(), GROUPS, IconComponent, MenuGroup, MenuRow, mobileSnapshot() (+4 more)

### Community 83 - "agent-log.tsx"
Cohesion: 0.09
Nodes (26): branchTransition(), LogRow(), REVEAL_MASK, RevealTickerOptions, RowConnector(), SOFT_EASE, TAIL_TRANSITION, UNIT_ANIMATE (+18 more)

### Community 84 - "@remixicon/react"
Cohesion: 0.06
Nodes (47): @remixicon/react, DateRangeFilter(), iso(), CatalogCard(), CatalogTierFilter(), ComponentsCatalog(), hasImage(), livePreview() (+39 more)

### Community 85 - "tree-view.tsx"
Cohesion: 0.23
Nodes (11): TreeViewPreview(), AnimatedTreeCollection(), AnimatedTreeRow(), IconComponent, TREE_VIEW_RENDERER, TreeGuides(), TreeState, TreeView() (+3 more)

### Community 86 - "file-upload.tsx"
Cohesion: 0.26
Nodes (12): DEFAULT_EXTENSIONS, DefaultFileIcon(), extensionFor(), FileUpload(), FileUploadProps, formatFileSize(), ringPath(), staggerContainer() (+4 more)

### Community 87 - "en.ts"
Cohesion: 0.24
Nodes (10): en, enExplore, enTax, hiExplore, hiTax, hi, enPwa, enSeo (+2 more)

### Community 88 - "template-copy.tsx"
Cohesion: 0.15
Nodes (10): CopyContext, CopySettings, dataProps, dataText, MenuContext, renderProps, TemplateCopyTranslator, textProps (+2 more)

### Community 89 - "fund-workspace.tsx"
Cohesion: 0.11
Nodes (37): CommandCentre(), metadata, CollapsibleSection(), CHART_COLORS, csvEscape(), downloadCsv(), ENTRY_TYPE_LABEL, ExecutiveCsrWorkbench() (+29 more)

### Community 90 - "Ramgarh CSR Connect"
Cohesion: 0.13
Nodes (15): Current context for discussion, Demo accounts (demo database only), District coverage, Documentation, Important boundaries, License and use, Project lifecycle, Quick start (+7 more)

### Community 91 - "README.md"
Cohesion: 0.17
Nodes (7): 1. Tech Stack, 2. User Roles (9 Roles), 3. Core Project Lifecycle, 4. Environment & Scripts, Ramgarh CSR Connect — Project Overview & Context, 1. Stylesheets & Tokens, BoardUI Design System Reference

### Community 92 - "Sector"
Cohesion: 0.19
Nodes (18): SECTOR_COLOR_VAR, DistrictMapInner(), esc(), MapBlock, MapPoint, Inner, ProjectCardData, ProjectStoryItem (+10 more)

### Community 93 - "environment"
Cohesion: 0.16
Nodes (14): environment, APP_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL, DATABASE_DRIVER, DATABASE_URL, DEMO_MODE, EMAIL_API_KEY (+6 more)

### Community 94 - "agent-chat.tsx"
Cohesion: 0.15
Nodes (8): ai@^7.1.5, ai, ANSWERS, DemoAnswer, pickDemoAnswer(), DemoTransport, lastUserText(), SwitchingTransport

### Community 95 - "data-grid-example.tsx"
Cohesion: 0.18
Nodes (10): DataGridColumn, ACCOUNTS, COLUMNS, DataGridExample(), FIRST_ROWS, makeRows(), OWNERS, REGIONS (+2 more)

### Community 96 - "context-menu.tsx"
Cohesion: 0.13
Nodes (18): ContextMenu(), ContextMenuItem(), ContextMenuItemProps, ContextMenuProps, ContextMenuSection(), ContextMenuSectionProps, ContextMenuSeparator(), ContextMenuSubmenu() (+10 more)

### Community 97 - "cx.ts"
Cohesion: 0.17
Nodes (8): ContextMenuPreviewCard(), ROWS, ProgressiveImage(), ProgressiveImageProps, TEXT_FAMILIES, TEXT_STYLE_SUFFIXES, TEXT_WEIGHTS, twMerge

### Community 98 - "project-filters.tsx"
Cohesion: 0.19
Nodes (17): FacetOption, FilterBarFacets, ProjectFilterBar(), AccordionPreviewCard(), Accordion(), AccordionContext, AccordionContextValue, AccordionItem() (+9 more)

### Community 99 - "command-palette.tsx"
Cohesion: 0.18
Nodes (10): CommandPaletteItem(), CommandPaletteItemProps, CommandPaletteProps, CommandPaletteSection(), CommandPaletteSectionProps, HighlightAnchor(), HighlightContext, IconComponent (+2 more)

### Community 100 - "2. Database Tables"
Cohesion: 0.18
Nodes (10): 1. PostgreSQL Enums (`src/server/db/schema.ts`), 2. Database Tables, 3. Workflow Transitions & Guards (`src/server/workflow.ts`), Auth & RBAC, Database Schema, RBAC Matrix & Workflow Rules, Engagement, Partnerships & Monitoring, Master Data & Organizations, Platform (+2 more)

### Community 101 - "Avatar"
Cohesion: 0.15
Nodes (17): AccountMenuContent(), AvatarColor, Collapsible(), DashboardUserMenu(), subscribeMobileQuery(), UserMenuItem(), UserRow, USERS (+9 more)

### Community 102 - "agent-chat-message.tsx"
Cohesion: 0.27
Nodes (10): ActionButton(), AgentMessage(), AgentMessageProps, formatAgo(), Line, LINE_HIDDEN, LINE_SHOWN, LINE_TRANSITION (+2 more)

### Community 103 - "trigger-match.ts"
Cohesion: 0.23
Nodes (12): characterPattern(), DismissedMatch, findTriggerMatch(), fullWidth, isAtBoundary(), isValidQuery(), lookBehind(), normalizeTriggerText() (+4 more)

### Community 104 - "drawer.tsx"
Cohesion: 0.20
Nodes (10): Drawer(), DrawerPlacement, DrawerProps, DrawerSize, styles, ModalBodyProps, ModalDialog(), ModalHeaderProps (+2 more)

### Community 105 - "button.tsx"
Cohesion: 0.08
Nodes (30): ForgotPasswordPage(), Kind, TypeLabels, TYPES, ResetForm(), ResetPasswordPage(), ButtonLinkProps, ButtonSize (+22 more)

### Community 106 - "agent-composer.tsx"
Cohesion: 0.31
Nodes (8): AgentComposer(), AgentComposerProps, shortModel(), StatusItem(), ComposerLoader(), ComposerLoaderProps, DEFAULT_COLORS, hexTriplet()

### Community 107 - "free-landing-previews.tsx"
Cohesion: 0.24
Nodes (9): DataTableExample(), formatPrice(), initialsOf(), AgentThinkingPreview(), DataTablePreview(), DocumentPluginIcon(), DropdownPreview(), FileUploadPreview() (+1 more)

### Community 108 - "switch.tsx"
Cohesion: 0.27
Nodes (8): formatBirthDate(), MONTHS, SavableInput(), SettingsProfile(), SettingsValueField(), SwitchProps, switchSizes, SwitchVisualState

### Community 109 - "link-button.tsx"
Cohesion: 0.24
Nodes (9): IconComponent, LinkButtonAnchorProps, LinkButtonBaseProps, LinkButtonButtonProps, LinkButtonProps, LinkButtonSize, linkButtonStyles, LinkButtonVariant (+1 more)

### Community 110 - "counter.tsx"
Cohesion: 0.43
Nodes (5): DrawerPreviewCard(), Counter(), CounterColor, CounterProps, styles

### Community 111 - "tooltip.tsx"
Cohesion: 0.29
Nodes (6): PopoverPreviewCard(), sizes, TOOLTIP_CARETS, TooltipProps, TooltipSize, TooltipTriggerProps

### Community 112 - "chip.tsx"
Cohesion: 0.29
Nodes (6): TagGroupPreviewCard(), TOPICS, CHIP_COLORS, ChipProps, ChipVariant, styles

### Community 113 - "button-group.tsx"
Cohesion: 0.25
Nodes (7): ButtonGroup(), ButtonGroupItem(), ButtonGroupItemProps, ButtonGroupProps, ButtonGroupSize, IconComponent, styles

### Community 114 - "checkbox-glyph.tsx"
Cohesion: 0.32
Nodes (6): CheckboxCard(), CheckboxCardProps, CheckboxGlyph(), CheckboxGlyphState, checkboxSizes, ComboBoxItem()

### Community 115 - "slider.tsx"
Cohesion: 0.29
Nodes (7): RangeSlider(), RangeSliderProps, SliderBase(), SliderBaseInternalProps, SliderBaseProps, SliderProps, SliderValue

### Community 116 - "Tooltip"
Cohesion: 0.48
Nodes (7): StatHint(), GridAction(), GridMenuTrigger(), RowActionButton(), RowActionButton(), Tooltip(), TooltipTrigger()

### Community 117 - "carousel.tsx"
Cohesion: 0.48
Nodes (5): Carousel(), CarouselItemProps, CarouselProps, inlineScrollOffset(), scrollOffsetForItem()

### Community 118 - "dashboard/data.ts"
Cohesion: 0.47
Nodes (5): DashboardData, DashboardRange, getDashboardData(), n(), projectRange()

### Community 119 - "Popover"
Cohesion: 0.67
Nodes (5): Popover(), PopoverHeader(), PopoverTrigger(), HelpTip(), InstallAppButton()

### Community 120 - "InputBase"
Cohesion: 0.50
Nodes (4): ComboBoxPreviewCard(), FIELDS, NumberFieldPreviewCard(), InputBase()

### Community 121 - "BoardUI design rules"
Cohesion: 0.25
Nodes (7): BoardUI design rules, Color: semantic tokens only, Components first, Next.js upgrade reminders, Spacing and shape, This is NOT the Next.js you know, Typography: composite utilities only

### Community 122 - "db"
Cohesion: 0.25
Nodes (8): environment, image, restart, volumes, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, db

### Community 123 - "sw.js"
Cohesion: 0.25
Nodes (4): KEEP, PRECACHE_URLS, PRIVATE_PREFIXES, STATIC_PREFIXES

### Community 124 - "openGuide"
Cohesion: 0.60
Nodes (3): GUIDE_EVENT, openGuide(), OpenGuideButton()

### Community 125 - "inputFieldClassName"
Cohesion: 0.67
Nodes (3): FIELDS, TimeFieldPreviewCard(), inputFieldClassName()

### Community 126 - "Chip"
Cohesion: 0.67
Nodes (3): RuleRow(), Chip(), DemoStrip()

### Community 127 - "app"
Cohesion: 0.29
Nodes (7): depends_on, ports, restart, volumes, migrate, condition, app

### Community 128 - "next.config.ts"
Cohesion: 0.29
Nodes (5): newsMediaHeaders, nextConfig, securityHeaders, @opennextjs/cloudflare@^1.20.19, @opennextjs/cloudflare

### Community 129 - "react"
Cohesion: 0.06
Nodes (37): motion, react, RESULTS, SearchFieldPreviewCard(), ToastPreviewCard(), ProLogoMark(), Announcement(), AnnouncementProps (+29 more)

### Community 130 - "http.test.ts"
Cohesion: 0.29
Nodes (3): ACCOUNTS, cookies, Who

### Community 131 - "services"
Cohesion: 0.33
Nodes (5): services, volumes, pgdata, uploads, x-db-url

### Community 132 - "build"
Cohesion: 0.47
Nodes (6): build, DEMO_MODE, args, context, target, build

### Community 133 - "migrate"
Cohesion: 0.33
Nodes (6): condition, db, command, depends_on, restart, migrate

### Community 135 - "GridEditor"
Cohesion: 1.00
Nodes (3): GridEditor(), finish(), keyDown()

### Community 137 - "healthcheck"
Cohesion: 0.40
Nodes (5): healthcheck, interval, retries, test, timeout

### Community 144 - "can"
Cohesion: 0.06
Nodes (132): 4. Services (`src/server/services/`), UserFacingError, saveProposalAction(), uniqueSlug(), updateOrganizationProfileAction(), audit(), assertOwnDepartment(), getDb() (+124 more)

## Knowledge Gaps
- **1 isolated node(s):** `RFC-4180`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1318 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cx` connect `cx` to `settings-rules-parts.tsx`, `Illustration`, `data-table.tsx`, `admin/monitoring/page.tsx`, `PageHeader`, `NumberField`, `stat-cards.tsx`, `Button`, `combobox.tsx`, `BrandMark`, `infographics.tsx`, `dashboard-sidebar.tsx`, `settings-billing-modals.tsx`, `requirePageActor`, `settings-appearance.tsx`, `lib/seo.ts`, `component-previews-free.tsx`, `settings-storage.tsx`, `illustrations/index.ts`, `Switch`, `Skeleton`, `[slug]/page.tsx`, `home-landing.tsx`, `settings-git.tsx`, `settings-modal.tsx`, `admin/projects/[id]/page.tsx`, `token-input.tsx`, `explorer.tsx`, `common.tsx`, `app-shell.tsx`, `toast.tsx`, `important-alerts-card.tsx`, `settings-plugins-parts.tsx`, `guide-host.tsx`, `switch-card.tsx`, `DataGrid`, `date-range-picker.tsx`, `settings-desktop-shortcut.tsx`, `agent-chat.tsx`, `cx`, `SearchField`, `settings-developer.tsx`, `useDirection`, `mfa-client.tsx`, `data-grid.tsx`, `dashboard-team-menu.tsx`, `agent-log.tsx`, `@remixicon/react`, `tree-view.tsx`, `file-upload.tsx`, `fund-workspace.tsx`, `context-menu.tsx`, `cx.ts`, `project-filters.tsx`, `command-palette.tsx`, `Avatar`, `agent-chat-message.tsx`, `drawer.tsx`, `button.tsx`, `agent-composer.tsx`, `free-landing-previews.tsx`, `switch.tsx`, `link-button.tsx`, `counter.tsx`, `tooltip.tsx`, `chip.tsx`, `button-group.tsx`, `checkbox-glyph.tsx`, `slider.tsx`, `Tooltip`, `carousel.tsx`, `Popover`, `InputBase`, `inputFieldClassName`, `Chip`, `react`, `plan-art-flame.tsx`?**
  _High betweenness centrality (0.177) - this node is a cross-community bridge._
- **What connects `RFC-4180` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `settings-rules-parts.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14482758620689656 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `settings-rules-parts.tsx`, `Illustration`, `data-table.tsx`, `PageHeader`, `NumberField`, `stat-cards.tsx`, `Button`, `combobox.tsx`, `server.ts`, `infographics.tsx`, `install-app.tsx`, `dashboard-sidebar.tsx`, `settings-billing-modals.tsx`, `(public)/impact/page.tsx`, `package.json`, `settings-appearance.tsx`, `lib/seo.ts`, `component-previews-free.tsx`, `settings-storage.tsx`, `illustrations/index.ts`, `Switch`, `Skeleton`, `[slug]/page.tsx`, `accent.ts`, `home-landing.tsx`, `settings-git.tsx`, `settings-modal.tsx`, `admin/projects/[id]/page.tsx`, `token-input.tsx`, `explorer.tsx`, `common.tsx`, `hero-rays.tsx`, `app-shell.tsx`, `toast.tsx`, `important-alerts-card.tsx`, `rbac.ts`, `settings-plugins-parts.tsx`, `guide-host.tsx`, `switch-card.tsx`, `dashboard-team-links.ts`, `date-range-picker.tsx`, `settings-desktop-shortcut.tsx`, `agent-chat.tsx`, `cx`, `SearchField`, `authz.ts`, `settings-developer.tsx`, `useDirection`, `mfa-client.tsx`, `data-grid.tsx`, `cx`, `dashboard-team-menu.tsx`, `agent-log.tsx`, `@remixicon/react`, `tree-view.tsx`, `file-upload.tsx`, `template-copy.tsx`, `fund-workspace.tsx`, `Sector`, `data-grid-example.tsx`, `context-menu.tsx`, `cx.ts`, `project-filters.tsx`, `command-palette.tsx`, `Avatar`, `agent-chat-message.tsx`, `drawer.tsx`, `button.tsx`, `agent-composer.tsx`, `free-landing-previews.tsx`, `switch.tsx`, `link-button.tsx`, `counter.tsx`, `tooltip.tsx`, `chip.tsx`, `button-group.tsx`, `checkbox-glyph.tsx`, `slider.tsx`, `carousel.tsx`, `Popover`, `plan-art-flame.tsx`?**
  _High betweenness centrality (0.154) - this node is a cross-community bridge._
- **Should `requireActor` be split into smaller, more focused modules?**
  _Cohesion score 0.024642857142857143 - nodes in this community are weakly interconnected._
- **Why does `next` connect `requireActor` to `next.config.ts`, `Illustration`, `portal-content.ts`, `analytics.ts`, `admin/monitoring/page.tsx`, `PageHeader`, `NumberField`, `Button`, `BrandMark`, `server.ts`, `infographics.tsx`, `projects/route.ts`, `dashboard-sidebar.tsx`, `settings-billing-modals.tsx`, `(public)/impact/page.tsx`, `requirePageActor`, `package.json`, `settings-appearance.tsx`, `lib/seo.ts`, `services/home-showcase.ts`, `illustrations/index.ts`, `[slug]/page.tsx`, `home-landing.tsx`, `admin/projects/[id]/page.tsx`, `explorer.tsx`, `common.tsx`, `services/partner.ts`, `services/department.ts`, `app-shell.tsx`, `toast.tsx`, `rbac.ts`, `refdjksvbhdvhvdbbfdvsb/page.tsx`, `guide-host.tsx`, `dashboard-team-links.ts`, `date-range-picker.tsx`, `cx`, `SearchField`, `authz.ts`, `mfa-client.tsx`, `cx`, `dashboard-team-menu.tsx`, `@remixicon/react`, `fund-workspace.tsx`, `Sector`, `project-filters.tsx`, `button.tsx`, `free-landing-previews.tsx`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Should `Illustration` be split into smaller, more focused modules?**
  _Cohesion score 0.11002331002331002 - nodes in this community are weakly interconnected._