import type { CategoryColor, StockItem } from '~~/shared/types/stock'

export const CATEGORY_COLOR_OPTIONS: { label: string; value: CategoryColor; dotClass: string }[] = [
  { label: 'Émeraude', value: 'emerald', dotClass: 'bg-emerald-500' },
  { label: 'Ambre', value: 'amber', dotClass: 'bg-amber-500' },
  { label: 'Bleu ciel', value: 'sky', dotClass: 'bg-sky-500' },
  { label: 'Violet', value: 'violet', dotClass: 'bg-violet-500' },
  { label: 'Rose', value: 'rose', dotClass: 'bg-rose-500' },
  { label: 'Orange', value: 'orange', dotClass: 'bg-orange-500' },
  { label: 'Turquoise', value: 'teal', dotClass: 'bg-teal-500' },
  { label: 'Neutre', value: 'neutral', dotClass: 'bg-neutral-500' }
]

export const CATEGORY_ICON_OPTIONS: { label: string; value: string }[] = [
  { label: 'Dossier', value: 'i-lucide-folder' },
  { label: 'Alimentation', value: 'i-lucide-utensils' },
  { label: 'Légumes', value: 'i-lucide-carrot' },
  { label: 'Fruits', value: 'i-lucide-apple' },
  { label: 'Produits laitiers', value: 'i-lucide-milk' },
  { label: 'Épicerie', value: 'i-lucide-wheat' },
  { label: 'Viande / Poisson', value: 'i-lucide-beef' },
  { label: 'Surgelés', value: 'i-lucide-snowflake' },
  { label: 'Boissons', value: 'i-lucide-cup-soda' },
  { label: 'Consommables', value: 'i-lucide-sparkles' },
  { label: 'Hygiène', value: 'i-lucide-droplets' },
  { label: 'Entretien', value: 'i-lucide-spray-can' },
  { label: 'Maison / Boîte', value: 'i-lucide-box' },
  { label: 'Piles / Énergie', value: 'i-lucide-battery-charging' },
  { label: 'Emballage', value: 'i-lucide-package' },
  { label: 'Pharmacie', value: 'i-lucide-pill' },
  { label: 'Bricolage', value: 'i-lucide-wrench' },
  { label: 'Animalerie', value: 'i-lucide-paw-print' }
]

export const UNIT_SUGGESTIONS = [
  'unité(s)',
  'kg',
  'g',
  'L',
  'mL',
  'boîte(s)',
  'paquet(s)',
  'bouteille(s)',
  'flacon(s)',
  'pot(s)',
  'barquette(s)',
  'rouleau(x)',
  'sachet(s)',
  'bocal(aux)'
]

export const LOCATION_SUGGESTIONS = [
  'Frigo',
  'Congélateur',
  'Placard cuisine',
  'Cellier',
  'Salle de bain',
  'Sous l\'évier',
  'Buanderie',
  'Garage',
  'Tiroir entrée'
]

export function getCategoryColorBadge(color: CategoryColor): 'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'error' | 'neutral' {
  switch (color) {
    case 'emerald':
    case 'teal':
      return 'success'
    case 'amber':
    case 'orange':
      return 'warning'
    case 'sky':
      return 'info'
    case 'rose':
      return 'error'
    case 'violet':
      return 'secondary'
    default:
      return 'neutral'
  }
}

export function getCategoryIconColorClass(color: CategoryColor): string {
  switch (color) {
    case 'emerald':
      return 'text-emerald-600 dark:text-emerald-400'
    case 'teal':
      return 'text-teal-600 dark:text-teal-400'
    case 'amber':
      return 'text-amber-600 dark:text-amber-400'
    case 'orange':
      return 'text-orange-600 dark:text-orange-400'
    case 'sky':
      return 'text-sky-600 dark:text-sky-400'
    case 'rose':
      return 'text-rose-600 dark:text-rose-400'
    case 'violet':
      return 'text-violet-600 dark:text-violet-400'
    default:
      return 'text-neutral-500 dark:text-neutral-400'
  }
}

export function formatDateFr(isoDate: string | null): string {
  if (!isoDate) return '—'
  const date = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) return isoDate
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date)
}

export function formatExpiryRelative(days: number | null): string {
  if (days === null) return 'Sans date'
  if (days < -1) return `Expiré depuis ${Math.abs(days)} j`
  if (days === -1) return 'Expiré hier'
  if (days === 0) return 'Expire aujourd\'hui'
  if (days === 1) return 'Expire demain'
  if (days <= 30) return `Dans ${days} j`
  const months = Math.floor(days / 30)
  return `Dans ~${months} mois`
}

export function formatQuantity(qty: number, unit: string): string {
  const formatted = Number.isInteger(qty) ? String(qty) : qty.toFixed(2).replace(/\.?0+$/, '')
  return `${formatted} ${unit}`
}

export function getStockBadgeProps(item: StockItem): {
  label: string
  color: 'error' | 'warning' | 'success'
  icon: string
} {
  if (item.stockStatus === 'out') {
    return { label: 'Rupture', color: 'error', icon: 'i-lucide-alert-octagon' }
  }
  if (item.stockStatus === 'low') {
    return { label: 'À racheter', color: 'warning', icon: 'i-lucide-shopping-cart' }
  }
  return { label: 'Stock OK', color: 'success', icon: 'i-lucide-check-circle-2' }
}

export function getExpiryBadgeProps(item: StockItem): {
  label: string
  color: 'error' | 'warning' | 'success' | 'neutral'
  icon: string
} {
  if (item.expiryStatus === 'expired') {
    return {
      label: formatExpiryRelative(item.daysUntilExpiry),
      color: 'error',
      icon: 'i-lucide-calendar-x'
    }
  }
  if (item.expiryStatus === 'soon') {
    return {
      label: formatExpiryRelative(item.daysUntilExpiry),
      color: 'warning',
      icon: 'i-lucide-clock-alert'
    }
  }
  if (item.expiryStatus === 'ok') {
    return {
      label: formatExpiryRelative(item.daysUntilExpiry),
      color: 'success',
      icon: 'i-lucide-calendar-check'
    }
  }
  return {
    label: 'Non périssable',
    color: 'neutral',
    icon: 'i-lucide-infinity'
  }
}

export function getStockProgressPercent(item: StockItem): number {
  const target = item.idealQuantity && item.idealQuantity > 0
    ? item.idealQuantity
    : Math.max(item.minQuantity * 2, 1)
  return Math.min(100, Math.max(0, Math.round((item.quantity / target) * 100)))
}

export function getUrgencyScore(item: StockItem): number {
  let score = 0
  if (item.expiryStatus === 'expired') score += 100
  else if (item.expiryStatus === 'soon') score += 70 - Math.min(30, item.daysUntilExpiry ?? 0)
  if (item.stockStatus === 'out') score += 90
  else if (item.stockStatus === 'low') score += 50
  return score
}
