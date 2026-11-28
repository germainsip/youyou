<script setup lang="ts">
import type { Category, CategoryColor } from '~~/shared/types/stock'
import { CATEGORY_COLOR_OPTIONS, CATEGORY_ICON_OPTIONS } from '~/utils/stockDisplay'

const props = defineProps<{
  open: boolean
  editingCategory?: Category | null
  defaultParentId?: number | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  saved: [categoryId: number]
}>()

const { categories, flatCategoryOptions, getCategoryDescendantIds, createCategory, updateCategory } = useStock()

const isOpen = computed({
  get: () => props.open,
  set: (val) => emit('update:open', val)
})

const saving = ref(false)
const name = ref('')
const parentSelect = ref<string>('__root__')
const icon = ref('i-lucide-folder')
const color = ref<CategoryColor>('emerald')
const isPerishableDefault = ref(false)

watch(
  () => [props.open, props.editingCategory, props.defaultParentId] as const,
  ([open, cat, defParent]) => {
    if (!open) return
    if (cat) {
      name.value = cat.name
      parentSelect.value = cat.parentId !== null ? String(cat.parentId) : '__root__'
      icon.value = cat.icon
      color.value = cat.color
      isPerishableDefault.value = cat.isPerishableDefault
    } else {
      name.value = ''
      parentSelect.value = defParent !== null && defParent !== undefined ? String(defParent) : '__root__'
      const parentCat = defParent ? categories.value.find((c) => c.id === defParent) : undefined
      icon.value = parentCat?.icon ?? 'i-lucide-folder'
      color.value = parentCat?.color ?? 'emerald'
      isPerishableDefault.value = parentCat?.isPerishableDefault ?? false
    }
  },
  { immediate: true }
)

const parentOptions = computed(() => {
  const excluded = props.editingCategory
    ? getCategoryDescendantIds(props.editingCategory.id)
    : new Set<number>()

  return [
    { label: 'Aucune (catégorie principale)', value: '__root__' },
    ...flatCategoryOptions.value
      .filter((opt) => !excluded.has(opt.value))
      .map((opt) => ({
        label: opt.label,
        value: String(opt.value)
      }))
  ]
})

async function handleSubmit() {
  if (!name.value.trim()) return
  saving.value = true
  try {
    const parentId = parentSelect.value === '__root__' ? null : Number(parentSelect.value)
    if (props.editingCategory) {
      const ok = await updateCategory(props.editingCategory.id, {
        name: name.value.trim(),
        parentId,
        icon: icon.value,
        color: color.value,
        isPerishableDefault: isPerishableDefault.value
      })
      if (ok) {
        emit('saved', props.editingCategory.id)
        isOpen.value = false
      }
    } else {
      const newId = await createCategory({
        name: name.value.trim(),
        parentId,
        icon: icon.value,
        color: color.value,
        isPerishableDefault: isPerishableDefault.value
      })
      if (newId !== null) {
        emit('saved', newId)
        isOpen.value = false
      }
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :title="editingCategory ? 'Modifier la catégorie' : 'Nouvelle catégorie'"
    description="Organisez votre stock en catégories et sous-catégories illimitées."
  >
    <template #body>
      <form id="category-form" class="space-y-4" @submit.prevent="handleSubmit">
        <UFormField label="Nom de la catégorie" required>
          <UInput
            v-model="name"
            placeholder="Ex : Légumes, Surgelés, Produits ménagers..."
            autofocus
            class="w-full"
          />
        </UFormField>

        <UFormField label="Catégorie parente">
          <USelect
            v-model="parentSelect"
            :items="parentOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <UFormField label="Icône">
            <USelect
              v-model="icon"
              :items="CATEGORY_ICON_OPTIONS"
              value-key="value"
              label-key="label"
              :leading-icon="icon"
              class="w-full"
            />
          </UFormField>

          <UFormField label="Couleur">
            <USelect
              v-model="color"
              :items="CATEGORY_COLOR_OPTIONS"
              value-key="value"
              label-key="label"
              class="w-full"
            />
          </UFormField>
        </div>

        <div class="flex items-center justify-between rounded-lg border border-default p-3">
          <div class="space-y-0.5 pr-3">
            <p class="text-sm font-medium text-highlighted">Denrées périssables par défaut</p>
            <p class="text-xs text-muted">
              Active un rappel visuel pour renseigner la date de consommation des nouveaux articles.
            </p>
          </div>
          <USwitch v-model="isPerishableDefault" />
        </div>
      </form>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton color="neutral" variant="ghost" @click="isOpen = false">
          Annuler
        </UButton>
        <UButton
          type="submit"
          form="category-form"
          :loading="saving"
          :disabled="!name.trim()"
          :icon="editingCategory ? 'i-lucide-save' : 'i-lucide-folder-plus'"
        >
          {{ editingCategory ? 'Enregistrer' : 'Créer la catégorie' }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
