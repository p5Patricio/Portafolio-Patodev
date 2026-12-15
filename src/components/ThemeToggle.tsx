import { useSyncExternalStore, type MouseEvent } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { Moon, Sun } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import { useTheme } from '../context/ThemeContext'
import { DURATION, EASE, tween } from '../lib/motion'
import { startThemeTransition } from '../lib/viewTransition'

type Props = {
  className?: string
}

const FOCUS_RING =
  'outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky focus-visible:outline-offset-2'

const ICON_SWAP_TRANSITION = tween(DURATION.fast, EASE.inOutQuart)

const subscribeNoop = () => () => {}
const getClientSnapshot = () => true
const getServerSnapshot = () => false

/**
 * Accessible dark/light theme toggle button.
 *
 * Uses a 44×44px hit target (`min-h-11 min-w-11`), localized `aria-label`,
 * `aria-pressed`, and launches the circular View Transitions wave from the
 * center of the button.
 */
function ThemeToggle({ className = '' }: Props) {
  const { theme, toggleTheme } = useTheme()
  const { t } = useLanguage()
  // The prerendered HTML is always the dark variant; render that during
  // hydration and switch to the stored theme right after, so the icon never
  // mismatches the server markup.
  const hydrated = useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot)
  const isLight = hydrated && theme === 'light'
  const label = isLight ? t.theme.switchToDark : t.theme.switchToLight

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    startThemeTransition(toggleTheme, {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    })
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      aria-pressed={isLight}
      className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded text-muted transition-colors duration-(--motion-duration-fast) ease-out-quart hover:text-paper ${FOCUS_RING} ${className}`.trim()}
    >
      <AnimatePresence mode="wait" initial={false}>
        <m.span
          key={theme}
          aria-hidden="true"
          initial={{ opacity: 0, rotate: -45, scale: 0.75 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 45, scale: 0.75 }}
          transition={ICON_SWAP_TRANSITION}
          className="inline-flex items-center justify-center"
        >
          {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </m.span>
      </AnimatePresence>
    </button>
  )
}

export default ThemeToggle
