import Section from '../components/Section'
import SectionHeader from '../components/SectionHeader'
import Button from '../components/Button'
import { THUMB_FULL } from '../lib/thumbZone'
import TextLink from '../components/TextLink'
import Reveal from '../components/Reveal'
import { useLanguage } from '../context/LanguageContext'

const STUDIO_URL = 'https://symmetrical-code.vercel.app'

function SymmetricalCode() {
  const { t } = useLanguage()
  const s = t.symmetricalCode

  return (
    <Section id="symmetrical-code" ariaLabelledBy="symmetrical-code-heading">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
        <div className="lg:max-w-[calc(100%-320px)]">
          <SectionHeader
            id="symmetrical-code-heading"
            index="04"
            label={t.nav.symmetricalCode}
            title={s.title}
            intro={s.intro}
          />

          <p className="mono-label mt-4 text-[12px] text-sky">{s.tagline}</p>
        </div>

        <Reveal className="self-center lg:self-auto">
          <img
            src="/symmetrical-code-logo.webp"
            alt={s.logoAlt}
            width={900}
            height={761}
            loading="lazy"
            decoding="async"
            className="w-[11.25rem] shrink-0 md:w-[15rem] lg:w-[17.5rem]"
          />
        </Reveal>
      </div>

      <div className="mt-10 grid grid-cols-1 border-t border-l border-line md:mt-14 md:grid-cols-2">
        {s.services.map((service, i) => (
          <Reveal
            key={service.title}
            delay={i * 70}
            className="border-r border-b border-line p-6 md:p-8"
          >
            <p className="mono-label text-[12px] text-sky">{String(i + 1).padStart(2, '0')}</p>
            <h3 className="mt-3 text-lg font-semibold text-paper">{service.title}</h3>
            <p className="mt-2 text-sm text-muted">{service.description}</p>
          </Reveal>
        ))}
      </div>

      <Reveal className="mt-10 flex flex-col items-stretch gap-5 md:mt-14 md:flex-row md:flex-wrap md:items-center md:gap-6">
        <Button href={STUDIO_URL} ariaLabel={s.ctaVisit} className={THUMB_FULL}>
          {s.ctaVisit}
        </Button>
        <TextLink tapTarget href="#contacto" className="mono-label self-end text-xs md:self-auto">
          {s.ctaContact}
        </TextLink>
      </Reveal>
    </Section>
  )
}

export default SymmetricalCode
