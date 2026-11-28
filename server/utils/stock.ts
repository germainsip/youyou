import type {
  Category,
  CategoryColor,
  CategoryTreeNode,
  DashboardSummary,
  ExpiryAlertStatus,
  StockItem,
  StockLevelStatus
} from '~~/shared/types/stock'
import { getDb } from './db'

interface RawCategoryRow {
  id: number
  name: string
  parent_id: number | null
  icon: string
  color: string
  is_perishable_default: number
  created_at: string
}

interface RawItemRow {
  id: number
  name: string
  category_id: number
  quantity: number
  unit: string
  min_quantity: number
  ideal_quantity: number | null
  expiration_date: string | null
  expiry_alert_days: number
  location: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export function computeDaysUntilExpiry(expirationDate: string | null): number | null {
  if (!expirationDate) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(`${expirationDate}T00:00:00`)
  if (Number.isNaN(target.getTime())) return null
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

export function computeExpiryStatus(
  daysUntilExpiry: number | null,
  expiryAlertDays: number
): ExpiryAlertStatus {
  if (daysUntilExpiry === null) return 'none'
  if (daysUntilExpiry < 0) return 'expired'
  if (daysUntilExpiry <= expiryAlertDays) return 'soon'
  return 'ok'
}

export function computeStockStatus(quantity: number, minQuantity: number): StockLevelStatus {
  if (quantity <= 0) return 'out'
  if (quantity <= minQuantity) return 'low'
  return 'ok'
}

function mapCategoryRow(row: RawCategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    parentId: row.parent_id,
    icon: row.icon || 'i-lucide-folder',
    color: (row.color || 'neutral') as CategoryColor,
    isPerishableDefault: Boolean(row.is_perishable_default),
    createdAt: row.created_at
  }
}

export function listAllCategories(): Category[] {
  const db = getDb()
  const rows = db.prepare(`
    SELECT id, name, parent_id, icon, color, is_perishable_default, created_at
    FROM categories
    ORDER BY name COLLATE NOCASE ASC
  `).all() as unknown as RawCategoryRow[]

  return rows.map(mapCategoryRow)
}

export function buildCategoryPathMap(categories: Category[]): Map<number, Category[]> {
  const byId = new Map<number, Category>()
  for (const cat of categories) {
    byId.set(cat.id, cat)
  }

  const pathMap = new Map<number, Category[]>()
  for (const cat of categories) {
    const chain: Category[] = []
    const visited = new Set<number>()
    let current: Category | undefined = cat
    while (current && !visited.has(current.id)) {
      visited.add(current.id)
      chain.unshift(current)
      current = current.parentId !== null ? byId.get(current.parentId) : undefined
    }
    pathMap.set(cat.id, chain)
  }

  return pathMap
}

export function getDescendantCategoryIds(categories: Category[], rootId: number): Set<number> {
  const childrenMap = new Map<number, number[]>()
  for (const cat of categories) {
    if (cat.parentId !== null) {
      const list = childrenMap.get(cat.parentId) ?? []
      list.push(cat.id)
      childrenMap.set(cat.parentId, list)
    }
  }

  const result = new Set<number>([rootId])
  const queue = [rootId]
  while (queue.length > 0) {
    const id = queue.shift()!
    const children = childrenMap.get(id) ?? []
    for (const childId of children) {
      if (!result.has(childId)) {
        result.add(childId)
        queue.push(childId)
      }
    }
  }
  return result
}

export function buildCategoryTree(
  categories: Category[],
  directCounts: Map<number, number>
): CategoryTreeNode[] {
  const pathMap = buildCategoryPathMap(categories)
  const nodeMap = new Map<number, CategoryTreeNode>()

  for (const cat of categories) {
    const path = pathMap.get(cat.id) ?? [cat]
    const direct = directCounts.get(cat.id) ?? 0
    nodeMap.set(cat.id, {
      ...cat,
      children: [],
      depth: path.length - 1,
      pathNames: path.map((p) => p.name),
      directItemCount: direct,
      totalItemCount: direct
    })
  }

  const roots: CategoryTreeNode[] = []
  for (const cat of categories) {
    const node = nodeMap.get(cat.id)!
    if (cat.parentId !== null && nodeMap.has(cat.parentId)) {
      nodeMap.get(cat.parentId)!.children.push(node)
    } else {
      roots.push(node)
    }
  }

  function computeTotals(node: CategoryTreeNode): number {
    let total = node.directItemCount
    for (const child of node.children) {
      total += computeTotals(child)
    }
    node.totalItemCount = total
    return total
  }

  for (const root of roots) {
    computeTotals(root)
  }

  return roots
}

export function listAllItems(categoriesInput?: Category[]): StockItem[] {
  const db = getDb()
  const categories = categoriesInput ?? listAllCategories()
  const byId = new Map(categories.map((c) => [c.id, c]))
  const pathMap = buildCategoryPathMap(categories)

  const rows = db.prepare(`
    SELECT id, name, category_id, quantity, unit, min_quantity, ideal_quantity,
           expiration_date, expiry_alert_days, location, notes, created_at, updated_at
    FROM items
    ORDER BY name COLLATE NOCASE ASC
  `).all() as unknown as RawItemRow[]

  return rows.map((row) => {
    const category = byId.get(row.category_id)
    const path = pathMap.get(row.category_id) ?? []
    const daysUntilExpiry = computeDaysUntilExpiry(row.expiration_date)
    const expiryStatus = computeExpiryStatus(daysUntilExpiry, row.expiry_alert_days)
    const stockStatus = computeStockStatus(row.quantity, row.min_quantity)

    return {
      id: row.id,
      name: row.name,
      categoryId: row.category_id,
      categoryPath: path.map((c) => c.name),
      categoryColor: category?.color ?? 'neutral',
      categoryIcon: category?.icon ?? 'i-lucide-folder',
      quantity: row.quantity,
      unit: row.unit,
      minQuantity: row.min_quantity,
      idealQuantity: row.ideal_quantity,
      expirationDate: row.expiration_date,
      expiryAlertDays: row.expiry_alert_days,
      location: row.location,
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      stockStatus,
      expiryStatus,
      daysUntilExpiry
    }
  })
}

export function getStockOverview() {
  const categories = listAllCategories()
  const items = listAllItems(categories)

  const directCounts = new Map<number, number>()
  const locationSet = new Set<string>()
  let outOfStockCount = 0
  let lowStockCount = 0
  let expiredCount = 0
  let expiringSoonCount = 0
  let alertItemsCount = 0
  let totalQuantityUnits = 0

  for (const item of items) {
    directCounts.set(item.categoryId, (directCounts.get(item.categoryId) ?? 0) + 1)
    if (item.location) locationSet.add(item.location)
    totalQuantityUnits += item.quantity

    const hasStockAlert = item.stockStatus === 'out' || item.stockStatus === 'low'
    const hasExpiryAlert = item.expiryStatus === 'expired' || item.expiryStatus === 'soon'

    if (item.stockStatus === 'out') outOfStockCount++
    if (item.stockStatus === 'low') lowStockCount++
    if (item.expiryStatus === 'expired') expiredCount++
    if (item.expiryStatus === 'soon') expiringSoonCount++
    if (hasStockAlert || hasExpiryAlert) alertItemsCount++
  }

  const categoryTree = buildCategoryTree(categories, directCounts)
  const summary: DashboardSummary = {
    totalItems: items.length,
    totalQuantityUnits: Math.round(totalQuantityUnits * 100) / 100,
    outOfStockCount,
    lowStockCount,
    expiredCount,
    expiringSoonCount,
    alertItemsCount,
    categoriesCount: categories.length,
    locations: Array.from(locationSet).sort((a, b) => a.localeCompare(b, 'fr'))
  }

  return {
    categories,
    categoryTree,
    items,
    summary
  }
}
