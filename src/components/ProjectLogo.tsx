import type { Repo } from '../data/repos'

type Props = {
  logo: NonNullable<Repo['logo']>
  name: string
  className?: string
}

/**
 * A project's own logo, centred on its brand background and filling the card's
 * media frame. Used instead of the screenshot when the project has a logo.
 */
function ProjectLogo({ logo, name, className = '' }: Props) {
  return (
    <div
      data-project-logo
      style={{ backgroundColor: logo.background }}
      className={`isolate flex h-full w-full items-center justify-center ${className}`}
    >
      <img
        src={logo.src}
        alt={`${name} logo`}
        loading="lazy"
        decoding="async"
        style={logo.blend ? { mixBlendMode: logo.blend } : undefined}
        className="h-[72%] w-auto max-w-[80%] object-contain"
      />
    </div>
  )
}

export default ProjectLogo
