import { ChevronDown } from 'lucide-react'
import Section from '../components/Section'
import SectionHeader from '../components/SectionHeader'
import ScrollWords from '../components/ScrollWords'
import Reveal from '../components/Reveal'
import SkillParallax from '../components/SkillParallax'
import { useLanguage } from '../context/LanguageContext'
import { SKILL_CATEGORIES, type SkillCategory } from '../data/skills'
import useIsCompactViewport from '../hooks/useIsCompactViewport'
import type { Lang } from '../data/translations'

/** <lg accordion row title: readable, but below the section title in the hierarchy. */
const COMPACT_CATEGORY_TITLE_CLASS =
  'font-stretch-wide text-base font-bold uppercase leading-tight tracking-[0.02em] text-paper'

/** <lg: tools centred on the screen but deliberately uneven — alternating
 *  nudges (the `translate` property, so it composes with the scroll parallax
 *  transform) keep the loose, hand-placed feel. */
const SCATTERED_CENTER_CLASS =
  'justify-center gap-x-7 gap-y-6 [&>*:nth-child(3n+1)]:translate-y-1.5 [&>*:nth-child(3n+2)]:-translate-y-2 [&>*:nth-child(4n)]:translate-x-2 [&>*:nth-child(4n+2)]:-translate-x-1.5'

const CATEGORY_TITLE_CLASS =
  'font-stretch-wide text-[clamp(1.5rem,2.2vw,2.5rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.02em] text-muted'

/** <lg: a real <details> per category, collapsed by default — a tap reveals
 *  the tools. Native disclosure, so it works with no JS at all. */
function CollapsibleCategory({ category, lang }: { category: SkillCategory; lang: Lang }) {
  return (
    <details className="skill-category group border-b border-line first:border-t">
      <summary
        className={`flex min-h-14 cursor-pointer items-center justify-between gap-4 py-4 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky focus-visible:outline-offset-2`}
      >
        <h3 className={COMPACT_CATEGORY_TITLE_CLASS}>{category.title[lang]}</h3>
        <ChevronDown
          className="h-5 w-5 shrink-0 text-muted transition-transform duration-(--motion-duration-base) ease-in-out-quart group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>

      <div className="pb-6">
        <SkillParallax skills={category.skills} enableCursorParallax={false} className={SCATTERED_CENTER_CLASS} />
      </div>
    </details>
  )
}

/** lg+: every category fully expanded, side by side with its tools — no
 *  toggle, matches the original always-open desktop layout. */
function ExpandedCategory({ category, lang }: { category: SkillCategory; lang: Lang }) {
  return (
    <div className="grid grid-cols-12 items-start gap-8">
      <h3 className={`${CATEGORY_TITLE_CLASS} col-span-4 min-w-0 pr-4`}>{category.title[lang]}</h3>
      <div className="col-span-8">
        <SkillParallax skills={category.skills} />
      </div>
    </div>
  )
}

function SobreMi() {
  const { t, lang } = useLanguage()
  const isCompact = useIsCompactViewport()

  return (
    <Section id="sobre-mi" ariaLabelledBy="sobre-mi-heading">
      <SectionHeader id="sobre-mi-heading" index="03" label={t.nav.sobreMi} title={t.sobreMi.title} />

      <ScrollWords text={t.sobreMi.para1} className="mt-10 max-w-[65ch] text-base leading-relaxed md:mt-14 md:text-lg" />

      <Reveal className="mt-14 md:mt-20">
        <p className="mono-label text-[12px] text-sky">{t.sobreMi.stackLabel}</p>

        <div className={`mt-6 flex flex-col md:mt-10 ${isCompact ? '' : 'gap-12 md:gap-14 lg:gap-16'}`}>
          {SKILL_CATEGORIES.map((category) =>
            isCompact ? (
              <CollapsibleCategory key={category.id} category={category} lang={lang} />
            ) : (
              <ExpandedCategory key={category.id} category={category} lang={lang} />
            )
          )}
        </div>
      </Reveal>
    </Section>
  )
}

export default SobreMi
