'use client';

import {useEffect, useMemo, useState} from 'react';
import Link from 'next/link';
import {
  RiArrowLeftSLine,
  RiArrowRightLine,
  RiArrowRightSLine,
  RiArrowRightUpLine,
  RiAwardLine,
  RiBuilding2Line,
  RiCalendarLine,
  RiCheckboxCircleLine,
  RiFilter3Line,
  RiFullscreenLine,
  RiGroupLine,
  RiImageLine,
  RiMapPinLine,
  RiNotification3Line,
  RiRestartLine,
  RiStarLine,
} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {SearchField} from '@/components/base/search-field/search-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {EmptyStateCard, PortalPanel, ProjectStatusBadge, ToneChip} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {ProgressBar} from '@/components/ui/progress';
import {formatDate, formatINRCompact, formatNumber} from '@/lib/format';
import {useLocale, useT} from '@/lib/i18n/client';
import type {Locale} from '@/lib/i18n/config';
import type {ProjectStatus, Sector} from '@/server/db/schema';
import type {PublicAwardRow} from '@/components/public/awards-board';
import type {PublicNewsRow} from '@/components/public/news-board';
import type {PublicGalleryRecord, PublicSuccessStoryRecord} from '@/server/services/portal-content';
import {cx} from '@/utils/cx';

export interface StoryIndicator {
  id: string;
  name: string;
  unit: string;
  baseline: number | null;
  target: number | null;
  actual: number | null;
  periodEnd: string | null;
}

export interface ProjectStoryItem {
  id: string;
  slug: string;
  referenceNumber: string;
  title: string;
  sector: Sector;
  status: ProjectStatus;
  blockName: string;
  blockNameHi: string | null;
  departmentName: string;
  summary: string;
  estimatedBudget: number;
  verifiedSpent: number;
  committed: number;
  targetBeneficiaries: number | null;
  progressPct: number | null;
  fy: string | null;
  partnerNames: string[];
  indicators: StoryIndicator[];
  imageSrc: string;
  imageAlt: string;
}

type StoryTab = 'ALL' | 'PROJECTS' | 'AWARDS' | 'COMMUNITY' | 'BULLETINS';

const TAB_DEFS: Array<{id: StoryTab; en: string; hi: string}> = [
  {id: 'ALL', en: 'All Stories', hi: 'सभी कहानियाँ'},
  {id: 'PROJECTS', en: 'Project Stories', hi: 'परियोजना कहानियाँ'},
  {id: 'AWARDS', en: 'Awards & Partners', hi: 'पुरस्कार एवं साझेदार'},
  {id: 'COMMUNITY', en: 'Field & Community', hi: 'क्षेत्रीय एवं समुदाय'},
  {id: 'BULLETINS', en: 'Milestones & Updates', hi: 'प्रमुख उपलब्धियाँ एवं सूचनाएँ'},
];

const NEWS_TONE: Record<string, 'info' | 'warning' | 'accent' | 'success'> = {
  ANNOUNCEMENT: 'accent',
  UPDATE: 'success',
  CIRCULAR: 'info',
  NOTICE: 'warning',
  EVENT: 'accent',
  PRESS_RELEASE: 'info',
};

const NEWS_LABEL: Record<string, {en: string; hi: string}> = {
  ANNOUNCEMENT: {en: 'Announcement', hi: 'घोषणा'},
  UPDATE: {en: 'Update', hi: 'अपडेट'},
  CIRCULAR: {en: 'Circular', hi: 'परिपत्र'},
  NOTICE: {en: 'Notice', hi: 'सूचना'},
  EVENT: {en: 'Event', hi: 'कार्यक्रम'},
  PRESS_RELEASE: {en: 'Press Release', hi: 'प्रेस विज्ञप्ति'},
};

