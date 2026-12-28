import { Check, Palette } from 'lucide-react'
import { useI18n } from '@/i18n/I18nProvider'
import { useTheme } from '@/features/theme/ThemeProvider'
import { BRAND_COLOR_PRESETS, DEFAULT_BRAND_COLOR, normalizeAccentColor } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface AccentSwitcherProps {
  /** Administrator-configured primary color shown as the “Site default” swatch. */
  defaultColor?: string | null
}

function useAccentState(defaultColor?: string | null) {
  const { t } = useI18n()
  const { accentOverride, setAccentOverride } = useTheme()
  const siteDefault = normalizeAccentColor(defaultColor) ?? DEFAULT_BRAND_COLOR.toLowerCase()
  const active = accentOverride?.toLowerCase() ?? null
  const presets = BRAND_COLOR_PRESETS.filter((preset) => preset.value.toLowerCase() !== siteDefault)
  return { t, active, siteDefault, presets, setAccentOverride }
}

/** Desktop header dropdown for choosing a visitor accent color. */
export function AccentMenu({ defaultColor }: AccentSwitcherProps) {
  const { t, active, siteDefault, presets, setAccentOverride } = useAccentState(defaultColor)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          aria-label={t('nav.accent')}
          title={t('nav.accent')}
          className="relative size-9 border-border/80 bg-card/70 shadow-none"
        >
          <Palette className="size-4" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border border-card"
            style={{ backgroundColor: active ?? siteDefault }}
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 p-2">
        <DropdownMenuLabel className="px-2 pb-1 pt-1.5">
          <span className="block text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-foreground">
            {t('nav.accent')}
          </span>
          <span className="mt-0.5 block text-[0.72rem] font-normal leading-relaxed text-muted-foreground">
            {t('nav.accentHint')}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => setAccentOverride(null)}
          className={cn('gap-3 rounded-lg', !active && 'bg-accent/70')}
        >
          <span
            aria-hidden="true"
            className="size-5 rounded-full border border-border"
            style={{ backgroundColor: siteDefault }}
          />
          <span className="flex-1 text-sm font-medium">{t('nav.accentDefault')}</span>
          {!active ? <Check className="size-4 !text-primary-ink" aria-hidden="true" /> : null}
        </DropdownMenuItem>
        {presets.map((preset) => {
          const selected = active === preset.value
          return (
            <DropdownMenuItem
              key={preset.id}
              onSelect={() => setAccentOverride(preset.value)}
              className={cn('gap-3 rounded-lg', selected && 'bg-accent/70')}
            >
              <span
                aria-hidden="true"
                className="size-5 rounded-full border border-black/10"
                style={{ backgroundColor: preset.value }}
              />
              <span className="flex-1 text-sm font-medium">{t(preset.labelKey)}</span>
              {selected ? <Check className="size-4 !text-primary-ink" aria-hidden="true" /> : null}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Compact swatch picker used inside the mobile navigation sheet. */
export function AccentPicker({ defaultColor, className }: AccentSwitcherProps & { className?: string }) {
  const { t, active, siteDefault, presets, setAccentOverride } = useAccentState(defaultColor)

  return (
    <div className={cn('grid gap-3', className)}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground">{t('nav.accent')}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{t('nav.accentHint')}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => setAccentOverride(null)}
          aria-pressed={!active}
          className={cn(
            'inline-flex h-9 items-center gap-2 rounded-lg border px-2.5 text-xs font-semibold transition-colors',
            !active
              ? 'border-foreground/60 bg-accent text-foreground'
              : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground',
          )}
        >
          <span
            aria-hidden="true"
            className="size-4 rounded-full border border-border"
            style={{ backgroundColor: siteDefault }}
          />
          {t('nav.accentDefault')}
        </button>
        {presets.map((preset) => {
          const selected = active === preset.value
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => setAccentOverride(preset.value)}
              aria-label={t(preset.labelKey)}
              aria-pressed={selected}
              title={t(preset.labelKey)}
              className={cn(
                'size-9 rounded-full border-2 transition-transform',
                selected
                  ? 'scale-105 border-foreground ring-2 ring-primary/40 ring-offset-2 ring-offset-background'
                  : 'border-transparent hover:scale-105',
              )}
              style={{ backgroundColor: preset.value }}
            />
          )
        })}
      </div>
    </div>
  )
}
