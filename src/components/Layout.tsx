import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import ThemeToggle from './ThemeToggle'
import InstallButton from './InstallButton'
import BackupPanel from './BackupPanel'
import BugReport from './BugReport'
import FeatureSuggest from './FeatureSuggest'
import LegalNotice from './LegalNotice'
import SettingsMenu from './SettingsMenu'
import ToolRating from './ToolRating'
import ErrorBoundary from './ErrorBoundary'
import CurrencySelect from './CurrencySelect'
import LangSelect from './LangSelect'
import { TOOLS } from '../lib/tools'
import { FAVORITES_EVENT, readFavorites, writeFavorites } from '../lib/dashboard'
import { t } from '../utils/i18n'
import {
  ArrowRightLeft,
  Barcode,
  BatteryCharging,
  Braces,
  BrickWall,
  Calculator,
  CalendarClock,
  CalendarDays,
  ChevronDown,
  Clapperboard,
  CloudRain,
  Coffee,
  Code2,
  Database,
  Droplets,
  ExternalLink,
  Fence,
  FileCheck2,
  FileCode2,
  FileImage,
  FileJson2,
  FileSpreadsheet,
  FileText,
  Gamepad2,
  GitCompareArrows,
  Hash,
  ImageDown,
  KeyRound,
  LayoutGrid,
  Menu,
  Mic,
  MonitorPlay,
  NotebookPen,
  Palette,
  PenLine,
  Pipette,
  QrCode,
  Receipt,
  RefreshCw,
  ScanBarcode,
  ScanText,
  ScrollText,
  Search,
  ShieldCheck,
  Sprout,
  Stamp,
  Star,
  Timer,
  Type,
  Waves,
  Wrench,
  X,
} from 'lucide-react'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

const allToolsItem: NavItem = { to: '/', label: 'All Tools', icon: LayoutGrid, end: true }

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: 'Documents & Data',
    items: [
      { to: '/pdf', label: 'PDF Tools', icon: FileText },
      { to: '/excel', label: 'Excel & CSV', icon: FileSpreadsheet },
      { to: '/json-csv', label: 'JSON ↔ CSV', icon: FileJson2 },
      { to: '/notebook', label: 'Notebook', icon: NotebookPen },
      { to: '/photo-text', label: 'Photo → Text', icon: ScanText },
      { to: '/text-tools', label: 'Text Tools', icon: Type },
      { to: '/sync', label: 'Sync Hub', icon: RefreshCw },
    ],
  },
  {
    label: 'Developer & Code',
    items: [
      { to: '/api-scanner', label: 'API Scanner', icon: ShieldCheck },
      { to: '/playground', label: 'Regex & JSON', icon: Braces },
      { to: '/checksum', label: 'Checksums', icon: FileCheck2 },
      { to: '/svg', label: 'SVG Optimizer', icon: FileCode2 },
      { to: '/diff', label: 'Diff Checker', icon: GitCompareArrows },
      { to: '/codec', label: 'Base64 & URL', icon: Code2 },
      { to: '/uuid', label: 'UUID & Random', icon: Hash },
      { to: '/cron', label: 'Cron Explainer', icon: CalendarClock },
      { to: '/sql', label: 'SQL Sandbox', icon: Database },
    ],
  },
  {
    label: 'Media & Design',
    items: [
      { to: '/image-optimizer', label: 'Image Optimizer', icon: ImageDown },
      { to: '/colors', label: 'Color Tools', icon: Palette },
      { to: '/palette', label: 'Image Palette', icon: Pipette },
      { to: '/signature', label: 'Signature Maker', icon: PenLine },
      { to: '/favicon', label: 'Favicon Generator', icon: Star },
      { to: '/heic', label: 'HEIC → JPEG', icon: FileImage },
      { to: '/media', label: 'Media Tools', icon: Clapperboard },
      { to: '/watermark', label: 'Watermark', icon: Stamp },
      { to: '/screen-recorder', label: 'Screen Recorder', icon: MonitorPlay },
    ],
  },
  {
    label: 'Math, Time & Conversion',
    items: [
      { to: '/convert', label: 'Unit Converter', icon: ArrowRightLeft },
      { to: '/calc-tools', label: 'Calc & Time', icon: Calculator },
      { to: '/timer', label: 'Timer & Pomodoro', icon: Timer },
      { to: '/dates', label: 'Date & Age', icon: CalendarDays },
    ],
  },
  {
    label: 'Scanners & Codes',
    items: [
      { to: '/qr-scanner', label: 'QR Scanner', icon: QrCode },
      { to: '/qr-generator', label: 'QR Generator', icon: QrCode },
      { to: '/barcode', label: 'Barcode', icon: Barcode },
      { to: '/barcode-scanner', label: 'Barcode Scanner', icon: ScanBarcode },
    ],
  },
  {
    label: 'Security & Finance',
    items: [
      { to: '/passwords', label: 'Passwords', icon: KeyRound },
      { to: '/totp', label: 'Authenticator', icon: ShieldCheck },
      { to: '/expenses', label: 'Expenses', icon: Receipt },
      { to: '/invoice', label: 'Invoice Maker', icon: ScrollText },
    ],
  },
  {
    label: 'Homestead & Workshop',
    items: [
      { to: '/solar', label: 'Solar Autonomy', icon: BatteryCharging },
      { to: '/rainwater', label: 'Rainwater', icon: CloudRain },
      { to: '/mix', label: 'Mix Estimator', icon: BrickWall },
      { to: '/swale', label: 'Swale & Slope', icon: Waves },
      { to: '/fence', label: 'Fence Calculator', icon: Fence },
      { to: '/seed', label: 'Seed Rate', icon: Sprout },
      { to: '/pond', label: 'Pond Volume', icon: Droplets },
    ],
  },
  {
    label: 'Audio & Misc',
    items: [{ to: '/voice', label: 'Voice Tools', icon: Mic }],
  },
]

