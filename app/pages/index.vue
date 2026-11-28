<script setup lang="ts">
import type { Category, StockItem } from '~~/shared/types/stock'
import {
  formatDateFr,
  formatQuantity,
  getCategoryColorBadge,
  getExpiryBadgeProps,
  getStockBadgeProps,
  getStockProgressPercent,
  getUrgencyScore
} from '~/utils/stockDisplay'

const route = useRoute()
const router = useRouter()

const {
  categories,
  categoryTree,
  items,
  summary,
  flatCategoryOptions,
  getCategoryDescendantIds,
  adjustItemQuantity,
  deleteItem
} = useStock()

type FilterMode = 'all' | 'alerts' | 'expiring' | 'low-stock'
type SortMode = 'urgency' | 'name' | 'expiry' | 'quantity'

const searchQuery = ref('')
const selectedCategoryId = ref<number | null>(null)
const filterMode = ref<FilterMode>('all')
const selectedLocation = ref<string>('__all__')
const sortMode = ref<SortMode>('urgency')

// Sync optional ?categoryId=... query param (e.g. from /categories)
watch(
  () => route.query.categoryId,
  (val) => {
    if (typeof val === 'string' && val.trim() !== '') {
      const parsed = Number(val)
      if (Number.isInteger(parsed) && parsed > 0) {
        selectedCategoryId.value = parsed
      }
    }
  },
  { immediate: true }
)

function selectCategory(id: number | null) {
  selectedCategoryId.value = id
  if (route.query.categoryId) {
    router.replace({ query: {} })
  }
}

// Modals state
const itemModalOpen = ref(false)
const editingItem = ref<StockItem | null>(null)
const categoryModalOpen = ref(false)
const categoryDefaultParentId = ref<number | null>(null)
const editingCategory = ref<Category | null>(null)
const deleteTarget = ref<StockItem | null>(null)
const deleting = ref(false)

function openCreateItem() {
  editingItem.value = null
  itemModalOpen.value = true
}

function openEditItem(item: StockItem) {
  editingItem.value = item
  itemModalOpen.value = true
}

function openCreateCategory(parentId: number | null = null) {
  editingCategory.value = null
  categoryDefaultParentId.value = parentId
  categoryModalOpen.value = true
}

async function confirmDeleteItem() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    const ok = await deleteItem(deleteTarget.value)
    if (ok) deleteTarget.value = null
  } finally {
    deleting.value = false
  }
}

const activeCategoryName = computed(() => {
  if (selectedCategoryId.value === null) return null
  const opt = flatCategoryOptions.value.find((o) => o.value === selectedCategoryId.value)
  return opt?.label ?? null
})

const mobileCategoryItems = computed(() => [
  { label: `Toutes les catégories (${summary.value.totalItems})`, value: '__all__' },
  ...flatCategoryOptions.value.map((opt) => ({
    label: opt.label,
    value: String(opt.value)
  }))
])

const mobileCategoryValue = computed({
  get: () => (selectedCategoryId.value !== null ? String(selectedCategoryId.value) : '__all__'),
  set: (val: string) => {
    selectCategory(val === '__all__' ? null : Number(val))
  }
})

const locationOptions = computed(() => [
  { label: 'Tous les emplacements', value: '__all__' },
  ...summary.value.locations.map((loc) => ({ label: loc, value: loc }))
])

const sortOptions = [
  { label: 'Trier : Priorité / Urgence', value: 'urgency' },
  { label: 'Trier : Nom (A → Z)', value: 'name' },
  { label: 'Trier : Date de péremption', value: 'expiry' },
  { label: 'Trier : Quantité croissante', value: 'quantity' }
]

const filterTabs = computed(() => [
  { label: `Tout (${items.value.length})`, value: 'all' as FilterMode },
  { label: `À surveiller (${summary.value.alertItemsCount})`, value: 'alerts' as FilterMode },
  {
    label: `Péremption (${summary.value.expiredCount + summary.value.expiringSoonCount})`,
    value: 'expiring' as FilterMode
  },
  {
    label: `À racheter (${summary.value.lowStockCount + summary.value.outOfStockCount})`,
    value: 'low-stock' as FilterMode
  }
])

