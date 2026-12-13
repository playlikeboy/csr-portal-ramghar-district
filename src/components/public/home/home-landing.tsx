import Image from 'next/image';
import Link from 'next/link';
import {
  RiArrowRightLine,
  RiBuilding2Line,
  RiCheckboxCircleLine,
  RiCoinsLine,
  RiFileChartLine,
  RiFileList3Line,
  RiFolder3Line,
  RiGovernmentLine,
  RiHistoryLine,
  RiLeafLine,
  RiLineChartLine,
  RiLock2Line,
  RiMapPin2Line,
  RiSearchEyeLine,
  RiShakeHandsLine,
  RiShieldCheckLine,
  RiTeamLine,
  RiUser3Line,
} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';
import {Chip} from '@/components/base/badges/chip';
import {DistrictMap} from '@/components/map/district-map';
import {toMapPoints} from '@/components/map/map-points';
import {formatINRCompact, formatNumber} from '@/lib/format';
import {SECTORS} from '@/server/db/schema';
import type {PublicProjectRow} from '@/server/services/public';
import type {Dict} from '@/lib/i18n/dictionaries';
import type {Locale} from '@/lib/i18n/config';
import type {getPublicStats} from '@/server/services/public';
import {localizePoints} from '@/app/(public)/projects/facets';
import {HOME_LANDING_COPY} from './home-landing-copy';

type HomeStats = Awaited<ReturnType<typeof getPublicStats>>;

const opportunityIcons = [RiFileList3Line, RiShakeHandsLine, RiLineChartLine];
const audienceIcons = [RiBuilding2Line, RiGovernmentLine, RiTeamLine, RiUser3Line];
const trustIcons = [RiLock2Line, RiCheckboxCircleLine, RiHistoryLine, RiFolder3Line, RiSearchEyeLine, RiFileChartLine];
const audienceHrefs = ['/projects', '/login', '/register', '/reports'];

