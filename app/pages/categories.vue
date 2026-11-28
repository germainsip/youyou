<script setup lang="ts">
import type { Category, CategoryTreeNode } from '~~/shared/types/stock'
import { getCategoryColorBadge, getCategoryIconColorClass } from '~/utils/stockDisplay'

const {
  categories,
  categoryTree,
  flatCategoryOptions,
  deleteCategory
} = useStock()

const categoryModalOpen = ref(false)
const editingCategory = ref<Category | null>(null)
const defaultParentId = ref<number | null>(null)

const deleteCandidate = ref<CategoryTreeNode | null>(null)
const reassignToIdStr = ref<string>('__none__')
const deleting = ref(false)

interface FlattenedTreeRow {
  node: CategoryTreeNode
}

const flattenedRows = computed<FlattenedTreeRow[]>(() => {
  const rows: FlattenedTreeRow[] = []
  function walk(nodes: CategoryTreeNode[]) {
    for (const node of nodes) {
      rows.push({ node })
      if (node.children.length > 0) walk(node.children)
    }
  }
  walk(categoryTree.value)
  return rows
})

function openCreateRoot() {
  editingCategory.value = null
  defaultParentId.value = null
  categoryModalOpen.value = true
}

function openCreateChild(parentId: number) {
  editingCategory.value = null
  defaultParentId.value = parentId
  categoryModalOpen.value = true
}

function openEdit(node: CategoryTreeNode) {
  editingCategory.value = {
    id: node.id,
    name: node.name,
    parentId: node.parentId,
    icon: node.icon,
    color: node.color,
    isPerishableDefault: node.isPerishableDefault,
    createdAt: node.createdAt
  }
  defaultParentId.value = node.parentId
  categoryModalOpen.value = true
}

function openDeleteModal(node: CategoryTreeNode) {
  deleteCandidate.value = node
  const firstOther = flatCategoryOptions.value.find((o) => o.value !== node.id)
  reassignToIdStr.value = node.directItemCount > 0 && firstOther ? String(firstOther.value) : '__none__'
}

const reassignOptions = computed(() => {
  if (!deleteCandidate.value) return []
  return flatCategoryOptions.value
    .filter((o) => o.value !== deleteCandidate.value!.id)
    .map((o) => ({ label: o.label, value: String(o.value) }))
})

