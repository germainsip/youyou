export type CategoryColor =
  | 'emerald'
  | 'amber'
  | 'sky'
  | 'violet'
  | 'rose'
  | 'orange'
  | 'teal'
  | 'neutral'

export interface Category {
  id: number
  name: string
  parentId: number | null
  icon: string
  color: CategoryColor
  isPerishableDefault: boolean
  createdAt: string
}

export interface CategoryTreeNode extends Category {
  children: CategoryTreeNode[]
  depth: number
  pathNames: string[]
  directItemCount: number
  totalItemCount: number
}

export type StockLevelStatus = 'out' | 'low' | 'ok'
export type ExpiryAlertStatus = 'expired' | 'soon' | 'ok' | 'none'

export interface StockItem {
  id: number
  name: string
  categoryId: number
  categoryPath: string[]
  categoryColor: CategoryColor
  categoryIcon: string
  quantity: number
  unit: string
  minQuantity: number
  idealQuantity: number | null
  expirationDate: string | null
  expiryAlertDays: number
  location: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
  // Computed status fields
  stockStatus: StockLevelStatus
  expiryStatus: ExpiryAlertStatus
  daysUntilExpiry: number | null
}

export interface DashboardSummary {
  totalItems: number
  totalQuantityUnits: number
  outOfStockCount: number
  lowStockCount: number
  expiredCount: number
  expiringSoonCount: number
  alertItemsCount: number
  categoriesCount: number
  locations: string[]
}

export interface CreateCategoryInput {
  name: string
  parentId?: number | null
  icon?: string
  color?: CategoryColor
  isPerishableDefault?: boolean
}

export interface UpdateCategoryInput {
  name?: string
  parentId?: number | null
  icon?: string
  color?: CategoryColor
  isPerishableDefault?: boolean
}

export interface CreateItemInput {
  name: string
  categoryId: number
  quantity: number
  unit: string
  minQuantity: number
  idealQuantity?: number | null
  expirationDate?: string | null
  expiryAlertDays?: number
  location?: string | null
  notes?: string | null
}

export interface UpdateItemInput {
  name?: string
  categoryId?: number
  quantity?: number
  unit?: string
  minQuantity?: number
  idealQuantity?: number | null
  expirationDate?: string | null
  expiryAlertDays?: number
  location?: string | null
  notes?: string | null
}