const filteredItems = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  const allowedCatIds =
    selectedCategoryId.value !== null ? getCategoryDescendantIds(selectedCategoryId.value) : null

  let list = items.value.filter((item) => {
    if (allowedCatIds && !allowedCatIds.has(item.categoryId)) return false
    if (selectedLocation.value !== '__all__' && item.location !== selectedLocation.value) return false

    if (filterMode.value === 'alerts') {
      const hasAlert =
        item.stockStatus !== 'ok' ||
        item.expiryStatus === 'expired' ||
        item.expiryStatus === 'soon'
      if (!hasAlert) return false
    } else if (filterMode.value === 'expiring') {
      if (item.expiryStatus !== 'expired' && item.expiryStatus !== 'soon') return false
    } else if (filterMode.value === 'low-stock') {
      if (item.stockStatus !== 'out' && item.stockStatus !== 'low') return false
    }

    if (q) {
      const matchesName = item.name.toLowerCase().includes(q)
      const matchesCat = item.categoryPath.some((p) => p.toLowerCase().includes(q))
      const matchesLoc = item.location?.toLowerCase().includes(q) ?? false
      const matchesNotes = item.notes?.toLowerCase().includes(q) ?? false
      if (!matchesName && !matchesCat && !matchesLoc && !matchesNotes) return false
    }

    return true
  })

  list = [...list].sort((a, b) => {
    if (sortMode.value === 'name') {
      return a.name.localeCompare(b.name, 'fr')
    }
    if (sortMode.value === 'quantity') {
      return a.quantity - b.quantity || a.name.localeCompare(b.name, 'fr')
    }
    if (sortMode.value === 'expiry') {
      const da = a.daysUntilExpiry ?? 999999
      const db = b.daysUntilExpiry ?? 999999
      return da - db || a.name.localeCompare(b.name, 'fr')
    }
    // urgency
    return getUrgencyScore(b) - getUrgencyScore(a) || a.name.localeCompare(b.name, 'fr')
  })

  return list
})

function resetFilters() {
  searchQuery.value = ''
  selectedCategoryId.value = null
  filterMode.value = 'all'
  selectedLocation.value = '__all__'
}

const hasActiveFilters = computed(
  () =>
    searchQuery.value.trim() !== '' ||
    selectedCategoryId.value !== null ||
    filterMode.value !== 'all' ||
    selectedLocation.value !== '__all__'
)
</script>

