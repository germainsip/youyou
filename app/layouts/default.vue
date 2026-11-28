<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const { summary } = useStock()

const navItems = computed<NavigationMenuItem[][]>(() => [
  [
    {
      label: 'Mon Stock',
      icon: 'i-lucide-boxes',
      to: '/',
      badge: summary.value.alertItemsCount > 0
        ? { label: String(summary.value.alertItemsCount), color: 'warning' as const }
        : undefined
    },
    {
      label: 'Catégories',
      icon: 'i-lucide-folder-tree',
      to: '/categories',
      badge: String(summary.value.categoriesCount)
    }
  ]
])
</script>

<template>
  <UDashboardGroup unit="rem">
    <UDashboardSidebar
      collapsible
      resizable
      :min-size="14"
      :default-size="16"
      :max-size="22"
      class="bg-elevated/40"
    >
      <template #header="{ collapsed }">
        <NuxtLink to="/" class="flex items-center gap-2.5 px-1 py-1 min-w-0">
          <div class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-inverted shadow-xs">
            <UIcon name="i-lucide-package-check" class="size-5" />
          </div>
          <div v-if="!collapsed" class="min-w-0">
            <p class="truncate text-sm font-semibold text-highlighted">YouYou Stock</p>
            <p class="truncate text-xs text-muted">Maison & Garde-manger</p>
          </div>
        </NuxtLink>
      </template>

      <template #default="{ collapsed }">
        <UNavigationMenu
          :collapsed="collapsed"
          :items="navItems"
          orientation="vertical"
          tooltip
        />

        <div v-if="!collapsed" class="mt-6 space-y-2 px-1">
          <p class="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
            Synthèse alertes
          </p>
          <div class="rounded-lg border border-default bg-default/70 p-3 space-y-2 text-xs">
            <div class="flex items-center justify-between">
              <span class="flex items-center gap-1.5 text-muted">
                <UIcon name="i-lucide-calendar-x" class="size-3.5 text-error" />
                Périmés
              </span>
              <UBadge :color="summary.expiredCount > 0 ? 'error' : 'neutral'" variant="subtle" size="sm">
                {{ summary.expiredCount }}
              </UBadge>
            </div>
            <div class="flex items-center justify-between">
              <span class="flex items-center gap-1.5 text-muted">
                <UIcon name="i-lucide-clock-alert" class="size-3.5 text-warning" />
                Péremption proche
              </span>
              <UBadge :color="summary.expiringSoonCount > 0 ? 'warning' : 'neutral'" variant="subtle" size="sm">
                {{ summary.expiringSoonCount }}
              </UBadge>
            </div>
            <div class="flex items-center justify-between">
              <span class="flex items-center gap-1.5 text-muted">
                <UIcon name="i-lucide-shopping-cart" class="size-3.5 text-warning" />
                À racheter / Rupture
              </span>
              <UBadge
                :color="(summary.lowStockCount + summary.outOfStockCount) > 0 ? 'warning' : 'neutral'"
                variant="subtle"
                size="sm"
              >
                {{ summary.lowStockCount + summary.outOfStockCount }}
              </UBadge>
            </div>
          </div>
        </div>
      </template>

      <template #footer="{ collapsed }">
        <div class="flex w-full items-center justify-between gap-2">
          <div v-if="!collapsed" class="text-xs text-muted truncate">
            Bientôt : Repas &amp; Courses
          </div>
          <UColorModeButton size="sm" />
        </div>
      </template>
    </UDashboardSidebar>

    <slot />
  </UDashboardGroup>
</template>