const COLLAPSE_KEY = 'utility-hub.nav.collapsed'

function readCollapsed(): Record<string, boolean> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(COLLAPSE_KEY) ?? '{}')
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, boolean>) : {}
  } catch {
    return {}
  }
}

function Brand() {
  return (
    <NavLink to="/" className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-200 dark:bg-slate-800 text-sky-700 dark:text-sky-400">
        <Wrench size={18} />
      </span>
      <span className="hidden text-base font-semibold tracking-tight sm:inline">Utility Hub</span>
    </NavLink>
  )
}

function NavItemLink({ to, label, icon: Icon, end, onNavigate, favorite, onToggleFavorite }: NavItem & { onNavigate?: () => void; favorite?: boolean; onToggleFavorite?: () => void }) {
  return (
    <div className="relative">
      <NavLink
        to={to}
        end={end}
        onClick={onNavigate}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-lg px-3 py-2 pr-8 text-sm font-medium transition-colors ${
            isActive
              ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
          }`
        }
      >
        <Icon size={18} />
        <span className="truncate">{t(label)}</span>
      </NavLink>
      {onToggleFavorite && (
        <button
          type="button"
          onClick={onToggleFavorite}
          aria-label={favorite ? t('Remove from favorites') : t('Add to favorites')}
          title={favorite ? t('Remove from favorites') : t('Add to favorites')}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-300 transition hover:text-amber-400 dark:text-slate-600 dark:hover:text-amber-400"
        >
          <Star size={13} className={favorite ? 'fill-amber-400 text-amber-400' : ''} />
        </button>
      )}
    </div>
  )
}

const navItemByTo = new Map<string, NavItem>(
  [allToolsItem, ...navGroups.flatMap((g) => g.items)].map((item) => [item.to, item]),
)

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(readCollapsed)
  const [favorites, setFavorites] = useState<string[]>(readFavorites)
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const filtered = q
    ? [...navItemByTo.values()].filter((item) =>
        t(item.label).toLowerCase().includes(q),
      )
    : null

  useEffect(() => {
    const sync = () => setFavorites(readFavorites())
    window.addEventListener(FAVORITES_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(FAVORITES_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const toggleFavorite = (id: string) =>
    setFavorites((current) => {
      const next = current.includes(id)
        ? current.filter((f) => f !== id)
        : [...current, id]
      writeFavorites(next)
      return next
    })

  const favItems = favorites
    .map((id) => navItemByTo.get(id))
    .filter((item): item is NavItem => !!item)

  const persist = (next: Record<string, boolean>) => {
    try {
      localStorage.setItem(COLLAPSE_KEY, JSON.stringify(next))
    } catch {
      // storage unavailable — collapse state just won't persist
    }
  }

  useEffect(() => {
    const active = navGroups.find((g) => g.items.some((item) => item.to === pathname))
    if (!active) return
    setCollapsed((current) => {
      if (!current[active.label]) return current
      const next = { ...current, [active.label]: false }
      persist(next)
      return next
    })
  }, [pathname])

  const toggle = (label: string) =>
    setCollapsed((current) => {
      const next = { ...current, [label]: !current[label] }
      persist(next)
      return next
    })

  return (
    <>
      <div className="relative mb-1">
        <Search
          size={15}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('Search tools')}
          aria-label={t('Search tools')}
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-8 pr-3 text-sm outline-none focus:border-sky-500 focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-slate-700 dark:bg-slate-900"
        />
      </div>
      {filtered ? (
        filtered.map((item) => (
          <NavItemLink
            key={item.to}
            {...item}
            onNavigate={onNavigate}
            favorite={favorites.includes(item.to)}
            onToggleFavorite={() => toggleFavorite(item.to)}
          />
        ))
      ) : (
        <>
      <NavItemLink {...allToolsItem} onNavigate={onNavigate} />
      {favItems.length > 0 && (
        <div className="mt-3">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            {t('Favorites')}
          </p>
          {favItems.map((item) => (
            <NavItemLink
              key={`fav-${item.to}`}
              {...item}
              onNavigate={onNavigate}
              favorite
              onToggleFavorite={() => toggleFavorite(item.to)}
            />
          ))}
        </div>
      )}
      {navGroups.map((group) => {
        const isCollapsed = !!collapsed[group.label]
        return (
          <div key={group.label} className="mt-3">
            <button
              type="button"
              onClick={() => toggle(group.label)}
              aria-expanded={!isCollapsed}
              className="flex w-full items-center justify-between px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-600 transition-colors hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              {t(group.label)}
              <ChevronDown
                size={13}
                className={`transition-transform ${isCollapsed ? '-rotate-90' : ''}`}
              />
            </button>
            {!isCollapsed &&
              group.items.map((item) => (
                <NavItemLink
                  key={item.to}
                  {...item}
                  onNavigate={onNavigate}
                  favorite={favorites.includes(item.to)}
                  onToggleFavorite={() => toggleFavorite(item.to)}
                />
              ))}
          </div>
        )
      })}
        </>
      )}
      <a
        href="https://games-hub-online.web.app/"
        target="_blank"
        rel="noopener noreferrer"
        onClick={onNavigate}
        className="mt-3 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-white"
      >
        <Gamepad2 size={18} />
        {t('Games Hub')}
        <ExternalLink size={12} className="ml-auto text-slate-500" />
      </a>
    </>
  )
}

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const ratedTool = TOOLS.find((tool) => tool.to === pathname)

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  useEffect(() => {
    const title = ratedTool ? `${t(ratedTool.title)} — Utility Hub` : 'Utility Hub'
    const description = ratedTool
      ? t(ratedTool.description)
      : 'Free browser tools for PDF, images, text, converters and calculators — no uploads, everything runs on your device.'
    document.title = title
    const meta =
      document.querySelector<HTMLMetaElement>('meta[name="description"]') ??
      Object.assign(document.createElement('meta'), { name: 'description' })
    meta.content = description
    if (!meta.parentNode) document.head.appendChild(meta)
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = `https://online-utilities.com${pathname}`
  }, [pathname, ratedTool])

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased">
      <a
        href="#main"
        className="absolute -top-20 left-4 z-50 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition-all focus:top-4"
      >
        {t('Skip to content')}
      </a>
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 px-4 py-3 backdrop-blur md:hidden print:hidden">
        <Brand />
        <CurrencySelect />
        <LangSelect />
        <ThemeToggle />
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          className="rounded-lg p-2 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      {menuOpen && (
        <nav id="mobile-nav" aria-label={t('Tools navigation')} className="max-h-[75vh] space-y-1 overflow-y-auto border-b border-slate-200 dark:border-slate-800 px-4 py-3 md:hidden print:hidden">
          <NavLinks onNavigate={() => setMenuOpen(false)} />
        </nav>
      )}

      <div className="mx-auto flex w-full max-w-6xl">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 px-4 py-6 md:flex print:hidden">
          <Brand />
          <nav
            aria-label={t('Tools navigation')}
            role="region"
            tabIndex={0}
            className="mt-8 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pr-1"
          >
            <NavLinks />
          </nav>
          <div className="mt-auto flex flex-wrap items-center gap-2">
            <CurrencySelect />
            <LangSelect />
            <ThemeToggle />
            <InstallButton />
          </div>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
            {t('Installable PWA — works offline')}
          </p>
        </aside>

        <div className="min-w-0 flex-1">
          <main id="main" tabIndex={-1} className="px-4 py-8 sm:px-8">
            {ratedTool && (
              <ToolRating
                key={pathname}
                toolId={ratedTool.id.slice(1)}
                toolName={ratedTool.title}
              />
            )}
            <ErrorBoundary resetKey={pathname}>
              <Outlet />
            </ErrorBoundary>
          </main>
          <footer className="border-t border-slate-200 px-4 pb-8 pt-6 text-center text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400 sm:px-8 print:hidden">
            <a
              href="https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=2Q8NHQCFDDLKQ&item_name=Tip&no_shipping=1&currency_code=EUR"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400/15 px-3 py-2 font-medium text-amber-800 transition hover:bg-amber-400/25 dark:text-amber-200"
            >
              <Coffee size={14} />
              {t('Buy me a coffee')}
            </a>
            <InstallButton />
            <BackupPanel />
            <p className="mt-3">
              {t('Your Files & Data Never Leave Your Device · Anonymous Usage Stats Only · TOG Utilities')}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <BugReport />
              <FeatureSuggest />
              <LegalNotice />
              <a
                href="https://games-hub-online.web.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-slate-600 underline-offset-2 transition hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-slate-200"
              >
                <Gamepad2 size={12} />
                {t('Games Hub')}
              </a>
              <SettingsMenu />
            </div>
          </footer>
        </div>
      </div>
    </div>
  )
}
