<script setup lang="ts">
import type { StockItem } from '~~/shared/types/stock'
import { LOCATION_SUGGESTIONS, UNIT_SUGGESTIONS } from '~/utils/stockDisplay'

const props = defineProps<{
  open: boolean
  editingItem?: StockItem | null
  defaultCategoryId?: number | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  saved: []
  requestCreateCategory: []
}>()

const { flatCategoryOptions, createItem, updateItem } = useStock()

const isOpen = computed({
  get: () => props.open,
  set: (val) => emit('update:open', val)
})

const saving = ref(false)
const name = ref('')
const categoryIdStr = ref<string>('')
const quantity = ref<number>(1)
const unit = ref('unité(s)')
const minQuantity = ref<number>(1)
const idealQuantity = ref<number | string | undefined>(undefined)
const expirationDate = ref<string>('')
const expiryAlertDays = ref<number>(7)
const location = ref<string>('')
const notes = ref<string>('')

const categorySelectItems = computed(() =>
  flatCategoryOptions.value.map((opt) => ({
    label: opt.label,
    value: String(opt.value),
    icon: opt.icon
  }))
)

const selectedCategoryOption = computed(() => {
  const id = Number(categoryIdStr.value)
  return flatCategoryOptions.value.find((c) => c.value === id)
})

watch(
  () => [props.open, props.editingItem, props.defaultCategoryId] as const,
  ([open, item, defCat]) => {
    if (!open) return
    if (item) {
      name.value = item.name
      categoryIdStr.value = String(item.categoryId)
      quantity.value = item.quantity
      unit.value = item.unit
      minQuantity.value = item.minQuantity
      idealQuantity.value = item.idealQuantity ?? undefined
      expirationDate.value = item.expirationDate ?? ''
      expiryAlertDays.value = item.expiryAlertDays
      location.value = item.location ?? ''
      notes.value = item.notes ?? ''
    } else {
      name.value = ''
      const fallbackId = defCat ?? flatCategoryOptions.value[0]?.value ?? ''
      categoryIdStr.value = fallbackId ? String(fallbackId) : ''
      quantity.value = 1
      unit.value = 'unité(s)'
      minQuantity.value = 1
      idealQuantity.value = undefined
      expirationDate.value = ''
      expiryAlertDays.value = 7
      location.value = ''
      notes.value = ''
    }
  },
  { immediate: true }
)