async function confirmDelete() {
  if (!deleteCandidate.value) return
  deleting.value = true
  try {
    const targetId = reassignToIdStr.value !== '__none__' ? Number(reassignToIdStr.value) : null
    const ok = await deleteCategory(deleteCandidate.value.id, targetId)
    if (ok) deleteCandidate.value = null
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <UDashboardPanel id="categories-panel">
    <template #header>
      <UDashboardNavbar title="Catégories & Sous-catégories">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>

        <template #right>
          <UButton icon="i-lucide-folder-plus" size="sm" @click="openCreateRoot">
            Nouvelle catégorie
          </UButton>
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="space-y-4 max-w-5xl">
        <UAlert
          color="info"
          variant="subtle"
          icon="i-lucide-info"
          title="Hiérarchie illimitée"
          description="Créez vos propres catégories et imbriquez des sous-catégories (ex : Alimentation › Légumes › Haricots verts). Filtrer une catégorie parente affiche automatiquement tous les articles de ses sous-catégories."
        />

        <div v-if="flattenedRows.length === 0" class="rounded-xl border border-dashed border-default p-10 text-center">
          <UIcon name="i-lucide-folder-tree" class="mx-auto size-10 text-muted" />
          <p class="mt-3 text-base font-medium text-highlighted">Aucune catégorie</p>
          <p class="mt-1 text-sm text-muted">
            Commencez par créer une catégorie principale (Alimentation, Consommables, Maison...).
          </p>
          <UButton class="mt-4" icon="i-lucide-folder-plus" @click="openCreateRoot">
            Créer une catégorie
          </UButton>
        </div>

        <div v-else class="rounded-xl border border-default bg-default divide-y divide-default overflow-hidden">
          <div
            v-for="{ node } in flattenedRows"
            :key="node.id"
            class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 hover:bg-elevated/40 transition-colors"
          >
            <div
              class="flex items-center gap-2.5 min-w-0"
              :style="{ paddingLeft: `${node.depth * 24}px` }"
            >
              <UIcon
                v-if="node.depth > 0"
                name="i-lucide-corner-down-right"
                class="size-4 shrink-0 text-muted"
              />
              <div class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-elevated">
                <UIcon
                  :name="node.icon || 'i-lucide-folder'"
                  class="size-4"
                  :class="getCategoryIconColorClass(node.color)"
                />
              </div>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-medium text-highlighted truncate">{{ node.name }}</span>
                  <UBadge
                    v-if="node.isPerishableDefault"
                    color="warning"
                    variant="subtle"
                    size="xs"
                  >
                    Périssable
                  </UBadge>
                  <UBadge
                    :color="getCategoryColorBadge(node.color)"
                    variant="outline"
                    size="xs"
                  >
                    {{ node.totalItemCount }} article(s)
                  </UBadge>
                </div>
                <p v-if="node.depth > 0" class="text-xs text-muted truncate">
                  {{ node.pathNames.join(' › ') }}
                </p>
              </div>
            </div>

            <div class="flex items-center justify-end gap-1.5 shrink-0">
              <UButton
                size="xs"
                color="neutral"
                variant="outline"
                icon="i-lucide-plus"
                @click="openCreateChild(node.id)"
              >
                Sous-catégorie
              </UButton>
              <UButton
                size="xs"
                color="neutral"
                variant="ghost"
                icon="i-lucide-eye"
                :to="`/?categoryId=${node.id}`"
                title="Voir les articles de cette catégorie"
              />
              <UButton
                size="xs"
                color="neutral"
                variant="ghost"
                icon="i-lucide-pencil"
                title="Modifier"
                @click="openEdit(node)"
              />
              <UButton
                size="xs"
                color="error"
                variant="ghost"
                icon="i-lucide-trash-2"
                title="Supprimer"
                @click="openDeleteModal(node)"
              />
            </div>
          </div>
        </div>
      </div>

      <CategoryFormModal
        v-model:open="categoryModalOpen"
        :editing-category="editingCategory"
        :default-parent-id="defaultParentId"
      />

      <UModal
        :open="deleteCandidate !== null"
        title="Supprimer la catégorie"
        :description="deleteCandidate ? `Catégorie : « ${deleteCandidate.pathNames.join(' › ')} »` : ''"
        @update:open="(v) => { if (!v) deleteCandidate = null }"
      >
        <template #body>
          <div v-if="deleteCandidate" class="space-y-3 text-sm">
            <UAlert
              v-if="deleteCandidate.children.length > 0"
              color="error"
              variant="subtle"
              icon="i-lucide-alert-triangle"
              title="Sous-catégories présentes"
              :description="`Cette catégorie contient ${deleteCandidate.children.length} sous-catégorie(s). Supprimez ou déplacez les sous-catégories avant de la supprimer.`"
            />
            <template v-else-if="deleteCandidate.directItemCount > 0">
              <p class="text-default">
                Cette catégorie contient <strong>{{ deleteCandidate.directItemCount }} article(s)</strong>.
                Choisissez la catégorie vers laquelle les déplacer avant la suppression :
              </p>
              <UFormField label="Déplacer les articles vers">
                <USelect
                  v-model="reassignToIdStr"
                  :items="reassignOptions"
                  value-key="value"
                  label-key="label"
                  class="w-full"
                />
              </UFormField>
            </template>
            <p v-else class="text-muted">
              Cette catégorie est vide et peut être supprimée sans risque.
            </p>
          </div>
        </template>

        <template #footer>
          <div class="flex w-full justify-end gap-2">
            <UButton color="neutral" variant="ghost" @click="deleteCandidate = null">
              Annuler
            </UButton>
            <UButton
              color="error"
              icon="i-lucide-trash-2"
              :loading="deleting"
              :disabled="!deleteCandidate || deleteCandidate.children.length > 0 || (deleteCandidate.directItemCount > 0 && reassignOptions.length === 0)"
              @click="confirmDelete"
            >
              Confirmer la suppression
            </UButton>
          </div>
        </template>
      </UModal>
    </template>
  </UDashboardPanel>
</template>
