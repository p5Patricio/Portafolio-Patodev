import { Globe, Lock } from 'lucide-react'
import { FaGithub } from 'react-icons/fa6'
import Section from '../components/Section'
import SectionHeader from '../components/SectionHeader'
import TextLink from '../components/TextLink'
import Reveal from '../components/Reveal'
import ParallaxMedia from '../components/ParallaxMedia'
import ProjectLogo from '../components/ProjectLogo'
import { useLanguage } from '../context/LanguageContext'
import { FEATURED_REPOS } from '../data/repos'
import type { Repo } from '../data/repos'
import type { Lang } from '../data/translations'

// First three featured repos, in the existing landing order.
const HOME_PROJECTS: Repo[] = FEATURED_REPOS.slice(0, 4)

const LINK_ICON = 'h-4 w-4 shrink-0'

type ProjectRowProps = {
  repo: Repo
  lang: Lang
  demoLabel: string
  codeLabel: string
  backendLabel: string
  privateLabel: string
  first: boolean
}

function ProjectRow({ repo, lang, demoLabel, codeLabel, backendLabel, privateLabel, first }: ProjectRowProps) {
  const image = repo.images?.[0]
  const showDemo = !!repo.liveUrl
  const showCode = !repo.isPrivate && !!repo.repoUrl
  const showCompanion = !repo.isPrivate && !!repo.companionUrl
  const isPrivateNoDemo = repo.isPrivate && !repo.liveUrl

  return (
    <Reveal
      className={`group/project grid grid-cols-1 gap-5 py-14 first:pt-0 md:gap-6 md:pt-[clamp(2rem,4vw,3.5rem)] md:pb-[clamp(2rem,4vw,3.5rem)] lg:grid-cols-12 lg:items-center ${
        first ? '' : 'border-t border-line'
      }`}
    >
      <div className="order-1 lg:order-none lg:col-span-6 lg:col-start-7 lg:row-start-1">
        {repo.logo ? (
          <ParallaxMedia className="aspect-[16/10] rounded">
            <ProjectLogo
              logo={repo.logo}
              name={repo.name}
              className="transition-transform duration-(--motion-duration-slow) ease-out-expo motion-safe:group-hover/project:scale-[1.03] motion-safe:group-focus-within/project:scale-[1.03]"
            />
          </ParallaxMedia>
        ) : image ? (
          <ParallaxMedia className="aspect-[16/10] rounded">
            <img
              src={image}
              alt={repo.name}
              width={900}
              height={563}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-(--motion-duration-slow) ease-out-expo motion-safe:group-hover/project:scale-[1.03] motion-safe:group-focus-within/project:scale-[1.03]"
            />
          </ParallaxMedia>
        ) : (
          <div className="flex aspect-[16/10] items-center justify-center rounded border border-line bg-surface">
            <span className="mono-label text-[12px] text-muted">{repo.name}</span>
          </div>
        )}
      </div>

      <div className="order-2 flex flex-col gap-4 lg:order-none lg:col-span-5 lg:col-start-1 lg:row-start-1">
        <p className="mono-label text-[12px] text-muted">
          {repo.year} · {repo.subtitle[lang]}
        </p>

        <h3 className="font-stretch-wide text-[clamp(1.5rem,3vw,2.25rem)] font-bold leading-tight tracking-[-0.02em] text-paper transition-colors duration-(--motion-duration-fast) ease-out-quart group-hover/project:text-sky group-focus-within/project:text-sky">
          {repo.name}
        </h3>

        <p className="line-clamp-4 text-sm text-muted lg:line-clamp-3 md:text-base">{repo.description[lang]}</p>

        <div className="mt-1 flex flex-wrap items-center gap-5 max-md:justify-end">
          {showDemo && (
            <TextLink tapTarget
              href={repo.liveUrl!}
              target="_blank"
              rel="noopener noreferrer"
              className="mono-label text-xs"
            icon={<Globe className={LINK_ICON} aria-hidden="true" />}
            >
              {demoLabel}
            </TextLink>
          )}
          {showCode && (
            <TextLink tapTarget
              href={repo.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mono-label text-xs"
            icon={<FaGithub className={LINK_ICON} aria-hidden="true" />}
            >
              {codeLabel}
            </TextLink>
          )}
          {showCompanion && (
            <TextLink tapTarget
              href={repo.companionUrl!}
              target="_blank"
              rel="noopener noreferrer"
              className="mono-label text-xs"
            icon={<FaGithub className={LINK_ICON} aria-hidden="true" />}
            >
              {backendLabel}
            </TextLink>
          )}
          {isPrivateNoDemo && (
            <span className="mono-label inline-flex items-center gap-1.5 text-[12px] text-muted">
              <Lock className={LINK_ICON} aria-hidden="true" />
              {privateLabel}
            </span>
          )}
        </div>
      </div>
    </Reveal>
  )
}

function Proyectos() {
  const { t, lang } = useLanguage()

  return (
    <Section id="proyectos" ariaLabelledBy="proyectos-heading">
      <SectionHeader
        id="proyectos-heading"
        index="01"
        label={t.nav.trabajo}
        title={t.proyectos.title}
        meta={
          <TextLink to="/galeria" viewTransition className="mono-label hidden text-[12px] md:inline">
            {t.proyectos.viewAll} →
          </TextLink>
        }
        intro={t.proyectos.intro}
      />

      <div className="mt-10 md:mt-14">
        {HOME_PROJECTS.map((repo, i) => (
          <ProjectRow
            key={repo.id}
            repo={repo}
            lang={lang}
            demoLabel={t.proyectos.demoLabel}
            codeLabel={t.proyectos.codeLabel}
            backendLabel={t.proyectos.backendLabel}
            privateLabel={t.proyectos.privateLabel}
            first={i === 0}
          />
        ))}
      </div>

      <Reveal className="mt-8 flex justify-end md:hidden">
        <TextLink tapTarget to="/galeria" viewTransition className="mono-label text-xs">
          {t.proyectos.viewAll} →
        </TextLink>
      </Reveal>
    </Section>
  )
}

export default Proyectos