export function SuccessStoriesBoard({
  curatedStories,
  projectStories,
  awards,
  fieldGallery,
  newsItems,
  blocks,
  locale: propLocale,
}: {
  curatedStories: PublicSuccessStoryRecord[];
  projectStories: ProjectStoryItem[];
  awards: PublicAwardRow[];
  fieldGallery: PublicGalleryRecord[];
  newsItems: PublicNewsRow[];
  blocks: string[];
  locale: Locale;
}) {
  const ctxLocale = useLocale();
  const t = useT();
  const isHi = (ctxLocale || propLocale) === 'hi';

  const [tab, setTab] = useState<StoryTab>('ALL');
  const [query, setQuery] = useState('');
  const [block, setBlock] = useState('ALL');
  const [sector, setSector] = useState('ALL');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [activeCurated, setActiveCurated] = useState<PublicSuccessStoryRecord | null>(null);
  const [curatedPhotoIdx, setCuratedPhotoIdx] = useState(0);

  const q = query.trim().toLowerCase();

  const filteredCurated = useMemo(() => {
    return curatedStories.filter((s) => {
      if (block !== 'ALL' && (s.blockName ?? '') !== block) return false;
      if (q) {
        const hay = `${s.title} ${s.titleHi ?? ''} ${s.summary} ${s.summaryHi ?? ''} ${s.storyBody ?? ''} ${s.partnerName ?? ''} ${s.blockName ?? ''} ${s.category} ${s.impactMetric ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [curatedStories, block, q]);

  const filteredProjects = useMemo(() => {
    return projectStories.filter((p) => {
      if (block !== 'ALL' && p.blockName !== block) return false;
      if (sector !== 'ALL' && p.sector !== sector) return false;
      if (q) {
        const hay = `${p.title} ${p.referenceNumber} ${p.blockName} ${p.departmentName} ${p.summary} ${p.partnerNames.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projectStories, block, sector, q]);

  const filteredAwards = useMemo(() => {
    return awards.filter((a) => {
      if (block !== 'ALL' && (a.blockName ?? '') !== block) return false;
      if (q) {
        const hay = `${a.title} ${a.titleHi ?? ''} ${a.category} ${a.recipientName} ${a.projectTitle ?? ''} ${a.blockName ?? ''} ${a.summary} ${a.summaryHi ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [awards, block, q]);

  const filteredGallery = useMemo(() => {
    return fieldGallery.filter((g) => {
      if (block !== 'ALL' && (g.blockName ?? '') !== block) return false;
      if (q) {
        const hay = `${g.title} ${g.titleHi ?? ''} ${g.caption ?? ''} ${g.captionHi ?? ''} ${g.blockName ?? ''} ${g.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [fieldGallery, block, q]);

  const filteredNews = useMemo(() => {
    return newsItems.filter((n) => {
      if (q) {
        const hay = `${n.title} ${n.titleHi ?? ''} ${n.summary} ${n.summaryHi ?? ''} ${n.category} ${n.referenceCode ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [newsItems, q]);

  const sectorsPresent = useMemo(
    () => Array.from(new Set(projectStories.map((p) => p.sector))),
    [projectStories],
  );

  const activePhoto = lightboxIdx !== null ? filteredGallery[lightboxIdx] ?? null : null;

  useEffect(() => {
    if (lightboxIdx === null || filteredGallery.length <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setLightboxIdx((i) => (i === null ? 0 : (i - 1 + filteredGallery.length) % filteredGallery.length));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setLightboxIdx((i) => (i === null ? 0 : (i + 1) % filteredGallery.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, filteredGallery.length]);

  const totalBeneficiaries = useMemo(
    () => projectStories.reduce((s, p) => s + (p.targetBeneficiaries ?? 0), 0),
    [projectStories],
  );

  const featured = filteredProjects[0] ?? null;
  const remainingProjects = tab === 'ALL' && featured ? filteredProjects.slice(1) : filteredProjects;
  const pagedCurated = usePagedList(filteredCurated, 6);
  const pagedProjects = usePagedList(remainingProjects, 6);
  const pagedAwards = usePagedList(filteredAwards, 6);
  const pagedGallery = usePagedList(filteredGallery, 9);
  const pagedNews = usePagedList(filteredNews, 6);

  const hasFilters = query !== '' || block !== 'ALL' || sector !== 'ALL';
  const resetFilters = () => {
    setQuery('');
    setBlock('ALL');
    setSector('ALL');
    setLightboxIdx(null);
  };

  const countForTab = (id: StoryTab) => {
    if (id === 'ALL')
      return filteredCurated.length + filteredProjects.length + filteredAwards.length + filteredGallery.length + filteredNews.length;
    if (id === 'PROJECTS') return filteredCurated.length + filteredProjects.length;
    if (id === 'AWARDS') return filteredAwards.length;
    if (id === 'COMMUNITY') return filteredGallery.length;
    return filteredNews.length;
  };

  const curatedModalPhotos = activeCurated
    ? [
        ...(activeCurated.coverSrc ? [{id: 'cover', src: activeCurated.coverSrc, caption: activeCurated.title}] : []),
        ...activeCurated.photos,
      ]
    : [];
  const safeCuratedPhoto = curatedModalPhotos[curatedPhotoIdx] ?? curatedModalPhotos[0] ?? null;

  const showProjects = tab === 'ALL' || tab === 'PROJECTS';
  const showAwards = tab === 'ALL' || tab === 'AWARDS';
  const showCommunity = tab === 'ALL' || tab === 'COMMUNITY';
  const showBulletins = tab === 'ALL' || tab === 'BULLETINS';

  const heroStory = curatedStories[0] ?? null;

  return (
    <div className="flex flex-col gap-7">
      {/* PRADAN-inspired Editorial "Stories of Change" Banner */}
      <section
        aria-label={isHi ? 'परिवर्तन की कहानियाँ' : 'Stories of Change'}
        className="relative overflow-hidden border border-border-button-default bg-portal-navy text-white shadow-sm"
      >
        {heroStory?.coverSrc ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={heroStory.coverSrc}
              alt={isHi && heroStory.titleHi ? heroStory.titleHi : heroStory.title}
              className="absolute inset-0 size-full object-cover opacity-35"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-portal-navy/95 via-portal-navy/85 to-portal-navy/45"
            />
          </>
        ) : null}
        <div className="relative z-10 flex flex-col justify-between gap-6 p-6 sm:p-10 lg:flex-row lg:items-end">
          <div className="flex max-w-2xl flex-col gap-3">
            <span className="w-fit border border-white/30 bg-white/10 px-3 py-1 text-caption-1-semibold uppercase tracking-wider text-white">
              {isHi ? 'परिवर्तन की कहानियाँ · रामगढ़ ज़िला' : 'Stories of Change · Grassroots Impact'}
            </span>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-4xl">
              {isHi
                ? 'समुदाय, साझेदारी और मापने योग्य बदलाव की वास्तविक कहानियाँ'
                : 'Real People. Checked Works. Lasting Change Across Ramgarh.'}
            </h2>
            <p className="text-body-regular leading-relaxed text-white/90">
              {isHi
                ? 'मॉडल आंगनबाड़ी केंद्रों, रजरप्पा आजीविका परिसर, स्वच्छ पेयजल, विद्यालय विज्ञान प्रयोगशालाओं और समुदाय-आधारित हरित अभियानों की प्रमाणिक झलकियाँ।'
                : 'Documenting how communities, district administration, PSUs, and corporate partners work together across Ramgarh’s six blocks — from Anganwadi centres and drinking water to livelihoods, courts, and green corridors.'}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {heroStory ? (
                <button
                  type="button"
                  onClick={() => {
                    setActiveCurated(heroStory);
                    setCuratedPhotoIdx(0);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 bg-portal-active px-4 py-2 text-body-2-semibold text-white transition-opacity hover:opacity-90"
                >
                  <span>{isHi ? 'प्रमुख कहानी पढ़ें' : 'Read Featured Story'}</span>
                  <RiArrowRightUpLine className="size-4" aria-hidden="true" />
                </button>
              ) : null}
              <a
                href="/documents/PsuNonPSUWiseReport_filled.xlsx"
                download
                className="inline-flex items-center gap-1.5 border border-white/35 bg-white/10 px-3.5 py-2 text-body-2-semibold text-white transition-colors hover:bg-white/20"
              >
                <span>{isHi ? 'CSR रिपोर्ट (.xlsx)' : 'CSR Report (.xlsx)'}</span>
              </a>
              <a
                href="/documents/District_CSR_Management_Portal_Concept_Note.docx"
                download
                className="inline-flex items-center gap-1.5 border border-white/35 bg-white/10 px-3.5 py-2 text-body-2-semibold text-white transition-colors hover:bg-white/20"
              >
                <span>{isHi ? 'अवधारणा नोट (.docx)' : 'Concept Note (.docx)'}</span>
              </a>
            </div>
          </div>

          {heroStory ? (
            <div className="hidden max-w-xs shrink-0 flex-col gap-1.5 border border-white/25 bg-black/35 p-4 backdrop-blur-xs lg:flex">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-portal-active">
                {isHi ? 'चयनित उदाहरण' : 'Lead Field Story'}
              </span>
              <span className="text-body-2-semibold text-white">
                {isHi && heroStory.titleHi ? heroStory.titleHi : heroStory.title}
              </span>
              {heroStory.impactMetric ? (
                <span className="font-mono text-caption-1-semibold text-portal-kpi-accent">
                  {isHi && heroStory.impactMetricHi ? heroStory.impactMetricHi : heroStory.impactMetric}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      {/* Impact By The Numbers Strip (PRADAN style) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: isHi ? 'प्रकाशित परिवर्तन कहानियाँ' : 'Stories of Change',
            value: String(curatedStories.length + projectStories.length),
            hint: isHi ? `${curatedStories.length} प्रमुख · ${projectStories.length} परियोजना` : `${curatedStories.length} curated · ${projectStories.length} project records`,
            icon: RiStarLine,
          },
          {
            label: isHi ? 'लाभान्वित नागरिक' : 'Citizens Reached',
            value: formatNumber(totalBeneficiaries),
            hint: isHi ? 'सभी प्रमुख परियोजनाओं में' : 'Across Ramgarh blocks',
            icon: RiGroupLine,
          },
          {
            label: isHi ? 'पुरस्कार एवं सम्मान' : 'Awards & Citations',
            value: String(awards.length),
            hint: isHi ? 'ज़िला CSR पुरस्कार प्रविष्टियाँ' : 'Recognised partners & works',
            icon: RiAwardLine,
          },
          {
            label: isHi ? 'क्षेत्रीय फ़ोटो एवं अपडेट' : 'Field Archive & Bulletins',
            value: String(fieldGallery.length + newsItems.length),
            hint: isHi ? `${fieldGallery.length} फ़ोटो · ${newsItems.length} समाचार` : `${fieldGallery.length} photos · ${newsItems.length} updates`,
            icon: RiImageLine,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="flex min-w-0 flex-col justify-between gap-1.5 border border-border-button-default border-t-2 border-t-portal-panel-header bg-background-primary-default p-4 shadow-2xs transition-colors hover:border-portal-active"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">{kpi.label}</span>
                <Icon className="size-4 shrink-0 text-portal-active" aria-hidden="true" />
              </div>
              <span className="whitespace-nowrap font-mono text-title-1-semibold text-portal-kpi-accent tabular-nums">
                {kpi.value}
              </span>
              <span className="truncate text-caption-1-regular text-text-secondary">{kpi.hint}</span>
            </div>
          );
        })}
      </div>

      {/* Category Tabs + Search/Block/Sector Filter Toolbar */}
      <PortalPanel
        title={
          <span className="inline-flex items-center gap-2">
            <RiFilter3Line className="size-4.5 shrink-0" aria-hidden="true" />
            <span>{isHi ? 'सफलता की कहानियाँ खोजें एवं फ़िल्टर करें' : 'Explore Success Stories by Category'}</span>
          </span>
        }
        subtitle={`${countForTab(tab)} ${isHi ? 'कहानियाँ / प्रविष्टियाँ' : countForTab(tab) === 1 ? 'story' : 'stories & highlights'}`}
        action={
          hasFilters ? (
            <Button size="xs" variant="secondary" leadingIcon={RiRestartLine} onClick={resetFilters}>
              {isHi ? 'रीसेट' : 'Reset'}
            </Button>
          ) : null
        }
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="min-w-0 sm:col-span-2">
              <SearchField
                label={isHi ? 'खोजें' : 'Search Stories'}
                placeholder={
                  isHi
                    ? 'परियोजना, साझेदार, प्रखंड या पुरस्कार खोजें...'
                    : 'Search project, partner, award, block or initiative...'
                }
                value={query}
                onChange={setQuery}
                onClear={() => setQuery('')}
                shape="rounded"
              />
            </div>

            <div className="min-w-0">
              <Select label={isHi ? 'प्रखंड (Block)' : 'Block'} selectedKey={block} onSelectionChange={(k) => k !== null && setBlock(String(k))}>
                <SelectItem id="ALL">{isHi ? 'सभी प्रखंड' : 'All Blocks'}</SelectItem>
                {blocks.map((b) => (
                  <SelectItem key={b} id={b}>
                    {b}
                  </SelectItem>
                ))}
              </Select>
            </div>

            <div className="min-w-0">
              <Select label={isHi ? 'विकास क्षेत्र' : 'Sector'} selectedKey={sector} onSelectionChange={(k) => k !== null && setSector(String(k))}>
                <SelectItem id="ALL">{isHi ? 'सभी विकास क्षेत्र' : 'All Sectors'}</SelectItem>
                {sectorsPresent.map((s) => (
                  <SelectItem key={s} id={s}>
                    {t.tax.sectors[s].label}
                  </SelectItem>
                ))}
              </Select>
            </div>
          </div>

          <div
            role="tablist"
            aria-label={isHi ? 'कहानी श्रेणी टैब' : 'Success story category tabs'}
            className="flex flex-wrap gap-2 border-t border-separator-border pt-3"
          >
            {TAB_DEFS.map((td) => {
              const active = tab === td.id;
              return (
                <button
                  key={td.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(td.id)}
                  className={cx(
                    'cursor-pointer border px-3.5 py-1.5 text-caption-1-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                    active
                      ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                      : 'border-border-button-default bg-background-secondary-default text-text-secondary hover:border-portal-active hover:text-text-primary',
                  )}
                >
                  {isHi ? td.hi : td.en} ({countForTab(td.id)})
                </button>
              );
            })}
          </div>
        </div>
      </PortalPanel>

      {/* Spotlight Featured Story (only when viewing ALL and there is a matching project) */}
      {tab === 'ALL' && featured ? (
        <section
          aria-label={isHi ? 'प्रमुख सफलता की कहानी' : 'Spotlight success story'}
          className="grid grid-cols-1 overflow-hidden border border-border-button-default bg-background-primary-default shadow-sm lg:grid-cols-12"
        >
          <div className="relative min-h-[260px] overflow-hidden bg-background-secondary-default lg:col-span-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={featured.imageSrc} alt={featured.imageAlt} className="size-full object-cover" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"
            />
            <span className="absolute start-4 top-4 inline-flex items-center gap-1.5 bg-portal-navy/90 px-3 py-1 text-caption-1-semibold uppercase tracking-wide text-white">
              <RiStarLine className="size-3.5 text-portal-active" aria-hidden="true" />
              <span>{isHi ? 'प्रमुख कहानी' : 'Featured Story'}</span>
            </span>
            <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-1 text-caption-1-semibold">
                <RiMapPinLine className="size-3.5 text-portal-active" aria-hidden="true" />
                <span>{isHi ? featured.blockNameHi || featured.blockName : featured.blockName}</span>
              </span>
              {featured.fy ? (
                <span className="border border-white/25 bg-black/45 px-2 py-0.5 font-mono text-[11px]">FY {featured.fy}</span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 p-5 sm:p-7 lg:col-span-7">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <ToneChip tone="info" label={t.tax.sectors[featured.sector].label} />
                <ProjectStatusBadge status={featured.status} label={t.tax.status[featured.status]} />
                <span className="font-mono text-caption-1-regular text-text-tertiary">{featured.referenceNumber}</span>
              </div>

              <h2 className="text-title-2-semibold text-text-primary">{featured.title}</h2>
              <p className="text-body-regular leading-relaxed text-text-secondary">{featured.summary}</p>

              <div className="grid grid-cols-1 gap-3 border-y border-separator-border py-3 sm:grid-cols-3">
                <div>
                  <span className="text-caption-1-regular text-text-tertiary">{isHi ? 'लागत / स्वीकृति' : 'Budget / Outlay'}</span>
                  <div className="font-mono text-body-semibold text-portal-kpi-accent tabular-nums">
                    {formatINRCompact(featured.verifiedSpent || featured.committed || featured.estimatedBudget)}
                  </div>
                </div>
                <div>
                  <span className="text-caption-1-regular text-text-tertiary">{isHi ? 'लक्षित लाभार्थी' : 'Beneficiaries'}</span>
                  <div className="font-mono text-body-semibold text-text-primary tabular-nums">
                    {featured.targetBeneficiaries ? formatNumber(featured.targetBeneficiaries) : '—'}
                  </div>
                </div>
                <div>
                  <span className="text-caption-1-regular text-text-tertiary">{isHi ? 'प्रगति' : 'Progress'}</span>
                  <div className="font-mono text-body-semibold text-text-primary tabular-nums">
                    {featured.progressPct !== null ? `${featured.progressPct}%` : '—'}
                  </div>
                </div>
              </div>

              {featured.progressPct !== null ? (
                <ProgressBar
                  label={isHi ? 'कार्यान्वयन प्रगति' : 'Implementation progress'}
                  value={featured.progressPct}
                  tone={featured.status === 'COMPLETED' || featured.status === 'CLOSED' ? 'success' : 'accent'}
                  hasValueLabel
                />
              ) : null}

              {featured.indicators.length > 0 ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {featured.indicators.slice(0, 2).map((ind) => (
                    <div key={ind.id} className="border border-separator-border bg-portal-surface-tint px-3 py-2">
                      <span className="block truncate text-caption-1-semibold text-text-primary">{ind.name}</span>
                      <span className="font-mono text-caption-1-medium text-portal-active tabular-nums">
                        {ind.actual !== null ? formatNumber(ind.actual) : '—'} / {ind.target !== null ? formatNumber(ind.target) : '—'} {ind.unit}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-1.5 text-caption-1-medium text-text-secondary">
                <RiBuilding2Line className="size-4 text-portal-active" aria-hidden="true" />
                <span>
                  {featured.partnerNames.length > 0 ? featured.partnerNames.join(', ') : featured.departmentName}
                </span>
              </div>
              <ButtonLink href={`/projects/${featured.slug}`} variant="primary" size="small" trailingIcon={RiArrowRightUpLine}>
                {isHi ? 'परियोजना विवरण देखें' : 'Read Full Project Record'}
              </ButtonLink>
            </div>
          </div>
        </section>
      ) : null}

      {/* Curated IT-Admin Managed Success Stories (with Multi-Photo Gallery) */}
      {showProjects && filteredCurated.length > 0 ? (
        <PortalPanel
          title={
            <span className="inline-flex items-center gap-2">
              <RiStarLine className="size-4.5 shrink-0" aria-hidden="true" />
              <span>{isHi ? 'प्रमुख सफलता की कहानियाँ' : 'Featured District Success Stories'}</span>
            </span>
          }
          subtitle={`${filteredCurated.length} ${isHi ? 'कहानियाँ' : filteredCurated.length === 1 ? 'story' : 'stories'}`}
        >
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pagedCurated.items.map((cs) => {
              const title = isHi && cs.titleHi ? cs.titleHi : cs.title;
              const summary = isHi && cs.summaryHi ? cs.summaryHi : cs.summary;
              const metric = isHi && cs.impactMetricHi ? cs.impactMetricHi : cs.impactMetric;
              const totalPhotos = (cs.coverSrc ? 1 : 0) + cs.photos.length;
              return (
                <li key={cs.id}>
                  <article className="group flex h-full flex-col overflow-hidden border border-border-button-default bg-background-primary-default shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-md">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCurated(cs);
                        setCuratedPhotoIdx(0);
                      }}
                      className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-background-secondary-default text-start"
                    >
                      {cs.coverSrc ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={cs.coverSrc}
                          alt={title}
                          loading="lazy"
                          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : null}
                      {cs.blockName ? (
                        <span className="absolute start-2.5 top-2.5 bg-portal-navy/90 px-2 py-0.5 text-[11px] font-semibold text-white">
                          {cs.blockName}
                        </span>
                      ) : null}
                      {totalPhotos > 1 ? (
                        <span className="absolute end-2.5 top-2.5 inline-flex items-center gap-1 border border-white/25 bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">
                          <RiImageLine className="size-3" aria-hidden="true" />
                          <span>{totalPhotos}</span>
                        </span>
                      ) : null}
                    </button>

                    <div className="flex flex-1 flex-col gap-2.5 p-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ToneChip tone="info" label={cs.category} />
                        {cs.outcomeYear ? <ToneChip tone="neutral" label={`FY ${cs.outcomeYear}`} /> : null}
                      </div>

                      <h3 className="line-clamp-2 text-body-semibold text-text-primary group-hover:text-portal-active">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCurated(cs);
                            setCuratedPhotoIdx(0);
                          }}
                          className="cursor-pointer text-start hover:underline"
                        >
                          {title}
                        </button>
                      </h3>
                      <p className="line-clamp-3 flex-1 text-body-2-regular text-text-secondary">{summary}</p>
                      {metric ? (
                        <div className="border-s-2 border-portal-kpi-accent bg-portal-surface-tint px-2.5 py-1.5 text-caption-1-semibold text-portal-kpi-accent">
                          {metric}
                        </div>
                      ) : null}

                      <div className="mt-auto flex items-center justify-between gap-2 border-t border-separator-border pt-2.5 text-caption-1-semibold">
                        <span className="truncate font-normal text-text-tertiary">{cs.partnerName ?? 'Ramgarh CSR Cell'}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCurated(cs);
                            setCuratedPhotoIdx(0);
                          }}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-portal-active hover:underline"
                        >
                          <span>{isHi ? 'पढ़ें' : 'Read Story'}</span>
                          <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
          <ListPagination
            page={pagedCurated.page}
            totalPages={pagedCurated.totalPages}
            total={pagedCurated.total}
            pageSize={pagedCurated.pageSize}
            onChange={pagedCurated.setPage}
            isHi={isHi}
          />
        </PortalPanel>
      ) : null}

      {/* Project Stories Grid */}
      {showProjects ? (
        <PortalPanel
          tinted
          title={
            <span className="inline-flex items-center gap-2">
              <RiCheckboxCircleLine className="size-4.5 shrink-0" aria-hidden="true" />
              <span>{isHi ? 'परियोजना सफलता की कहानियाँ' : 'Project Success Stories'}</span>
            </span>
          }
          subtitle={`${filteredProjects.length} ${isHi ? 'परियोजनाएँ' : filteredProjects.length === 1 ? 'project' : 'projects'}`}
          action={
            <Link href="/projects" className="text-caption-1-semibold text-white/95 hover:underline">
              {isHi ? 'सभी परियोजनाएँ →' : 'Full project register →'}
            </Link>
          }
        >
          {remainingProjects.length === 0 ? (
            <EmptyStateCard
              title={
                tab === 'ALL' && featured
                  ? isHi
                    ? 'अतिरिक्त परियोजना कहानियाँ उपलब्ध नहीं हैं'
                    : 'Featured project shown in spotlight above'
                  : isHi
                    ? 'चयनित फ़िल्टर से कोई परियोजना कहानी नहीं मिली'
                    : 'No project stories match the selected filters'
              }
              description={
                tab === 'ALL' && featured
                  ? isHi
                    ? 'अन्य फ़िल्टर बदलें या पूरा परियोजना रजिस्टर देखें।'
                    : 'Reset filters or browse the full public project register.'
                  : isHi
                    ? 'सभी कहानियाँ देखने के लिए फ़िल्टर रीसेट करें।'
                    : 'Reset filters to see all completed and active CSR stories.'
              }
              action={
                hasFilters ? (
                  <Button variant="primary" size="small" onClick={resetFilters}>
                    {isHi ? 'फ़िल्टर रीसेट करें' : 'Reset filters'}
                  </Button>
                ) : null
              }
            />
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {pagedProjects.items.map((story) => (
                <li key={story.id}>
                  <article className="group flex h-full flex-col overflow-hidden border border-border-button-default bg-background-primary-default shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-md">
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-background-secondary-default">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={story.imageSrc}
                        alt={story.imageAlt}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute start-2.5 top-2.5 bg-portal-navy/90 px-2 py-0.5 text-[11px] font-semibold text-white">
                        {isHi ? story.blockNameHi || story.blockName : story.blockName}
                      </span>
                      {story.fy ? (
                        <span className="absolute end-2.5 top-2.5 border border-white/25 bg-black/55 px-2 py-0.5 font-mono text-[11px] text-white">
                          FY {story.fy}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ToneChip tone="info" label={t.tax.sectors[story.sector].label} />
                        <ProjectStatusBadge status={story.status} label={t.tax.status[story.status]} />
                      </div>

                      <h3 className="line-clamp-2 text-body-semibold text-text-primary transition-colors group-hover:text-portal-active">
                        <Link href={`/projects/${story.slug}`} className="hover:underline">
                          {story.title}
                        </Link>
                      </h3>

                      <p className="line-clamp-3 flex-1 text-body-2-regular text-text-secondary">{story.summary}</p>

                      {story.progressPct !== null ? (
                        <ProgressBar
                          label={isHi ? 'प्रगति' : 'Progress'}
                          value={story.progressPct}
                          tone={story.status === 'COMPLETED' || story.status === 'CLOSED' ? 'success' : 'accent'}
                          hasValueLabel
                        />
                      ) : null}

                      {story.indicators.length > 0 ? (
                        <div className="border border-separator-border bg-portal-surface-tint px-2.5 py-2 text-caption-1-regular">
                          <span className="block truncate font-semibold text-text-primary">{story.indicators[0].name}</span>
                          <span className="font-mono text-portal-active tabular-nums">
                            {story.indicators[0].actual !== null ? formatNumber(story.indicators[0].actual) : '—'} /{' '}
                            {story.indicators[0].target !== null ? formatNumber(story.indicators[0].target) : '—'}{' '}
                            {story.indicators[0].unit}
                          </span>
                        </div>
                      ) : null}

                      <dl className="grid grid-cols-2 gap-2 border-t border-separator-border pt-2.5 text-caption-1-regular">
                        <div>
                          <dt className="text-text-tertiary">{isHi ? 'परिव्यय' : 'Outlay'}</dt>
                          <dd className="font-mono font-semibold text-portal-kpi-accent tabular-nums">
                            {formatINRCompact(story.verifiedSpent || story.committed || story.estimatedBudget)}
                          </dd>
                        </div>
                        <div className="text-end">
                          <dt className="text-text-tertiary">{isHi ? 'लाभार्थी' : 'Beneficiaries'}</dt>
                          <dd className="font-mono font-semibold text-text-primary tabular-nums">
                            {story.targetBeneficiaries ? formatNumber(story.targetBeneficiaries) : '—'}
                          </dd>
                        </div>
                      </dl>

                      <Link
                        href={`/projects/${story.slug}`}
                        className="mt-auto inline-flex items-center justify-between border-t border-separator-border pt-2.5 text-caption-1-semibold text-portal-active hover:underline"
                      >
                        <span className="truncate">
                          {story.partnerNames.length > 0
                            ? story.partnerNames[0]
                            : isHi
                              ? 'परियोजना विवरण देखें'
                              : 'View project details'}
                        </span>
                        <RiArrowRightUpLine className="size-4 shrink-0" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          )}
          {remainingProjects.length > 0 ? (
            <ListPagination
              page={pagedProjects.page}
              totalPages={pagedProjects.totalPages}
              total={pagedProjects.total}
              pageSize={pagedProjects.pageSize}
              onChange={pagedProjects.setPage}
              isHi={isHi}
            />
          ) : null}
        </PortalPanel>
      ) : null}

      {/* Awards & Recognized Partners */}
      {showAwards ? (
        <PortalPanel
          title={
            <span className="inline-flex items-center gap-2">
              <RiAwardLine className="size-4.5 shrink-0" aria-hidden="true" />
              <span>{isHi ? 'पुरस्कार एवं सम्मानित साझेदारों की कहानियाँ' : 'District Awards & Partner Recognition'}</span>
            </span>
          }
          subtitle={`${filteredAwards.length} ${isHi ? 'सम्मान' : filteredAwards.length === 1 ? 'citation' : 'citations'}`}
          action={
            <Link href="/awards" className="text-caption-1-semibold text-white/95 hover:underline">
              {isHi ? 'सभी पुरस्कार →' : 'All CSR Awards →'}
            </Link>
          }
        >
          {filteredAwards.length === 0 ? (
            <EmptyStateCard
              title={isHi ? 'कोई पुरस्कार प्रविष्टि मेल नहीं खाती' : 'No award stories match current filters'}
              description={isHi ? 'अन्य श्रेणी या प्रखंड चुनें।' : 'Try clearing filters to view all published citations.'}
            />
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {pagedAwards.items.map((a) => {
                const title = isHi && a.titleHi ? a.titleHi : a.title;
                const summary = isHi && a.summaryHi ? a.summaryHi : a.summary;
                return (
                  <li key={a.id}>
                    <article className="flex h-full flex-col gap-2.5 border border-border-button-default border-t-2 border-t-portal-active bg-background-primary-default p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-md">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <ToneChip tone="accent" label={`FY ${a.awardYear}`} />
                        {a.blockName ? (
                          <span className="inline-flex items-center gap-1 text-caption-1-medium text-text-secondary">
                            <RiMapPinLine className="size-3.5 text-portal-active" aria-hidden="true" />
                            <span>{a.blockName}</span>
                          </span>
                        ) : null}
                      </div>

                      <h3 className="text-body-semibold text-text-primary">{title}</h3>
                      <span className="text-caption-1-semibold text-portal-active">{a.recipientName}</span>
                      <p className="line-clamp-3 flex-1 text-body-2-regular text-text-secondary">{summary}</p>

                      {a.projectTitle ? (
                        <div className="mt-auto border-t border-separator-border pt-2.5 text-caption-1-regular text-text-tertiary">
                          {a.projectTitle}
                        </div>
                      ) : null}
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
          {filteredAwards.length > 0 ? (
            <ListPagination
              page={pagedAwards.page}
              totalPages={pagedAwards.totalPages}
              total={pagedAwards.total}
              pageSize={pagedAwards.pageSize}
              onChange={pagedAwards.setPage}
              isHi={isHi}
            />
          ) : null}
        </PortalPanel>
      ) : null}

      {/* Field & Community Initiatives (Gallery Stories) */}
      {showCommunity ? (
        <PortalPanel
          tinted
          title={
            <span className="inline-flex items-center gap-2">
              <RiImageLine className="size-4.5 shrink-0" aria-hidden="true" />
              <span>{isHi ? 'क्षेत्रीय पहल एवं सामुदायिक झलकियाँ' : 'Field Initiatives & Community Highlights'}</span>
            </span>
          }
          subtitle={`${filteredGallery.length} ${isHi ? 'कहानियाँ / फ़ोटो' : filteredGallery.length === 1 ? 'highlight' : 'highlights'}`}
          action={
            <Link href="/gallery" className="text-caption-1-semibold text-white/95 hover:underline">
              {isHi ? 'पूरी गैलरी →' : 'Open full gallery →'}
            </Link>
          }
        >
          {filteredGallery.length === 0 ? (
            <EmptyStateCard
              title={isHi ? 'कोई क्षेत्रीय झलक उपलब्ध नहीं' : 'No field highlights match current filters'}
              description={isHi ? 'अन्य प्रखंड या खोज शब्द आज़माएँ।' : 'Try clearing filters to explore district photo highlights.'}
            />
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pagedGallery.items.map((item) => {
                const idx = filteredGallery.findIndex((x) => x.id === item.id);
                const title = isHi && item.titleHi ? item.titleHi : item.title;
                const caption = isHi && item.captionHi ? item.captionHi : item.caption;
                return (
                  <li key={item.id}>
                    <article className="group flex h-full flex-col overflow-hidden border border-border-button-default bg-background-primary-default shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-md">
                      <button
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-background-secondary-default text-start outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                        aria-label={`${isHi ? 'बड़ा दृश्य देखें' : 'Preview image'}: ${title}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.src}
                          alt={title}
                          loading="lazy"
                          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <span className="pointer-events-none absolute start-2.5 top-2.5 bg-portal-navy/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                          {item.category}
                        </span>
                        <span className="pointer-events-none absolute end-2.5 bottom-2.5 inline-flex items-center gap-1 bg-portal-navy/90 px-2 py-1 text-[11px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                          <RiFullscreenLine className="size-3.5" aria-hidden="true" />
                          <span>{isHi ? 'देखें' : 'View'}</span>
                        </span>
                      </button>
                      <div className="flex flex-1 flex-col gap-1.5 p-4">
                        <h3 className="line-clamp-2 text-body-semibold text-text-primary">{title}</h3>
                        {caption ? <p className="line-clamp-2 flex-1 text-body-2-regular text-text-secondary">{caption}</p> : null}
                        <div className="mt-auto flex items-center justify-between gap-2 border-t border-separator-border pt-2 text-caption-1-regular text-text-tertiary">
                          <span>{item.blockName ?? (isHi ? 'रामगढ़ ज़िला' : 'Ramgarh District')}</span>
                          {item.ctaHref ? (
                            <Link href={item.ctaHref} className="inline-flex items-center gap-0.5 font-semibold text-portal-active hover:underline">
                              <span>{isHi ? 'खोलें' : 'Explore'}</span>
                              <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
          {filteredGallery.length > 0 ? (
            <ListPagination
              page={pagedGallery.page}
              totalPages={pagedGallery.totalPages}
              total={pagedGallery.total}
              pageSize={pagedGallery.pageSize}
              onChange={pagedGallery.setPage}
              isHi={isHi}
            />
          ) : null}
        </PortalPanel>
      ) : null}

      {/* Milestones & District Bulletin Stories */}
      {showBulletins ? (
        <PortalPanel
          title={
            <span className="inline-flex items-center gap-2">
              <RiNotification3Line className="size-4.5 shrink-0" aria-hidden="true" />
              <span>{isHi ? 'प्रमुख उपलब्धियाँ, कार्यक्रम एवं बुलेटिन' : 'District Milestones, Events & Updates'}</span>
            </span>
          }
          subtitle={`${filteredNews.length} ${isHi ? 'प्रविष्टियाँ' : filteredNews.length === 1 ? 'update' : 'updates'}`}
          action={
            <Link href="/news" className="text-caption-1-semibold text-white/95 hover:underline">
              {isHi ? 'सभी समाचार →' : 'All news & notices →'}
            </Link>
          }
        >
          {filteredNews.length === 0 ? (
            <EmptyStateCard
              title={isHi ? 'कोई समाचार या उपलब्धि मेल नहीं खाती' : 'No bulletins match your search'}
              description={isHi ? 'सभी अद्यतन देखने के लिए खोज शब्द हटाएँ।' : 'Clear the search query to see published bulletins.'}
            />
          ) : (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {pagedNews.items.map((item) => {
                const title = isHi && item.titleHi ? item.titleHi : item.title;
                const summary = isHi && item.summaryHi ? item.summaryHi : item.summary;
                const cat = NEWS_LABEL[item.category] ?? NEWS_LABEL.UPDATE;
                return (
                  <li key={item.id}>
                    <article className="flex h-full flex-col gap-2 border border-border-button-default bg-background-primary-default p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ToneChip tone={NEWS_TONE[item.category] ?? 'success'} label={isHi ? cat.hi : cat.en} />
                          {item.isPinned ? <ToneChip tone="warning" label={isHi ? 'प्रमुख' : 'Pinned'} /> : null}
                        </div>
                        <span className="inline-flex items-center gap-1 text-caption-1-regular text-text-tertiary tabular-nums">
                          <RiCalendarLine className="size-3.5" aria-hidden="true" />
                          <span>{formatDate(item.publishedDate)}</span>
                        </span>
                      </div>
                      <h3 className="text-body-semibold text-text-primary">
                        <Link href={`/news/${item.id}`} className="hover:text-portal-active hover:underline">
                          {title}
                        </Link>
                      </h3>
                      <p className="line-clamp-2 flex-1 text-body-2-regular text-text-secondary">{summary}</p>
                      <div className="mt-auto flex items-center justify-between gap-2 border-t border-separator-border pt-2 text-caption-1-regular text-text-tertiary">
                        <span className="font-mono text-[11px]">{item.referenceCode ?? ''}</span>
                        <Link
                          href={`/news/${item.id}`}
                          className="inline-flex items-center gap-1 font-semibold text-portal-active hover:underline"
                        >
                          <span>{isHi ? 'पूरा विवरण' : 'Read Details'}</span>
                          <RiArrowRightLine className="size-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
          {filteredNews.length > 0 ? (
            <ListPagination
              page={pagedNews.page}
              totalPages={pagedNews.totalPages}
              total={pagedNews.total}
              pageSize={pagedNews.pageSize}
              onChange={pagedNews.setPage}
              isHi={isHi}
            />
          ) : null}
        </PortalPanel>
      ) : null}

      {/* Partner Call-to-Action */}
      <section className="flex flex-wrap items-center justify-between gap-4 border border-border-button-default bg-portal-navy p-6 text-portal-navy-foreground">
        <div className="flex max-w-2xl flex-col gap-1">
          <h2 className="text-title-3-semibold text-white">
            {isHi ? 'क्या आपकी संस्था रामगढ़ में प्रभावशाली CSR कार्य साझा करना चाहती है?' : 'Partner with Ramgarh District on the Next Impact Story'}
          </h2>
          <p className="text-body-2-regular text-white/85">
            {isHi
              ? 'सत्यापित परियोजना सूची देखें या ज़िला CSR प्रकोष्ठ से सीधे संपर्क करें।'
              : 'Explore verified project proposals ready for CSR support or connect directly with the District CSR Cell.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ButtonLink href="/projects?funding=SEEKING" variant="primary" size="small" trailingIcon={RiArrowRightLine}>
            {isHi ? 'परियोजनाएँ देखें' : 'Explore Open Projects'}
          </ButtonLink>
          <ButtonLink href="/contact" variant="secondary" size="small">
            {isHi ? 'संपर्क करें' : 'Contact CSR Cell'}
          </ButtonLink>
        </div>
      </section>

      {/* Lightbox Modal for Field Story Photos */}
      <Modal
        isOpen={activeCurated !== null}
        onOpenChange={(open: boolean) => !open && setActiveCurated(null)}
        size="xl"
        isDismissable
      >
        {activeCurated ? (
          <>
            <ModalHeader
              title={isHi && activeCurated.titleHi ? activeCurated.titleHi : activeCurated.title}
              description={[activeCurated.category, activeCurated.blockName, activeCurated.partnerName, activeCurated.outcomeYear ? `FY ${activeCurated.outcomeYear}` : null]
                .filter(Boolean)
                .join(' · ')}
            />
            <ModalBody>
              <div className="flex flex-col gap-4">
                {safeCuratedPhoto ? (
                  <div className="flex flex-col gap-2">
                    <div className="relative overflow-hidden border border-border-button-default bg-background-secondary-default">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={safeCuratedPhoto.src} alt={safeCuratedPhoto.caption || activeCurated.title} className="max-h-[45dvh] w-full object-contain" />
                      {curatedModalPhotos.length > 1 ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setCuratedPhotoIdx((i) => (i - 1 + curatedModalPhotos.length) % curatedModalPhotos.length)}
                            aria-label="Previous photo"
                            className="absolute start-2 top-1/2 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center bg-portal-navy/85 text-white hover:bg-portal-active"
                          >
                            <RiArrowLeftSLine className="size-5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setCuratedPhotoIdx((i) => (i + 1) % curatedModalPhotos.length)}
                            aria-label="Next photo"
                            className="absolute end-2 top-1/2 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center bg-portal-navy/85 text-white hover:bg-portal-active"
                          >
                            <RiArrowRightSLine className="size-5" aria-hidden="true" />
                          </button>
                        </>
                      ) : null}
                    </div>
                    {curatedModalPhotos.length > 1 ? (
                      <div className="flex gap-1.5 overflow-x-auto">
                        {curatedModalPhotos.map((p, idx) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setCuratedPhotoIdx(idx)}
                            className={`h-12 w-20 shrink-0 cursor-pointer overflow-hidden border-2 ${idx === curatedPhotoIdx ? 'border-portal-active opacity-100' : 'border-transparent opacity-60 hover:opacity-100'}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.src} alt="" className="size-full object-cover" />
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
                {(isHi && activeCurated.impactMetricHi ? activeCurated.impactMetricHi : activeCurated.impactMetric) ? (
                  <div className="border-s-2 border-portal-kpi-accent bg-portal-surface-tint px-4 py-2.5 text-body-2-semibold text-portal-kpi-accent">
                    {isHi && activeCurated.impactMetricHi ? activeCurated.impactMetricHi : activeCurated.impactMetric}
                  </div>
                ) : null}
                <p className="text-body-medium text-text-primary">
                  {isHi && activeCurated.summaryHi ? activeCurated.summaryHi : activeCurated.summary}
                </p>
                {(isHi && activeCurated.storyBodyHi ? activeCurated.storyBodyHi : activeCurated.storyBody) ? (
                  <p className="whitespace-pre-line text-body-regular leading-relaxed text-text-secondary">
                    {isHi && activeCurated.storyBodyHi ? activeCurated.storyBodyHi : activeCurated.storyBody}
                  </p>
                ) : null}
              </div>
            </ModalBody>
            <ModalFooter>
              <div className="flex w-full flex-wrap items-center justify-end gap-2">
                {activeCurated.projectSlug ? (
                  <ButtonLink href={`/projects/${activeCurated.projectSlug}`} variant="primary" size="small" trailingIcon={RiArrowRightUpLine}>
                    {isHi ? 'परियोजना रिकॉर्ड खोलें' : 'View Project Record'}
                  </ButtonLink>
                ) : null}
                <Button variant="ghost" size="small" onClick={() => setActiveCurated(null)}>
                  {isHi ? 'बंद करें' : 'Close'}
                </Button>
              </div>
            </ModalFooter>
          </>
        ) : null}
      </Modal>

      <Modal
        isOpen={activePhoto !== null}
        onOpenChange={(open: boolean) => !open && setLightboxIdx(null)}
        size="xl"
        isDismissable
      >
        {activePhoto ? (
          <>
            <ModalHeader
              title={`${(lightboxIdx ?? 0) + 1} / ${filteredGallery.length} · ${isHi && activePhoto.titleHi ? activePhoto.titleHi : activePhoto.title}`}
              description={[activePhoto.category, activePhoto.blockName, activePhoto.sourceCredit].filter(Boolean).join(' · ') || undefined}
            />
            <ModalBody>
              <div className="flex flex-col gap-3">
                <div className="overflow-hidden border border-border-button-default bg-background-secondary-default">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activePhoto.src}
                    alt={isHi && activePhoto.titleHi ? activePhoto.titleHi : activePhoto.title}
                    className="max-h-[55dvh] w-full object-contain"
                  />
                </div>
                {(isHi && activePhoto.captionHi ? activePhoto.captionHi : activePhoto.caption) ? (
                  <p className="text-body-2-regular text-text-secondary">
                    {isHi && activePhoto.captionHi ? activePhoto.captionHi : activePhoto.caption}
                  </p>
                ) : null}
              </div>
            </ModalBody>
            <ModalFooter>
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="small"
                    leadingIcon={RiArrowLeftSLine}
                    disabled={filteredGallery.length <= 1}
                    onClick={() =>
                      setLightboxIdx((i) => (i === null ? 0 : (i - 1 + filteredGallery.length) % filteredGallery.length))
                    }
                  >
                    {isHi ? 'पिछला' : 'Previous'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="small"
                    trailingIcon={RiArrowRightSLine}
                    disabled={filteredGallery.length <= 1}
                    onClick={() => setLightboxIdx((i) => (i === null ? 0 : (i + 1) % filteredGallery.length))}
                  >
                    {isHi ? 'अगला' : 'Next'}
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  {activePhoto.ctaHref ? (
                    <ButtonLink href={activePhoto.ctaHref} variant="primary" size="small" trailingIcon={RiArrowRightUpLine}>
                      {isHi ? 'संबंधित अनुभाग' : 'Open Section'}
                    </ButtonLink>
                  ) : null}
                  <Button variant="ghost" size="small" onClick={() => setLightboxIdx(null)}>
                    {isHi ? 'बंद करें' : 'Close'}
                  </Button>
                </div>
              </div>
            </ModalFooter>
          </>
        ) : null}
      </Modal>
    </div>
  );
}
