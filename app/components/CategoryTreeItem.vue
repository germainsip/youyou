<script setup lang="ts">
import type { CategoryTreeNode } from '~~/shared/types/stock'
import { getCategoryIconColorClass } from '~/utils/stockDisplay'

const props = defineProps<{
  node: CategoryTreeNode
  selectedId: number | null
}>()

const emit = defineEmits<{
  select: [id: number]
  addChild: [parentId: number]
}>()

const expanded = ref(true)
const hasChildren = computed(() => props.node.children.length > 0)
const isSelected = computed(() => props.selectedId === props.node.id)
</script>

<template>
  <div>
    <div
      class="group flex items-center gap-1 rounded-md px-1.5 py-1 text-sm transition-colors cursor-pointer"
      :class="isSelected
        ? 'bg-primary/12 text-primary font-medium'
        : 'text-default hover:bg-elevated'"
      :style="{ paddingLeft: `${node.depth * 14 + 6}px` }"
      @click="emit('select', node.id)"
    >
      <button
        v-if="hasChildren"
        type="button"
        class="flex size-5 shrink-0 items-center justify-center rounded hover:bg-accented/60 text-muted"
        :aria-label="expanded ? 'Réduire' : 'Déplier'"
        @click.stop="expanded = !expanded"
      >
        <UIcon
          :name="expanded ? 'i-lucide-chevron-down' : 'i-lucide-chevron-right'"
          class="size-3.5"
        />
      </button>
      <span v-else class="size-5 shrink-0" />

      <UIcon
        :name="node.icon || 'i-lucide-folder'"
        class="size-4 shrink-0"
        :class="isSelected ? 'text-primary' : getCategoryIconColorClass(node.color)"
      />

      <span class="flex-1 truncate">{{ node.name }}</span>

      <button
        type="button"
        class="opacity-0 group-hover:opacity-100 focus:opacity-100 flex size-5 shrink-0 items-center justify-center rounded hover:bg-accented text-muted hover:text-highlighted transition-opacity"
        title="Ajouter une sous-catégorie"
        @click.stop="emit('addChild', node.id)"
      >
        <UIcon name="i-lucide-plus" class="size-3.5" />
      </button>

      <span class="text-xs tabular-nums text-muted px-1">
        {{ node.totalItemCount }}
      </span>
    </div>

    <div v-if="hasChildren && expanded">
      <CategoryTreeItem
        v-for="child in node.children"
        :key="child.id"
        :node="child"
        :selected-id="selectedId"
        @select="emit('select', $event)"
        @add-child="emit('addChild', $event)"
      />
    </div>
  </div>
</template>
