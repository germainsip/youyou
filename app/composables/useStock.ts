import type {
  Category,
  CategoryTreeNode,
  CreateCategoryInput,
  CreateItemInput,
  DashboardSummary,
  StockItem,
  UpdateCategoryInput,
  UpdateItemInput
} from '~~/shared/types/stock'

interface OverviewResponse {
  categories: Category[]
  categoryTree: CategoryTreeNode[]
  items: StockItem[]
  summary: DashboardSummary
}

export interface FlatCategoryOption {
  label: string
  value: number
  icon: string
  depth: number
  isPerishableDefault: boolean
}

export function useStock() {
  const toast = useToast()

  const { data: overview, pending, refresh, error } = useFetch<OverviewResponse>('/api/stock/overview', {
    key: 'stock-overview',
    default: () => ({
      categories: [],
      categoryTree: [],
      items: [],
      summary: {
        totalItems: 0,
        totalQuantityUnits: 0,
        outOfStockCount: 0,
        lowStockCount: 0,
        expiredCount: 0,
        expiringSoonCount: 0,
        alertItemsCount: 0,
        categoriesCount: 0,
        locations: []
      }
    })
  })

  const categories = computed(() => overview.value?.categories ?? [])
  const categoryTree = computed(() => overview.value?.categoryTree ?? [])
  const items = computed(() => overview.value?.items ?? [])
  const summary = computed(() => overview.value?.summary ?? {
    totalItems: 0,
    totalQuantityUnits: 0,
    outOfStockCount: 0,
    lowStockCount: 0,
    expiredCount: 0,
    expiringSoonCount: 0,
    alertItemsCount: 0,
    categoriesCount: 0,
    locations: []
  })

  const flatCategoryOptions = computed<FlatCategoryOption[]>(() => {
    const options: FlatCategoryOption[] = []
    function walk(nodes: CategoryTreeNode[]) {
      for (const node of nodes) {
        options.push({
          label: node.pathNames.join(' › '),
          value: node.id,
          icon: node.icon,
          depth: node.depth,
          isPerishableDefault: node.isPerishableDefault
        })
        if (node.children.length > 0) {
          walk(node.children)
        }
      }
    }
    walk(categoryTree.value)
    return options
  })

  function getCategoryDescendantIds(rootId: number): Set<number> {
    const childrenMap = new Map<number, number[]>()
    for (const cat of categories.value) {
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
      for (const childId of childrenMap.get(id) ?? []) {
        if (!result.has(childId)) {
          result.add(childId)
          queue.push(childId)
        }
      }
    }
    return result
  }

  function extractErrorMessage(err: unknown, fallback: string): string {
    if (err && typeof err === 'object') {
      const e = err as { data?: { statusMessage?: string; message?: string }; statusMessage?: string; message?: string }
      return e.data?.statusMessage || e.data?.message || e.statusMessage || e.message || fallback
    }
    return fallback
  }

  async function createItem(payload: CreateItemInput): Promise<boolean> {
    try {
      await $fetch('/api/items', { method: 'POST', body: payload })
      await refresh()
      toast.add({
        title: 'Article ajouté',
        description: `${payload.name} a été ajouté au stock.`,
        color: 'success',
        icon: 'i-lucide-check'
      })
      return true
    } catch (err) {
      toast.add({
        title: 'Erreur lors de l\'ajout',
        description: extractErrorMessage(err, 'Impossible d\'ajouter l\'article.'),
        color: 'error'
      })
      return false
    }
  }

  async function updateItem(id: number, payload: UpdateItemInput, silent = false): Promise<boolean> {
    try {
      await $fetch(`/api/items/${id}`, { method: 'PATCH', body: payload })
      await refresh()
      if (!silent) {
        toast.add({
          title: 'Article mis à jour',
          color: 'success',
          icon: 'i-lucide-check'
        })
      }
      return true
    } catch (err) {
      toast.add({
        title: 'Erreur de mise à jour',
        description: extractErrorMessage(err, 'Impossible de modifier l\'article.'),
        color: 'error'
      })
      return false
    }
  }

  async function adjustItemQuantity(item: StockItem, delta: number): Promise<void> {
    const nextQty = Math.max(0, Math.round((item.quantity + delta) * 100) / 100)
    await updateItem(item.id, { quantity: nextQty }, true)
  }

  async function deleteItem(item: StockItem): Promise<boolean> {
    try {
      await $fetch(`/api/items/${item.id}`, { method: 'DELETE' })
      await refresh()
      toast.add({
        title: 'Article supprimé',
        description: `${item.name} a été retiré du stock.`,
        color: 'neutral',
        icon: 'i-lucide-trash-2'
      })
      return true
    } catch (err) {
      toast.add({
        title: 'Suppression impossible',
        description: extractErrorMessage(err, 'Impossible de supprimer l\'article.'),
        color: 'error'
      })
      return false
    }
  }

  async function createCategory(payload: CreateCategoryInput): Promise<number | null> {
    try {
      const res = await $fetch<{ id: number }>('/api/categories', { method: 'POST', body: payload })
      await refresh()
      toast.add({
        title: 'Catégorie créée',
        description: `« ${payload.name} » est prête.`,
        color: 'success',
        icon: 'i-lucide-folder-plus'
      })
      return res.id
    } catch (err) {
      toast.add({
        title: 'Création impossible',
        description: extractErrorMessage(err, 'Impossible de créer la catégorie.'),
        color: 'error'
      })
      return null
    }
  }

  async function updateCategory(id: number, payload: UpdateCategoryInput): Promise<boolean> {
    try {
      await $fetch(`/api/categories/${id}`, { method: 'PATCH', body: payload })
      await refresh()
      toast.add({
        title: 'Catégorie modifiée',
        color: 'success',
        icon: 'i-lucide-check'
      })
      return true
    } catch (err) {
      toast.add({
        title: 'Modification impossible',
        description: extractErrorMessage(err, 'Impossible de modifier la catégorie.'),
        color: 'error'
      })
      return false
    }
  }

  async function deleteCategory(id: number, reassignToId?: number | null): Promise<boolean> {
    try {
      const query = reassignToId ? `?reassignToId=${reassignToId}` : ''
      await $fetch(`/api/categories/${id}${query}`, { method: 'DELETE' })
      await refresh()
      toast.add({
        title: 'Catégorie supprimée',
        color: 'neutral',
        icon: 'i-lucide-trash-2'
      })
      return true
    } catch (err) {
      toast.add({
        title: 'Suppression impossible',
        description: extractErrorMessage(err, 'Impossible de supprimer la catégorie.'),
        color: 'error'
      })
      return false
    }
  }

  return {
    overview,
    pending,
    error,
    refresh,
    categories,
    categoryTree,
    items,
    summary,
    flatCategoryOptions,
    getCategoryDescendantIds,
    createItem,
    updateItem,
    adjustItemQuantity,
    deleteItem,
    createCategory,
    updateCategory,
    deleteCategory
  }
}