async function handleSubmit() {
  if (!name.value.trim() || !categoryIdStr.value) return
  saving.value = true
  try {
    const rawIdeal = idealQuantity.value
    const idealStr = rawIdeal === null || rawIdeal === undefined ? '' : String(rawIdeal).trim()
    const parsedIdeal = idealStr !== '' ? Number(idealStr) : null
    const parsedAlertDays = Number(expiryAlertDays.value)

    const payload = {
      name: name.value.trim(),
      categoryId: Number(categoryIdStr.value),
      quantity: Math.max(0, Number(quantity.value) || 0),
      unit: unit.value.trim() || 'unité(s)',
      minQuantity: Math.max(0, Number(minQuantity.value) || 0),
      idealQuantity: parsedIdeal !== null && !Number.isNaN(parsedIdeal) ? Math.max(0, parsedIdeal) : null,
      expirationDate: String(expirationDate.value ?? '').trim() || null,
      expiryAlertDays: Number.isFinite(parsedAlertDays) ? Math.max(0, parsedAlertDays) : 7,
      location: location.value.trim() || null,
      notes: notes.value.trim() || null
    }

    const ok = props.editingItem
      ? await updateItem(props.editingItem.id, payload)
      : await createItem(payload)

    if (ok) {
      emit('saved')
      isOpen.value = false
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :title="editingItem ? 'Modifier l\'article' : 'Ajouter un article au stock'"
    description="Renseignez la quantité, le seuil de réapprovisionnement et éventuellement la date de péremption."
    :ui="{ content: 'sm:max-w-xl' }"
  >
    <template #body>
      <form id="item-form" class="space-y-4" @submit.prevent="handleSubmit">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <UFormField label="Nom de l'article" required class="sm:col-span-2">
            <UInput
              v-model="name"
              placeholder="Ex : Haricots verts, Papier toilette, Piles AA..."
              autofocus
              class="w-full"
            />
          </UFormField>

          <UFormField label="Catégorie / Sous-catégorie" required class="sm:col-span-2">
            <div class="flex gap-2">
              <USelect
                v-model="categoryIdStr"
                :items="categorySelectItems"
                value-key="value"
                label-key="label"
                placeholder="Choisir une catégorie"
                class="flex-1"
              />
              <UButton
                type="button"
                color="neutral"
                variant="outline"
                icon="i-lucide-folder-plus"
                title="Créer une nouvelle catégorie"
                @click="emit('requestCreateCategory')"
              />
            </div>
          </UFormField>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <UFormField label="Quantité actuelle" required>
            <UInput
              v-model.number="quantity"
              type="number"
              step="any"
              min="0"
              class="w-full"
            />
          </UFormField>

          <UFormField label="Unité" required class="sm:col-span-2">
            <UInput
              v-model="unit"
              placeholder="unité(s), kg, L, boîte(s)..."
              class="w-full"
            />
            <div class="mt-1.5 flex flex-wrap gap-1">
              <button
                v-for="u in UNIT_SUGGESTIONS.slice(0, 8)"
                :key="u"
                type="button"
                class="rounded px-1.5 py-0.5 text-[11px] border transition-colors"
                :class="unit === u
                  ? 'border-primary bg-primary/10 text-primary font-medium'
                  : 'border-default text-muted hover:text-highlighted hover:bg-elevated'"
                @click="unit = u"
              >
                {{ u }}
              </button>
            </div>
          </UFormField>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-default bg-elevated/30 p-3">
          <UFormField
            label="Seuil d'alerte (à racheter)"
            hint="Avertit dès que stock ≤ seuil"
          >
            <UInput
              v-model.number="minQuantity"
              type="number"
              step="any"
              min="0"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Quantité idéale (optionnel)"
            hint="Cible pour la liste de courses"
          >
            <UInput
              v-model.number="idealQuantity"
              type="number"
              step="any"
              min="0"
              placeholder="Ex : 6"
              class="w-full"
            />
          </UFormField>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-default bg-elevated/30 p-3">
          <UFormField
            label="Date de consommation / péremption"
            :hint="selectedCategoryOption?.isPerishableDefault ? 'Recommandé pour cette catégorie' : 'Optionnel'"
          >
            <div class="flex gap-1.5">
              <UInput
                v-model="expirationDate"
                type="date"
                class="flex-1"
              />
              <UButton
                v-if="expirationDate"
                type="button"
                color="neutral"
                variant="ghost"
                icon="i-lucide-x"
                title="Effacer la date"
                @click="expirationDate = ''"
              />
            </div>
          </UFormField>

          <UFormField
            label="Alerter X jours avant"
            hint="Délai d'avertissement"
          >
            <UInput
              v-model.number="expiryAlertDays"
              type="number"
              min="0"
              max="365"
              :disabled="!expirationDate"
              class="w-full"
            />
          </UFormField>
        </div>

        <UFormField label="Emplacement (optionnel)">
          <UInput
            v-model="location"
            placeholder="Ex : Frigo, Placard cuisine, Cellier..."
            class="w-full"
          />
          <div class="mt-1.5 flex flex-wrap gap-1">
            <button
              v-for="loc in LOCATION_SUGGESTIONS.slice(0, 6)"
              :key="loc"
              type="button"
              class="rounded px-1.5 py-0.5 text-[11px] border transition-colors"
              :class="location === loc
                ? 'border-primary bg-primary/10 text-primary font-medium'
                : 'border-default text-muted hover:text-highlighted hover:bg-elevated'"
              @click="location = loc"
            >
              {{ loc }}
            </button>
          </div>
        </UFormField>

        <UFormField label="Notes (optionnel)">
          <UTextarea
            v-model="notes"
            placeholder="Marque préférée, format, remarques..."
            :rows="2"
            class="w-full"
          />
        </UFormField>
      </form>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton color="neutral" variant="ghost" @click="isOpen = false">
          Annuler
        </UButton>
        <UButton
          type="submit"
          form="item-form"
          :loading="saving"
          :disabled="!name.trim() || !categoryIdStr"
          :icon="editingItem ? 'i-lucide-save' : 'i-lucide-plus'"
        >
          {{ editingItem ? 'Enregistrer' : 'Ajouter au stock' }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
