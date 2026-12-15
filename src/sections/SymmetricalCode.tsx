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
          {/* Live wordmark instead of a flat image: the name follows the theme
              ink, so it reads on both the dark and the light background. */}
          <div
            role="img"
            aria-label={s.logoAlt}
            data-studio-logo=""
            className="flex w-[11.25rem] shrink-0 flex-col items-center md:w-[15rem] lg:w-[17.5rem]"
          >
            <img
              src="/symmetrical-code-mark.webp"
              alt=""
              width={308}
              height={385}
              loading="lazy"
              decoding="async"
              className="w-[58%]"
            />
            <span
              aria-hidden="true"
              className="mt-[6%] font-stretch-wide text-[1.9rem] font-extrabold leading-none tracking-[-0.02em] text-paper md:text-[2.5rem] lg:text-[2.95rem]"
            >
              Symmetrical
            </span>
            <span aria-hidden="true" className="mt-[5%] flex w-full items-center gap-3 text-sky">
              <span className="h-[3px] flex-1 rounded-full bg-current" />
              <span className="font-stretch-wide text-[1.05rem] font-extrabold leading-none tracking-[0.42em] [margin-right:-0.42em] md:text-[1.35rem] lg:text-[1.55rem]">
                CODE
              </span>
              <span className="h-[3px] flex-1 rounded-full bg-current" />
            </span>
          </div>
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