export function HomeLanding({rows, stats, t, locale}: {rows: PublicProjectRow[]; stats: HomeStats; t: Dict; locale: Locale}) {
  const c = HOME_LANDING_COPY[locale];
  const isHi = locale === 'hi';
  const projects = [...rows]
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
    .slice(0, 3);
  const mapPoints = localizePoints(
    toMapPoints(rows.map((project) => ({...project, meta: project.isDemo ? c.projects.demoTitle : undefined}))),
    t,
  );

  return (
    <article className="home-landing">
      <aside className="home-demo-notice" aria-label="Demonstration platform notice">
        <RiShieldCheckLine aria-hidden="true" />
        <p>{c.demoNotice}</p>
      </aside>

      <section className="home-hero" aria-labelledby="home-title">
        <header className="home-hero-copy">
          <p className="home-eyebrow">{c.eyebrow}</p>
          <h1 id="home-title">{c.headline}</h1>
          <p className="home-lede">{c.intro}</p>
          <nav className="home-hero-actions" aria-label="Primary actions">
            <ButtonLink href="/projects" trailingIcon={RiArrowRightLine} className="home-button home-button-primary">{c.explore}</ButtonLink>
            <ButtonLink href="/#process" variant="secondary" className="home-button home-button-secondary">{c.how}</ButtonLink>
          </nav>
          <p className="home-hero-promise">
            <RiMapPin2Line aria-hidden="true" />
            {isHi ? 'छह प्रखंड · नौ क्षेत्र · एक जुड़ा हुआ मंच' : 'Six blocks · nine focus sectors · one connected platform'}
          </p>
        </header>

        <figure className="home-hero-visual">
          <Image
            src="/gallery/patratu-valley.webp"
            alt="Winding road through green hills in Patratu valley, with Patratu lake in the distance"
            fill
            priority
            sizes="(max-width: 760px) 100vw, 54vw"
            className="home-hero-image"
          />
          <figcaption>
            <strong>{c.heroPhoto}</strong>
            <Link href="https://commons.wikimedia.org/wiki/File:Patratu_valley.jpg" target="_blank" rel="noreferrer">
              {c.heroPhotoCredit}
            </Link>
          </figcaption>
          <aside className="home-hero-stamp" aria-label={isHi ? 'प्रस्तावित ज़िला मंच' : 'Proposed district platform'}>
            <RiLeafLine aria-hidden="true" />
            <p>{isHi ? 'रामगढ़ के लिए' : 'Built around'}</p>
            <strong>{isHi ? 'रामगढ़' : 'Ramgarh'}</strong>
          </aside>
        </figure>
      </section>

      <section className="home-section home-scope-section" aria-labelledby="scope-title">
        <header className="home-section-heading">
          <p className="home-eyebrow">{c.scope.eyebrow}</p>
          <h2 id="scope-title">{c.scope.title}</h2>
          <p>{c.scope.description}</p>
        </header>
        <ul className="home-scope-grid">
          <li>
            <strong>{formatNumber(stats.byBlock.length)}</strong>
            <h3>{c.scope.blocks}</h3>
            <p>{c.scope.blocksDetail}</p>
          </li>
          <li>
            <strong>{formatNumber(stats.bySector.length)}</strong>
            <h3>{c.scope.sectors}</h3>
            <p>{c.scope.sectorsDetail}</p>
          </li>
          <li>
            <strong className="home-scope-word">HI <i aria-hidden="true">/</i> EN</strong>
            <h3>{c.scope.languages}</h3>
            <p>{c.scope.languagesDetail}</p>
          </li>
          <li>
            <strong className="home-scope-word home-scope-track">01 <i aria-hidden="true">→</i> 06</strong>
            <h3>{c.scope.tracking}</h3>
            <p>{c.scope.trackingDetail}</p>
          </li>
        </ul>
        <p className="home-scope-note">{c.scope.note}</p>
      </section>

      <section className="home-section home-opportunity-section" aria-labelledby="opportunity-title">
        <header className="home-section-heading">
          <p className="home-eyebrow">{c.opportunity.eyebrow}</p>
          <h2 id="opportunity-title">{c.opportunity.title}</h2>
          <p>{c.opportunity.description}</p>
        </header>
        <ul className="home-opportunity-grid">
          {c.opportunity.cards.map((card, index) => {
            const Icon = opportunityIcons[index];
            return (
              <li key={card.title}>
                <article className="home-feature-card">
                  <Icon aria-hidden="true" />
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                </article>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="home-section home-projects-section" id="projects" aria-labelledby="projects-title">
        <header className="home-section-heading home-project-heading">
          <p className="home-eyebrow">{c.projects.eyebrow}</p>
          <h2 id="projects-title">{c.projects.title}</h2>
          <p>{c.projects.description}</p>
        </header>
        <aside className="home-project-disclaimer">
          <RiSearchEyeLine aria-hidden="true" />
          <p>{c.projects.illustrative}</p>
        </aside>

        <nav className="home-filter-group" aria-label={c.projects.blockFilters}>
          <h3>{c.projects.blockFilters}</h3>
          <ul className="home-filter-list">
            {stats.byBlock.map((block) => (
              <li key={block.id}>
                <Link href={`/projects?block=${encodeURIComponent(block.name)}`}>
                  <Chip color="soft" variant="caption">{isHi ? block.nameHi ?? block.name : block.name}</Chip>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav className="home-filter-group" aria-label={c.projects.sectorFilters}>
          <h3>{c.projects.sectorFilters}</h3>
          <ul className="home-filter-list home-sector-list">
            {SECTORS.map((sector) => (
              <li key={sector}>
                <Link href={`/projects?sector=${sector}`}>
                  <Chip color="soft" variant="caption">{t.tax.sectors[sector].label}</Chip>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {projects.length > 0 ? (
          <ul className="home-project-grid">
            {projects.map((project) => (
              <li key={project.id}>
                <article className="home-project-card">
                  <header className="home-project-card-heading">
                    <p className="home-project-sector">{t.tax.sectors[project.sector].label}</p>
                    {project.isDemo ? <Chip color="orange" variant="caption" title={c.projects.demoTitle}>{c.projects.demo}</Chip> : null}
                    <h3><Link href={`/projects/${project.slug}`}>{project.title}</Link></h3>
                    {project.isDemo ? <p className="home-project-demo-note">{c.projects.demoTitle}</p> : null}
                  </header>
                  <p className="home-project-need">{project.needStatement}</p>
                  <p className="home-project-status"><i aria-hidden="true" />{t.tax.status[project.status]}</p>
                  <dl className="home-project-facts">
                    <dt>{c.projects.location}</dt>
                    <dd>{isHi ? project.blockNameHi ?? project.blockName : project.blockName}</dd>
                    <dt>{c.projects.cost}</dt>
                    <dd>{formatINRCompact(project.estimatedBudget)}</dd>
                    <dt>{c.projects.people}</dt>
                    <dd>{formatNumber(project.targetBeneficiaries)}</dd>
                  </dl>
                  <Link className="home-project-link" href={`/projects/${project.slug}`}>
                    {c.projects.details}<RiArrowRightLine aria-hidden="true" />
                  </Link>
                </article>
              </li>
            ))}
          </ul>
        ) : (
          <p className="home-project-empty">{c.projects.empty}</p>
        )}
        <p className="home-project-all"><ButtonLink href="/projects" variant="secondary" trailingIcon={RiArrowRightLine} className="home-button home-button-secondary">{c.projects.all}</ButtonLink></p>

        <section className="home-map-panel" aria-labelledby="map-title">
          <header className="home-map-heading">
            <section>
              <p className="home-eyebrow">{isHi ? 'स्थान और संदर्भ' : 'LOCATION & CONTEXT'}</p>
              <h3 id="map-title">{c.projects.mapTitle}</h3>
            </section>
            <Link href="/map" className="home-text-link">{isHi ? 'पूरा नक्शा खोलें' : 'Open district map'}<RiArrowRightLine aria-hidden="true" /></Link>
          </header>
          <figure className="home-project-map">
            <DistrictMap
              points={mapPoints}
              blocks={stats.byBlock.map((block) => ({name: block.name, nameHi: block.nameHi, lat: block.lat, lng: block.lng, count: block.projects}))}
              height={420}
            />
            <figcaption>{c.projects.mapNote}</figcaption>
          </figure>
        </section>
      </section>

      <section className="home-section home-process-section" id="process" aria-labelledby="process-title">
        <header className="home-section-heading">
          <p className="home-eyebrow">{c.process.eyebrow}</p>
          <h2 id="process-title">{c.process.title}</h2>
          <p>{c.process.description}</p>
        </header>
        <ol className="home-process-list">
          {c.process.steps.map((step, index) => (
            <li key={step.title}>
              <article>
                <strong className="home-step-number">0{index + 1}</strong>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            </li>
          ))}
        </ol>
        <aside className="home-process-note">
          <RiCheckboxCircleLine aria-hidden="true" />
          <p>{c.process.note}</p>
        </aside>
      </section>

      <section className="home-section home-finance-section" aria-labelledby="finance-title">
        <header className="home-section-heading">
          <p className="home-eyebrow">{c.finance.eyebrow}</p>
          <h2 id="finance-title">{c.finance.title}</h2>
          <p>{c.finance.description}</p>
        </header>
        <ol className="home-finance-flow">
          {c.finance.stages.map((stage, index) => (
            <li key={stage.title}>
              <article>
                <small>0{index + 1}</small>
                <h3>{stage.title}</h3>
                <p>{stage.text}</p>
              </article>
            </li>
          ))}
        </ol>
        <aside className="home-finance-note">
          <RiCoinsLine aria-hidden="true" />
          <p>{c.finance.note}</p>
        </aside>
      </section>

      <section className="home-section home-audience-section" aria-labelledby="audience-title">
        <header className="home-section-heading">
          <p className="home-eyebrow">{c.audiences.eyebrow}</p>
          <h2 id="audience-title">{c.audiences.title}</h2>
        </header>
        <ul className="home-audience-grid">
          {c.audiences.cards.map((card, index) => {
            const Icon = audienceIcons[index];
            return (
              <li key={card.title}>
                <article className="home-audience-card">
                  <Icon aria-hidden="true" />
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                  <Link href={audienceHrefs[index]}>{card.cta}<RiArrowRightLine aria-hidden="true" /></Link>
                </article>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="home-section home-trust-section" aria-labelledby="trust-title">
        <header className="home-section-heading">
          <p className="home-eyebrow">{c.trust.eyebrow}</p>
          <h2 id="trust-title">{c.trust.title}</h2>
          <p>{c.trust.description}</p>
        </header>
        <ul className="home-trust-grid">
          {c.trust.features.map((feature, index) => {
            const Icon = trustIcons[index];
            return <li key={feature}><Icon aria-hidden="true" /><strong>{feature}</strong></li>;
          })}
        </ul>
      </section>

      <section className="home-section home-faq-section" aria-labelledby="faq-title">
        <header className="home-section-heading">
          <p className="home-eyebrow">{c.faq.eyebrow}</p>
          <h2 id="faq-title">{c.faq.title}</h2>
        </header>
        <Accordion variant="separated" className="home-faq-list">
          {c.faq.items.map((item) => (
            <AccordionItem key={item.question} id={item.question} title={item.question}>
              <p>{item.answer}</p>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <section className="home-tokrie-section" aria-labelledby="tokrie-title">
        <figure className="home-tokrie-photo">
          <Link href="https://ramgarh.tokrie.in/" target="_blank" rel="noreferrer" aria-label={c.tokrie.cta}>
            <Image
              src="https://ramgarh.tokrie.in/_next/image?url=%2Fimages%2Fproducts%2Fhero-bazaar.jpg&w=750&q=75"
              alt={c.tokrie.photoAlt}
              fill
              sizes="(max-width: 760px) 100vw, 42vw"
              unoptimized
            />
          </Link>
          <figcaption>{c.tokrie.photoCredit}</figcaption>
        </figure>
        <article className="home-tokrie-copy">
          <p className="home-eyebrow">{c.tokrie.eyebrow}</p>
          <h2 id="tokrie-title">{c.tokrie.title}</h2>
          <p>{c.tokrie.description}</p>
          <ButtonLink href="https://ramgarh.tokrie.in/" target="_blank" rel="noreferrer" variant="secondary" trailingIcon={RiArrowRightLine} className="home-button home-button-secondary">{c.tokrie.cta}</ButtonLink>
        </article>
      </section>

      <section className="home-final-cta" aria-labelledby="home-final-title">
        <p className="home-eyebrow">{c.close.eyebrow}</p>
        <h2 id="home-final-title">{c.close.title}</h2>
        <p>{c.close.description}</p>
        <nav className="home-final-actions" aria-label={isHi ? 'अंतिम कार्य' : 'Next steps'}>
          <ButtonLink href="/concept" variant="secondary" className="home-button home-button-secondary">{c.close.concept}</ButtonLink>
          <ButtonLink href="/contact" variant="secondary" className="home-button home-button-tertiary">{c.close.pilot}<RiArrowRightLine aria-hidden="true" /></ButtonLink>
        </nav>
      </section>
    </article>
  );
}