<template>
  <UDashboardPanel id="stock-main">
    <template #header>
      <UDashboardNavbar title="Mon Stock">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>

        <template #right>
          <div class="flex items-center gap-2">
            <UButton
              color="neutral"
              variant="outline"
              icon="i-lucide-folder-plus"
              size="sm"
              @click="openCreateCategory(selectedCategoryId)"
            >
              <span class="hidden sm:inline">Catégorie</span>
            </UButton>
            <UButton
              icon="i-lucide-plus"
              size="sm"
              @click="openCreateItem"
            >
              Ajouter un article
            </UButton>
          </div>
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="space-y-5">
        <!-- KPI Cards -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            class="text-left rounded-xl border p-4 transition-colors cursor-pointer"
            :class="filterMode === 'all'
              ? 'border-primary/50 bg-primary/5'
              : 'border-default bg-default hover:bg-elevated/60'"
            @click="filterMode = 'all'"
          >
            <div class="flex items-center justify-between text-xs text-muted">
              <span>Articles suivis</span>
              <UIcon name="i-lucide-boxes" class="size-4 text-primary" />
            </div>
            <p class="mt-1.5 text-2xl font-bold tabular-nums text-highlighted">
              {{ summary.totalItems }}
            </p>
            <p class="mt-0.5 text-xs text-muted">
              Dans {{ summary.categoriesCount }} catégorie(s)
            </p>
          </button>

          <button
            type="button"
            class="text-left rounded-xl border p-4 transition-colors cursor-pointer"
            :class="filterMode === 'expiring'
              ? 'border-warning/60 bg-warning/10'
              : 'border-default bg-default hover:bg-elevated/60'"
            @click="filterMode = filterMode === 'expiring' ? 'all' : 'expiring'"
          >
            <div class="flex items-center justify-between text-xs text-muted">
              <span>Péremption proche</span>
              <UIcon
                name="i-lucide-clock-alert"
                class="size-4"
                :class="(summary.expiredCount + summary.expiringSoonCount) > 0 ? 'text-warning' : 'text-muted'"
              />
            </div>
            <p class="mt-1.5 text-2xl font-bold tabular-nums text-highlighted">
              {{ summary.expiredCount + summary.expiringSoonCount }}
            </p>
            <p class="mt-0.5 text-xs text-muted">
              <span v-if="summary.expiredCount > 0" class="text-error font-medium">
                {{ summary.expiredCount }} périmé(s)
              </span>
              <span v-else>Aucun périmé</span>
              · {{ summary.expiringSoonCount }} bientôt
            </p>
          </button>

          <button
            type="button"
            class="text-left rounded-xl border p-4 transition-colors cursor-pointer"
            :class="filterMode === 'low-stock'
              ? 'border-warning/60 bg-warning/10'
              : 'border-default bg-default hover:bg-elevated/60'"
            @click="filterMode = filterMode === 'low-stock' ? 'all' : 'low-stock'"
          >
            <div class="flex items-center justify-between text-xs text-muted">
              <span>À racheter</span>
              <UIcon
                name="i-lucide-shopping-cart"
                class="size-4"
                :class="(summary.lowStockCount + summary.outOfStockCount) > 0 ? 'text-warning' : 'text-muted'"
              />
            </div>
            <p class="mt-1.5 text-2xl font-bold tabular-nums text-highlighted">
              {{ summary.lowStockCount + summary.outOfStockCount }}
            </p>
            <p class="mt-0.5 text-xs text-muted">
              <span v-if="summary.outOfStockCount > 0" class="text-error font-medium">
                {{ summary.outOfStockCount }} en rupture
              </span>
              <span v-else>Aucune rupture</span>
              · {{ summary.lowStockCount }} stock bas
            </p>
          </button>

          <button
            type="button"
            class="text-left rounded-xl border p-4 transition-colors cursor-pointer"
            :class="filterMode === 'alerts'
              ? 'border-error/50 bg-error/5'
              : 'border-default bg-default hover:bg-elevated/60'"
            @click="filterMode = filterMode === 'alerts' ? 'all' : 'alerts'"
          >
            <div class="flex items-center justify-between text-xs text-muted">
              <span>Total à surveiller</span>
              <UIcon name="i-lucide-bell-ring" class="size-4 text-error" />
            </div>
            <p class="mt-1.5 text-2xl font-bold tabular-nums text-highlighted">
              {{ summary.alertItemsCount }}
            </p>
            <p class="mt-0.5 text-xs text-muted">
              Cliquer pour filtrer les urgences
            </p>
          </button>
        </div>

        <!-- Main Split Layout: Category Tree + Stock List -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <!-- Category Tree Panel (Desktop) -->
          <aside class="hidden lg:block lg:col-span-3 rounded-xl border border-default bg-default p-3 sticky top-4">
            <div class="flex items-center justify-between px-1.5 pb-2 mb-2 border-b border-default">
              <span class="text-xs font-semibold uppercase tracking-wider text-muted">
                Catégories
              </span>
              <div class="flex items-center gap-1">
                <UButton
                  size="xs"
                  color="neutral"
                  variant="ghost"
                  icon="i-lucide-folder-plus"
                  title="Nouvelle catégorie"
                  @click="openCreateCategory(selectedCategoryId)"
                />
                <UButton
                  size="xs"
                  color="neutral"
                  variant="ghost"
                  icon="i-lucide-settings-2"
                  to="/categories"
                  title="Gérer les catégories"
                />
              </div>
            </div>

            <div class="space-y-0.5">
              <div
                class="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm cursor-pointer transition-colors"
                :class="selectedCategoryId === null
                  ? 'bg-primary/12 text-primary font-medium'
                  : 'text-default hover:bg-elevated'"
                @click="selectCategory(null)"
              >
                <UIcon name="i-lucide-layers" class="size-4 shrink-0" />
                <span class="flex-1 truncate">Toutes les catégories</span>
                <span class="text-xs tabular-nums text-muted">{{ summary.totalItems }}</span>
              </div>

              <CategoryTreeItem
                v-for="node in categoryTree"
                :key="node.id"
                :node="node"
                :selected-id="selectedCategoryId"
                @select="selectCategory($event)"
                @add-child="openCreateCategory($event)"
              />
            </div>
          </aside>

          <!-- Stock Content Area -->
          <div class="lg:col-span-9 space-y-4">
            <!-- Mobile Category Picker -->
            <div class="lg:hidden">
              <USelect
                v-model="mobileCategoryValue"
                :items="mobileCategoryItems"
                value-key="value"
                label-key="label"
                icon="i-lucide-folder-tree"
                class="w-full"
              />
            </div>

            <!-- Search & Filters Bar -->
            <div class="rounded-xl border border-default bg-default p-3 space-y-3">
              <div class="flex flex-col sm:flex-row gap-2.5">
                <UInput
                  v-model="searchQuery"
                  icon="i-lucide-search"
                  placeholder="Rechercher un produit, une catégorie, un emplacement..."
                  class="flex-1"
                >
                  <template v-if="searchQuery" #trailing>
                    <UButton
                      color="neutral"
                      variant="link"
                      icon="i-lucide-x"
                      :padded="false"
                      @click="searchQuery = ''"
                    />
                  </template>
                </UInput>

                <USelect
                  v-model="selectedLocation"
                  :items="locationOptions"
                  value-key="value"
                  label-key="label"
                  icon="i-lucide-map-pin"
                  class="w-full sm:w-48"
                />

                <USelect
                  v-model="sortMode"
                  :items="sortOptions"
                  value-key="value"
                  label-key="label"
                  icon="i-lucide-arrow-up-down"
                  class="w-full sm:w-52"
                />
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap gap-1.5">
                  <UButton
                    v-for="tab in filterTabs"
                    :key="tab.value"
                    size="xs"
                    :color="filterMode === tab.value ? 'primary' : 'neutral'"
                    :variant="filterMode === tab.value ? 'soft' : 'ghost'"
                    @click="filterMode = tab.value"
                  >
                    {{ tab.label }}
                  </UButton>
                </div>

                <div v-if="hasActiveFilters" class="flex items-center gap-2">
                  <UBadge v-if="activeCategoryName" color="primary" variant="subtle" size="sm">
                    {{ activeCategoryName }}
                    <button
                      type="button"
                      class="ml-1 hover:text-highlighted"
                      @click="selectCategory(null)"
                    >
                      ×
                    </button>
                  </UBadge>
                  <UButton
                    size="xs"
                    color="neutral"
                    variant="link"
                    icon="i-lucide-rotate-ccw"
                    @click="resetFilters"
                  >
                    Réinitialiser
                  </UButton>
                </div>
              </div>
            </div>

            <!-- Items List -->
            <div v-if="filteredItems.length === 0" class="rounded-xl border border-dashed border-default bg-default/50 p-10 text-center">
              <UIcon name="i-lucide-package-open" class="mx-auto size-10 text-muted" />
              <p class="mt-3 text-base font-medium text-highlighted">
                Aucun article trouvé
              </p>
              <p class="mt-1 text-sm text-muted">
                {{ hasActiveFilters ? 'Essayez d\'élargir vos filtres ou la recherche.' : 'Ajoutez votre premier produit pour commencer votre inventaire.' }}
              </p>
              <div class="mt-4 flex justify-center gap-2">
                <UButton
                  v-if="hasActiveFilters"
                  color="neutral"
                  variant="outline"
                  @click="resetFilters"
                >
                  Effacer les filtres
                </UButton>
                <UButton icon="i-lucide-plus" @click="openCreateItem">
                  Ajouter un article
                </UButton>
              </div>
            </div>

            <div v-else class="rounded-xl border border-default bg-default overflow-hidden divide-y divide-default">
              <div
                v-for="item in filteredItems"
                :key="item.id"
                class="p-3.5 sm:p-4 hover:bg-elevated/40 transition-colors"
              >
                <div class="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
                  <!-- Product info + Hierarchy breadcrumb -->
                  <div class="flex-1 min-w-0 space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <UIcon
                        :name="item.categoryIcon || 'i-lucide-folder'"
                        class="size-4 shrink-0 text-muted"
                      />
                      <span class="font-semibold text-highlighted truncate">
                        {{ item.name }}
                      </span>

                      <UBadge
                        :color="getCategoryColorBadge(item.categoryColor)"
                        variant="subtle"
                        size="sm"
                      >
                        {{ item.categoryPath.join(' › ') }}
                      </UBadge>
                    </div>

                    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                      <span v-if="item.location" class="inline-flex items-center gap-1">
                        <UIcon name="i-lucide-map-pin" class="size-3.5" />
                        {{ item.location }}
                      </span>
                      <span v-if="item.notes" class="truncate max-w-md italic">
                        {{ item.notes }}
                      </span>
                    </div>
                  </div>

                  <!-- Expiry indicator -->
                  <div class="flex items-center justify-between md:justify-end gap-2 md:w-44 shrink-0">
                    <div class="text-left md:text-right">
                      <UBadge
                        :color="getExpiryBadgeProps(item).color"
                        :icon="getExpiryBadgeProps(item).icon"
                        variant="subtle"
                        size="sm"
                      >
                        {{ getExpiryBadgeProps(item).label }}
                      </UBadge>
                      <p v-if="item.expirationDate" class="mt-0.5 text-[11px] text-muted">
                        DLC : {{ formatDateFr(item.expirationDate) }}
                      </p>
                    </div>
                  </div>

                  <!-- Quantity & Restock indicator + Quick +/- -->
                  <div class="flex items-center justify-between md:justify-end gap-3 md:w-64 shrink-0">
                    <div class="flex-1 md:flex-initial md:w-36 space-y-1">
                      <div class="flex items-center justify-between gap-1.5">
                        <span class="text-sm font-semibold tabular-nums text-highlighted">
                          {{ formatQuantity(item.quantity, item.unit) }}
                        </span>
                        <UBadge
                          :color="getStockBadgeProps(item).color"
                          variant="subtle"
                          size="xs"
                        >
                          {{ getStockBadgeProps(item).label }}
                        </UBadge>
                      </div>
                      <UProgress
                        :model-value="getStockProgressPercent(item)"
                        :color="getStockBadgeProps(item).color"
                        size="xs"
                      />
                      <p class="text-[11px] text-muted tabular-nums">
                        Seuil min : {{ item.minQuantity }} {{ item.unit }}
                      </p>
                    </div>

                    <div class="flex items-center gap-1 shrink-0">
                      <UButton
                        size="xs"
                        color="neutral"
                        variant="outline"
                        icon="i-lucide-minus"
                        :disabled="item.quantity <= 0"
                        title="Retirer 1"
                        @click="adjustItemQuantity(item, -1)"
                      />
                      <UButton
                        size="xs"
                        color="neutral"
                        variant="outline"
                        icon="i-lucide-plus"
                        title="Ajouter 1"
                        @click="adjustItemQuantity(item, 1)"
                      />
                    </div>
                  </div>

                  <!-- Item actions -->
                  <div class="flex items-center justify-end gap-1 shrink-0">
                    <UButton
                      size="xs"
                      color="neutral"
                      variant="ghost"
                      icon="i-lucide-pencil"
                      title="Modifier"
                      @click="openEditItem(item)"
                    />
                    <UButton
                      size="xs"
                      color="error"
                      variant="ghost"
                      icon="i-lucide-trash-2"
                      title="Supprimer"
                      @click="deleteTarget = item"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Modals -->
      <ItemFormModal
        v-model:open="itemModalOpen"
        :editing-item="editingItem"
        :default-category-id="selectedCategoryId"
        @request-create-category="openCreateCategory(selectedCategoryId)"
      />

      <CategoryFormModal
        v-model:open="categoryModalOpen"
        :editing-category="editingCategory"
        :default-parent-id="categoryDefaultParentId"
      />

      <UModal
        :open="deleteTarget !== null"
        title="Supprimer cet article ?"
        :description="deleteTarget ? `Voulez-vous vraiment retirer « ${deleteTarget.name} » de votre stock ?` : ''"
        @update:open="(v) => { if (!v) deleteTarget = null }"
      >
        <template #footer>
          <div class="flex w-full justify-end gap-2">
            <UButton color="neutral" variant="ghost" @click="deleteTarget = null">
              Annuler
            </UButton>
            <UButton
              color="error"
              icon="i-lucide-trash-2"
              :loading="deleting"
              @click="confirmDeleteItem"
            >
              Supprimer
            </UButton>
          </div>
        </template>
      </UModal>
    </template>
  </UDashboardPanel>
</template>
