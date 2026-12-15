import TextLink from './TextLink'

type Props = {
  /** "Back to top" label, without the arrow (caller's translation string). */
  backToTopLabel: string
  /** In-page anchor the "back to top" link scrolls to. */
  backToTopHref: string
}

/** Competitive ranks shown as a quiet personal detail. Names are proper nouns,
 *  so they stay untranslated. */
const RANKS = [
  { id: 'overwatch', icon: '/ranks/overwatch-master.webp', rank: 'Master', game: 'Overwatch 2' },
  { id: 'rocket-league', icon: '/ranks/rocket-league-champion.webp', rank: 'Champion', game: 'Rocket League' },
] as const

/**
 * Minimal shared footer: a subtle row of game-rank badges, then © year + a
 * "back to top" text link on one row at every width. The bottom padding keeps
 * both clear of the fixed dock.
 */
function Footer({ backToTopLabel, backToTopHref }: Props) {
  return (
    <footer className="mt-10 border-t border-line pt-8 pb-28 md:mt-20 md:pb-24">
      <ul aria-label="Competitive ranks" className="mb-6 flex flex-wrap items-center gap-x-8 gap-y-3">
        {RANKS.map((r) => (
          <li key={r.id} data-rank={r.id} className="group flex items-center gap-2.5">
            {/* Full colour at rest; hover only brightens (filter), never moves or scales. */}
            <img
              src={r.icon}
              alt=""
              width={28}
              height={28}
              loading="lazy"
              decoding="async"
              className="h-7 w-7 object-contain transition-[filter] duration-(--motion-duration-base) ease-out-quart group-hover:brightness-125 group-hover:saturate-150 group-hover:drop-shadow-[0_0_6px_rgb(255_255_255/0.35)]"
            />
            <span className="mono-label text-[11px] leading-tight text-paper/75 transition-colors duration-(--motion-duration-base) group-hover:text-paper">
              <span className="text-paper">{r.rank}</span>
              <span aria-hidden="true"> · </span>
              <span className="sr-only">, </span>
              {r.game}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <p className="mono-label text-[12px] text-muted">© {new Date().getFullYear()} Patricio García</p>
        <TextLink tapTarget href={backToTopHref} className="mono-label text-[12px]">
          {backToTopLabel} ↑
        </TextLink>
      </div>
    </footer>
  )
}

export default Footer
