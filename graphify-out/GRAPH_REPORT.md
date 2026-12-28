# Graph Report - csr-portal-ramghar-district  (2026-12-28)

## Corpus Check
- 612 files · ~541,714 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 15 file(s) not represented in the graph (top: (none) 4, .css 3, .example 2)

## Summary
- 4130 nodes · 17349 edges · 109 communities (103 shown, 6 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 295 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5e3c8186`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- notifications/page.tsx
- requireActor
- Illustration
- portal-content.ts
- data-table.tsx
- analytics.ts
- admin/monitoring/page.tsx
- ToneChip
- input.tsx
- important-alerts-card.tsx
- Button
- schema.ts
- services/mfa.ts
- public-shell.tsx
- server.ts
- infographics.tsx
- install-app.tsx
- projects/route.ts
- dashboard-sidebar.tsx
- settings-billing-modals.tsx
- (public)/impact/page.tsx
- next
- package.json
- features.spec.ts
- settings-appearance-preview.tsx
- lib/seo.ts
- views.tsx
- services/home-showcase.ts
- ButtonLink
- illustrations/index.ts
- admin/projects/page.tsx
- Skeleton
- services/public.ts
- accent.ts
- devDependencies
- home-landing.tsx
- settings-git.tsx
- hashPassword
- ButtonLink
- token-input.tsx
- bindTokenEditing
- project-queries.ts
- steps
- seed.ts
- explorer.tsx
- news-manager.tsx
- GalleryCategory
- workflow.ts
- hero-rays.tsx
- seed.ts
- getDb
- actions/department.ts
- toast.tsx
- use-accent-selection.ts
- workspace-layout.tsx
- SegmentedControl
- reports.ts
- components-index.ts
- settings-plugins-parts.tsx
- token-input-view.ts
- public-footer.tsx
- guide-host.tsx
- switch-card.tsx
- data-grid.tsx
- PartnerLayout
- createTokenEngine
- scripts
- date-range-picker.tsx
- department/dashboard/page.tsx
- template-copy.tsx
- cx
- icons.tsx
- token-input-model.ts
- compilerOptions
- db/index.ts
- token-input-editing.ts
- ref_node_fs
- useTemplateCopy
- PaymentMode
- mfa-client.tsx
- settings-appearance.tsx
- agent-log.tsx
- components-catalog.tsx
- en.ts
- AlertBanner
- Ramgarh CSR Connect
- Sector
- environment
- agent-chat.tsx
- useDirection
- react
- notification-center.tsx
- trigger-match.ts
- client.tsx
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

## Communities (109 total, 6 thin omitted)

### Community 0 - "notifications/page.tsx"
Cohesion: 0.20
Nodes (15): GuideCard(), ProfileForm(), AccountPage(), metadata, EDITABLE, metadata, SettingsPage(), MarkReadButton() (+7 more)

### Community 1 - "requireActor"
Cohesion: 0.03
Nodes (175): 3. Server Actions (`src/server/actions/`), 1. Public Portal (`src/app/(public)/`), 2. Authentication & Shared Routes, 3. District Administration Workspace (`src/app/admin/`), 5. Corporate Workspace (`src/app/corporate/`), 6. Implementing Agency Workspace (`src/app/agency/`), Routes, Workspaces & Frontend Map, zod (+167 more)

### Community 2 - "Illustration"
Cohesion: 0.12
Nodes (44): generateMetadata(), AwardsPage(), dynamic, generateMetadata(), ContactPage(), dynamic, generateMetadata(), dynamic (+36 more)

### Community 3 - "portal-content.ts"
Cohesion: 0.07
Nodes (46): 1. Directory Structure, 2. Core Server Modules (`src/server/`), 5. API Route Handlers (`src/app/api/`), Architecture, Backend Modules, Actions, Services & APIs, POST(), EXT_BY_MIME, IMAGE_MIMES, managedKeyFromUrl() (+38 more)

### Community 4 - "data-table.tsx"
Cohesion: 0.04
Nodes (64): react-aria-components, Customer, CUSTOMERS, DataTableExample(), FIRST_NAMES, formatPrice(), initialsOf(), LAST_NAMES (+56 more)

### Community 5 - "analytics.ts"
Cohesion: 0.12
Nodes (34): AnalyticsPage(), metadata, one(), projectListParams(), SP, values(), GROUPS, metadata (+26 more)

### Community 6 - "admin/monitoring/page.tsx"
Cohesion: 0.09
Nodes (72): CAT, CATEGORY_KEYS, CategoryKey, FinancialsPage(), fy(), GroupKey, GROUPS, metadata (+64 more)

### Community 7 - "ToneChip"
Cohesion: 0.08
Nodes (62): AuditLogsPage(), metadata, tone(), BlocksPage(), metadata, toValue(), Unit, VerifiedBadge() (+54 more)

### Community 8 - "input.tsx"
Cohesion: 0.05
Nodes (67): PasswordForm(), RuleEditor(), RulesEditorShell(), WorkflowEditor(), ChipColor, animateTag(), ComboBox(), ComboBoxItemProps (+59 more)

### Community 9 - "important-alerts-card.tsx"
Cohesion: 0.08
Nodes (33): describeDelta(), MONTHS, MONTHS_FULL, ORDERS_DATA, OrdersChartCard(), OrdersPoint, ActiveDot(), describeDelta() (+25 more)

### Community 10 - "Button"
Cohesion: 0.06
Nodes (83): AdminGalleryRow, BLOCKS, CATEGORIES, CTA_PRESETS, GalleryManager(), addBatchFiles(), handleBatchUpload(), titleFromFilename() (+75 more)

### Community 11 - "schema.ts"
Cohesion: 0.03
Nodes (64): account, administrativeUnit, adminUnitTypeEnum, auditEvent, awardEntry, contactMessage, csrFundAccount, csrFundAllocation (+56 more)

### Community 12 - "services/mfa.ts"
Cohesion: 0.21
Nodes (15): bucketForStatus(), preSanctionStageLabel(), beginMfaEnrollment(), buildOtpAuthUri(), confirmMfaEnrollment(), decodeBase32(), disableMfaForUser(), generateBase32Secret() (+7 more)

### Community 13 - "public-shell.tsx"
Cohesion: 0.15
Nodes (16): DemoCredentialPreset, DEMO_PRESETS, generateMetadata(), LoginPage(), metadata, MfaPage(), metadata, OfflinePage() (+8 more)

### Community 14 - "server.ts"
Cohesion: 0.07
Nodes (52): ABOUT_ROLE_BADGES, AboutPage(), generateMetadata(), revalidate, AccessibilityPage(), generateMetadata(), revalidate, dynamicParams (+44 more)

### Community 15 - "infographics.tsx"
Cohesion: 0.19
Nodes (18): asFinite(), COPY, copyOf(), DistrictSnapshotInfographic(), DistrictSnapshotStats, financeLanesFrom(), FinanceTrailInfographic(), firstNumber() (+10 more)

### Community 16 - "install-app.tsx"
Cohesion: 0.18
Nodes (16): BeforeInstallPromptEvent, compute(), dismissListeners, InstallBanner(), InstallState, isIosSafari(), isStandalone(), listeners (+8 more)

### Community 17 - "projects/route.ts"
Cohesion: 0.17
Nodes (21): GET(), GET(), GET(), GET(), PUBLIC_REPORTS, GET(), DimensionKey, DIMENSIONS (+13 more)

### Community 18 - "dashboard-sidebar.tsx"
Cohesion: 0.06
Nodes (50): AI_ROWS, CHAT_ROWS, CHAT_TAB, CollapseGlyph(), Collapsible(), DASHBOARD_NAV, DASHBOARD_NAV_TABS, DASHBOARD_ROWS (+42 more)

### Community 19 - "settings-billing-modals.tsx"
Cohesion: 0.06
Nodes (59): MeterPreviewCard(), BILLING_ACCOUNT, BILLING_PLANS, BillingCycle, BillingPlan, BillingPlanId, BillingSubscription, CARD_BRAND_NAMES (+51 more)

### Community 20 - "(public)/impact/page.tsx"
Cohesion: 0.09
Nodes (49): FIN_KEYS, ImpactPage(), revalidate, MapPage(), revalidate, facetDefs(), FacetKey, Facets (+41 more)

### Community 21 - "next"
Cohesion: 0.04
Nodes (59): next, AdminAwardsPage(), metadata, CorporatesPage(), metadata, CommandCentre(), metadata, AdminGalleryPage() (+51 more)

### Community 22 - "package.json"
Cohesion: 0.06
Nodes (47): dependencies, @ai-sdk/anthropic@^4.0.120, @ai-sdk/google@^4.0.139, @ai-sdk/openai@^4.0.134, @ai-sdk/react@^4.0.201, better-auth@^1.7.29, drizzle-orm@^0.45.4, @internationalized/date@^3.12.4 (+39 more)

### Community 23 - "features.spec.ts"
Cohesion: 0.08
Nodes (30): RFC-4180, ACCOUNTS, as(), AUTH_DIR, captureNextAction(), contexts, fillDate(), fillNumber() (+22 more)

### Community 24 - "settings-appearance-preview.tsx"
Cohesion: 0.16
Nodes (20): AccentGloss(), AppearanceRow(), ACCENT_OPTIONS, AccentOption, FONT_SIZES, THEME_CHOICES, ThemeChoice, deviceTheme() (+12 more)

### Community 25 - "lib/seo.ts"
Cohesion: 0.07
Nodes (52): devanagari, generateMetadata(), inter, jakarta, mono, RootLayout(), viewport, dynamicParams (+44 more)

### Community 26 - "views.tsx"
Cohesion: 0.07
Nodes (38): metadata, Page(), metadata, Page(), REPORTABLE, STATUS_TONE, metadata, Page() (+30 more)

### Community 27 - "services/home-showcase.ts"
Cohesion: 0.21
Nodes (20): GET(), move(), deletePartnerPortalAction(), PartnerId, reorderPartnerPortalsAction(), revalidateShowcaseRoutes(), assertContent(), deletePartnerPortal() (+12 more)

### Community 28 - "ButtonLink"
Cohesion: 0.10
Nodes (44): metadata, Page(), metadata, Page(), metadata, Page(), metadata, Page() (+36 more)

### Community 29 - "illustrations/index.ts"
Cohesion: 0.16
Nodes (17): AccessDenied(), generateMetadata(), EMPTY_SCENE_SRC, EmptyIllustration(), EmptyIllustrationProps, EmptyIllustrationScene, IllustrationProps, DEFAULT_CORNERS (+9 more)

### Community 30 - "admin/projects/page.tsx"
Cohesion: 0.23
Nodes (13): AdminMapPage(), metadata, sectorLabels, statusLabels, AdminProjectsPage(), metadata, PROJECT_VIEWS, sectorLabels (+5 more)

### Community 31 - "Skeleton"
Cohesion: 0.13
Nodes (22): AdminLoading(), WorkspaceLoading(), AwardsLoading(), GalleryLoading(), ImpactLoading(), PublicSectionLoading(), MapLoading(), NewsDetailLoading() (+14 more)

### Community 32 - "services/public.ts"
Cohesion: 0.08
Nodes (41): dynamic, HomePage(), faqJsonLd(), cachedQuery(), getPublicPartnerPortals(), getPublicTokrieShowcase(), getHomeSuccessStoriesEnabled(), getPublicGallery() (+33 more)

### Community 33 - "accent.ts"
Cohesion: 0.10
Nodes (29): ACCENT_CHANGE_EVENT, ACCENT_HUES, ACCENT_SHADES, ACCENT_STORAGE_KEY, AccentChangeDetail, AccentChangeSource, accentCssSnippet(), AccentRamp (+21 more)

### Community 34 - "devDependencies"
Cohesion: 0.06
Nodes (30): eslintConfig, devDependencies, drizzle-kit@^0.31.11, eslint@^10, eslint-config-next@16.5.0, tsx@^4.23.15, @types/leaflet@^1.9.23, @types/node@^22.20.7 (+22 more)

### Community 35 - "home-landing.tsx"
Cohesion: 0.07
Nodes (45): handleSave(), BEN_BANDS, BLOCK_SHAPES, BUDGET_BANDS, CHART_PALETTE, FUNDING_KEYS, HomeStats, MapMetricMode (+37 more)

### Community 36 - "settings-git.tsx"
Cohesion: 0.08
Nodes (45): AuthCard(), AuthCardProps, AuthLayout, AuthMode, COPY, AuthMediaSlide, GIT_AUTHOR, GIT_BRANCH_EXAMPLE (+37 more)

### Community 37 - "hashPassword"
Cohesion: 0.29
Nodes (9): {db, close}, email, main(), b64(), derive(), hashPassword(), unb64(), verifyPassword() (+1 more)

### Community 38 - "ButtonLink"
Cohesion: 0.07
Nodes (56): CorporateDetailPage(), metadata, AgencyDetailPage(), metadata, ACTIVITY_LABEL, InterestDetailPage(), metadata, metadata (+48 more)

### Community 39 - "token-input.tsx"
Cohesion: 0.11
Nodes (26): Bivariant, DefaultToken(), TokenInputChangeReason, Engine, EngineProps, IconComponent, Loaded, Menu (+18 more)

### Community 40 - "bindTokenEditing"
Cohesion: 0.16
Nodes (25): bindTokenEditing(), edit(), insertText(), onBeforeInput(), onCompositionEnd(), onCopy(), onCut(), onDragStart() (+17 more)

### Community 41 - "project-queries.ts"
Cohesion: 0.15
Nodes (20): READINESS, baseFrom(), conditions(), dateOrUndef(), facet(), FacetKey, FacetValue, getParam() (+12 more)

### Community 42 - "steps"
Cohesion: 0.07
Nodes (26): concurrency, cancel-in-progress, group, env, name, runs-on, steps, timeout-minutes (+18 more)

### Community 43 - "seed.ts"
Cohesion: 0.20
Nodes (13): dotenv@^18.0.10, dotenv, connect(), ScriptDb, DbHandle, ensurePartnerLogins(), OFFICIAL_PARTNER_LOGINS, PartnerLoginSpec (+5 more)

### Community 44 - "explorer.tsx"
Cohesion: 0.21
Nodes (20): AXIS, axisFmt(), BarView(), CompareView(), DATA_COLORS, DonutView(), Frame(), StackedView() (+12 more)

### Community 45 - "news-manager.tsx"
Cohesion: 0.10
Nodes (44): AdminAwardRow, AwardFilter, AwardsManager(), BLOCKS, CmsEditorBar(), CmsFilterPill(), CmsStat(), CmsToolbar() (+36 more)

### Community 47 - "workflow.ts"
Cohesion: 0.15
Nodes (16): TransitionOption, AssignInput, CommentInput, DeptReviewInput, TransitionInput, transitionKeys, PROJECT_STATUSES, availableTransitions() (+8 more)

### Community 48 - "hero-rays.tsx"
Cohesion: 0.12
Nodes (19): COLOR_KEYS, compile(), HERO_RAYS_COLOR_KEYS, HERO_RAYS_CONTROLS, HERO_RAYS_DEFAULTS, HERO_RAYS_PRESETS, HERO_RAYS_UNIFORM_KEYS, HeroRaysConfig (+11 more)

### Community 49 - "seed.ts"
Cohesion: 0.23
Nodes (10): ago(), d(), {db, close}, main(), reset(), uuid(), partnership, ROLE_PERMISSIONS (+2 more)

### Community 50 - "getDb"
Cohesion: 0.05
Nodes (80): 4. Services (`src/server/services/`), OrganizationRedirect(), NewPartnershipPage(), loadProjectWorkItem(), AdminNewProjectPage(), metadata, EditProposalPage(), metadata (+72 more)

### Community 51 - "actions/department.ts"
Cohesion: 0.12
Nodes (17): 4. Department Workspace (`src/app/department/`), ProposalInput, ProposalSchema, saveProposalAction(), TRANSITIONS_ALLOWED, TransitionSchema, uniqueSlug(), CONTACT_SUBJECTS (+9 more)

### Community 52 - "toast.tsx"
Cohesion: 0.11
Nodes (24): NotificationAction, NotificationAvatar, NotificationPosition, NotificationStatus, emit(), IconComponent, listeners, ownerListeners (+16 more)

### Community 53 - "use-accent-selection.ts"
Cohesion: 0.53
Nodes (5): AccentSelection, getAccentSelection(), subscribeAccent(), getServerSelection(), useAccentSelection()

### Community 54 - "workspace-layout.tsx"
Cohesion: 0.27
Nodes (11): AdminLayout(), DcLayout(), DepartmentLayout(), WorkspaceLayout(), lookup(), ADMIN_NAV, AGENCY_NAV, CORPORATE_NAV (+3 more)

### Community 55 - "SegmentedControl"
Cohesion: 0.30
Nodes (9): NotificationFilters(), DateRangeFilter(), iso(), SegmentedControl(), SegmentedControlItem(), SegmentedControlItemProps, SegmentedControlProps, SegmentedControlVariant (+1 more)

### Community 56 - "reports.ts"
Cohesion: 0.12
Nodes (25): aggregate, AuditFilters, buildReport(), Cell, ColumnKind, csvCell(), display(), ExportFormat (+17 more)

### Community 57 - "components-index.ts"
Cohesion: 0.18
Nodes (10): blocks, charts, COMPONENT_SECTIONS, components, Entry, foundations, generativeUi, TEAM_SETTINGS_PAGE_ENTRIES (+2 more)

### Community 58 - "settings-plugins-parts.tsx"
Cohesion: 0.07
Nodes (41): ProgressPreviewCard(), IconComponent, INSTALLED_PLUGINS, InstalledPlugin, Plugin, PLUGIN_CATALOG, PLUGIN_CATEGORIES, PluginCategory (+33 more)

### Community 59 - "token-input-view.ts"
Cohesion: 0.18
Nodes (21): TextRange, createTokenView(), hostFor(), hostOf(), lengthOf(), offsetOf(), pointAt(), read() (+13 more)

### Community 60 - "public-footer.tsx"
Cohesion: 0.40
Nodes (7): PublicLayout(), FooterDirectory(), FooterGroup, buildFooterGroups(), PublicFooter(), PublicShell(), InstallAppButton()

### Community 61 - "guide-host.tsx"
Cohesion: 0.16
Nodes (17): PopoverFooter(), FAQ, GLOSSARY, GuidePlacement, GuideStep, LIFECYCLE, ROLE_GUIDES, RoleGuide (+9 more)

### Community 62 - "switch-card.tsx"
Cohesion: 0.43
Nodes (6): IconComponent, SwitchCard(), SwitchCardProps, SwitchShape, SwitchSize, SwitchTrack()

### Community 63 - "data-grid.tsx"
Cohesion: 0.04
Nodes (66): NavTabList(), DEFAULT_FOOTER_STATS, DEFAULT_STATS, DELTA_STYLES, DEMO_MONTHS, IconComponent, sparkBarCount(), SparkBars() (+58 more)

### Community 64 - "PartnerLayout"
Cohesion: 0.60
Nodes (3): AgencyLayout(), CorporateLayout(), PartnerLayout()

### Community 65 - "createTokenEngine"
Cohesion: 0.21
Nodes (21): caretAt(), createTokenEngine(), choose(), commit(), end(), enter(), insertAt(), markSelected() (+13 more)

### Community 66 - "scripts"
Cohesion: 0.10
Nodes (20): scripts, build, build:node, cf:build, db:create-admin, db:generate, db:import-official, db:migrate (+12 more)

### Community 67 - "date-range-picker.tsx"
Cohesion: 0.05
Nodes (63): @internationalized/date, ColorPickerPreviewCard(), PRESETS, DateCalendarPreviewCard(), MeetingSchedulePreview(), AnimatedLabel(), NAV_BUTTON, WeekRangePill() (+55 more)

### Community 68 - "department/dashboard/page.tsx"
Cohesion: 0.18
Nodes (16): DepartmentDashboard(), KpiLink(), metadata, STAGE_TO_TAB, DepartmentReportsPage(), metadata, REPORTS, ChartColor (+8 more)

### Community 69 - "template-copy.tsx"
Cohesion: 0.04
Nodes (69): AgentChat(), deriveTitle(), EmptyState(), headerTitle(), ChatThreadSummary, ActionButton(), AgentMessage(), AgentMessageProps (+61 more)

### Community 70 - "cx"
Cohesion: 0.07
Nodes (72): ACTION_BUTTON, AgentChatActions(), AgentChatActionsProps, AccountMenu(), AgentChatHistory(), AgentChatHistoryProps, formatBytes(), measureStoredBytes() (+64 more)

### Community 71 - "icons.tsx"
Cohesion: 0.50
Nodes (3): NAV_ICONS, RemixIcon, NavIconKey

### Community 72 - "token-input-model.ts"
Cohesion: 0.20
Nodes (13): onSelectionChange(), defaultCodec, isToken(), nextId(), normalizeValue(), offsetOfToken(), removedTokens(), reserveId() (+5 more)

### Community 73 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 74 - "db/index.ts"
Cohesion: 0.06
Nodes (65): drizzle-orm, server-only, DashboardData, DashboardRange, getDashboardData(), n(), projectRange(), GET() (+57 more)

### Community 75 - "token-input-editing.ts"
Cohesion: 0.23
Nodes (13): crossToken(), onKeyDown(), charLength(), deletionTarget(), EditDetails, EditingHost, escapeHtml(), isApple() (+5 more)

### Community 77 - "useTemplateCopy"
Cohesion: 0.04
Nodes (116): Application Modules (`src/components/application/`), DeltaPill(), FooterStatCard(), PlainStatCard(), SparklineStatCard(), StatCards(), paintFallbackArt(), PlanArtFlame() (+108 more)

### Community 79 - "mfa-client.tsx"
Cohesion: 0.15
Nodes (22): MfaCard(), confirmEnrollment(), handleDisable(), startEnrollment(), GET(), POST(), MfaClient(), handleSkip() (+14 more)

### Community 80 - "settings-appearance.tsx"
Cohesion: 0.18
Nodes (18): applyTheme(), applyThemeWithTransition(), createBlurCircleMask(), currentTheme(), elementCenter(), installThemeTransitionStyle(), normalizedOrigin(), storedTheme() (+10 more)

### Community 83 - "agent-log.tsx"
Cohesion: 0.15
Nodes (12): branchTransition(), LogRow(), REVEAL_MASK, RevealTickerOptions, RowConnector(), SOFT_EASE, TAIL_TRANSITION, UNIT_ANIMATE (+4 more)

### Community 84 - "components-catalog.tsx"
Cohesion: 0.11
Nodes (22): CatalogCard(), ComponentsCatalog(), hasImage(), livePreview(), PreviewCard(), slugOf(), Tag(), TEMPLATE_EMBEDS (+14 more)

### Community 87 - "en.ts"
Cohesion: 0.24
Nodes (10): en, enExplore, enTax, hiExplore, hiTax, hi, enPwa, enSeo (+2 more)

### Community 89 - "AlertBanner"
Cohesion: 0.06
Nodes (76): RegisterForm(), GridEditor(), finish(), keyDown(), MENU_ITEMS_CONTAINER, Select(), SelectItem(), SelectItemProps (+68 more)

### Community 90 - "Ramgarh CSR Connect"
Cohesion: 0.05
Nodes (34): 1. Tech Stack, 2. User Roles (9 Roles), 3. Core Project Lifecycle, 4. Environment & Scripts, Ramgarh CSR Connect — Project Overview & Context, 1. PostgreSQL Enums (`src/server/db/schema.ts`), 2. Database Tables, 3. Workflow Transitions & Guards (`src/server/workflow.ts`) (+26 more)

### Community 92 - "Sector"
Cohesion: 0.19
Nodes (18): SECTOR_COLOR_VAR, DistrictMapInner(), esc(), MapBlock, MapPoint, Inner, ProjectCardData, ProjectStoryItem (+10 more)

### Community 93 - "environment"
Cohesion: 0.16
Nodes (14): environment, APP_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL, DATABASE_DRIVER, DATABASE_URL, DEMO_MODE, EMAIL_API_KEY (+6 more)

### Community 94 - "agent-chat.tsx"
Cohesion: 0.15
Nodes (8): ai@^7.1.5, ai, ANSWERS, DemoAnswer, pickDemoAnswer(), DemoTransport, lastUserText(), SwitchingTransport

### Community 96 - "useDirection"
Cohesion: 0.05
Nodes (54): AuthMediaCarousel(), NEXT_PHASE, Phase, CommandPalettePreviewCard(), ROWS, TreeViewPreview(), Carousel(), CarouselItemProps (+46 more)

### Community 98 - "react"
Cohesion: 0.06
Nodes (54): react, @remixicon/react, describeAgent(), SessionRow, SessionsCard(), PublicError(), FacetOption, FilterBarFacets (+46 more)

### Community 101 - "notification-center.tsx"
Cohesion: 0.05
Nodes (51): STARTER_NOTIFICATIONS, STARTER_UNREAD_COUNT, Collapsible(), DashboardTeamMenu(), Group(), GROUPS, IconComponent, MenuGroup (+43 more)

### Community 103 - "trigger-match.ts"
Cohesion: 0.23
Nodes (12): characterPattern(), DismissedMatch, findTriggerMatch(), fullWidth, isAtBoundary(), isValidQuery(), lookBehind(), normalizeTriggerText() (+4 more)

### Community 105 - "client.tsx"
Cohesion: 0.09
Nodes (39): Mechanics, Foundations (`src/components/foundations/`), Rules, ForgotPasswordPage(), LoginForm(), Kind, TypeLabels, TYPES (+31 more)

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
Nodes (107): motion, CarouselPreviewCard(), Center(), CheckboxPreview(), InlineScaled(), InputOtpPreviewCard(), InputPreviewCard(), PreviewOptions (+99 more)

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

### Community 137 - "healthcheck"
Cohesion: 0.40
Nodes (5): healthcheck, interval, retries, test, timeout

### Community 144 - "can"
Cohesion: 0.08
Nodes (90): UserFacingError, deptTransitionAction(), audit(), assertOwnDepartment(), withTransaction(), notifyRoles(), notifyUsers(), assertPermission() (+82 more)

## Knowledge Gaps
- **1 isolated node(s):** `RFC-4180`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1317 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cx` connect `cx` to `cx.ts`, `Illustration`, `data-table.tsx`, `admin/monitoring/page.tsx`, `ToneChip`, `input.tsx`, `important-alerts-card.tsx`, `Button`, `public-shell.tsx`, `server.ts`, `infographics.tsx`, `dashboard-sidebar.tsx`, `settings-billing-modals.tsx`, `(public)/impact/page.tsx`, `next`, `settings-appearance-preview.tsx`, `lib/seo.ts`, `views.tsx`, `ButtonLink`, `illustrations/index.ts`, `Skeleton`, `home-landing.tsx`, `settings-git.tsx`, `ButtonLink`, `token-input.tsx`, `explorer.tsx`, `news-manager.tsx`, `toast.tsx`, `SegmentedControl`, `settings-plugins-parts.tsx`, `public-footer.tsx`, `guide-host.tsx`, `switch-card.tsx`, `data-grid.tsx`, `date-range-picker.tsx`, `template-copy.tsx`, `useTemplateCopy`, `mfa-client.tsx`, `settings-appearance.tsx`, `agent-log.tsx`, `components-catalog.tsx`, `AlertBanner`, `useDirection`, `react`, `notification-center.tsx`, `client.tsx`?**
  _High betweenness centrality (0.175) - this node is a cross-community bridge._
- **What connects `RFC-4180` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `requireActor` be split into smaller, more focused modules?**
  _Cohesion score 0.02938937109791381 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `cx.ts`, `Illustration`, `data-table.tsx`, `ToneChip`, `input.tsx`, `important-alerts-card.tsx`, `Button`, `public-shell.tsx`, `server.ts`, `infographics.tsx`, `install-app.tsx`, `dashboard-sidebar.tsx`, `settings-billing-modals.tsx`, `(public)/impact/page.tsx`, `next`, `package.json`, `settings-appearance-preview.tsx`, `lib/seo.ts`, `ButtonLink`, `illustrations/index.ts`, `Skeleton`, `home-landing.tsx`, `settings-git.tsx`, `ButtonLink`, `token-input.tsx`, `explorer.tsx`, `news-manager.tsx`, `hero-rays.tsx`, `toast.tsx`, `use-accent-selection.ts`, `workspace-layout.tsx`, `SegmentedControl`, `settings-plugins-parts.tsx`, `public-footer.tsx`, `guide-host.tsx`, `switch-card.tsx`, `data-grid.tsx`, `PartnerLayout`, `date-range-picker.tsx`, `template-copy.tsx`, `cx`, `icons.tsx`, `db/index.ts`, `useTemplateCopy`, `mfa-client.tsx`, `settings-appearance.tsx`, `agent-log.tsx`, `components-catalog.tsx`, `AlertBanner`, `Sector`, `useDirection`, `notification-center.tsx`, `client.tsx`?**
  _High betweenness centrality (0.158) - this node is a cross-community bridge._
- **Should `Illustration` be split into smaller, more focused modules?**
  _Cohesion score 0.12401693889897157 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `next.config.ts`, `notifications/page.tsx`, `requireActor`, `portal-content.ts`, `Illustration`, `analytics.ts`, `admin/monitoring/page.tsx`, `ToneChip`, `data-table.tsx`, `input.tsx`, `Button`, `public-shell.tsx`, `server.ts`, `projects/route.ts`, `dashboard-sidebar.tsx`, `settings-billing-modals.tsx`, `(public)/impact/page.tsx`, `package.json`, `lib/seo.ts`, `views.tsx`, `services/home-showcase.ts`, `ButtonLink`, `illustrations/index.ts`, `admin/projects/page.tsx`, `services/public.ts`, `home-landing.tsx`, `ButtonLink`, `explorer.tsx`, `news-manager.tsx`, `workflow.ts`, `getDb`, `actions/department.ts`, `toast.tsx`, `SegmentedControl`, `public-footer.tsx`, `guide-host.tsx`, `date-range-picker.tsx`, `department/dashboard/page.tsx`, `template-copy.tsx`, `cx`, `db/index.ts`, `mfa-client.tsx`, `components-catalog.tsx`, `AlertBanner`, `Sector`, `react`, `notification-center.tsx`, `client.tsx`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Should `portal-content.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07184325108853411 - nodes in this community are weakly interconnected._