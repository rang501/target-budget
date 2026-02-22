<script setup lang="ts">
import type { GoalTreeItem } from '~/composables/useGoals'

const props = defineProps<{
  tree: GoalTreeItem[]
}>()

const totalBudget = computed(() => {
  return props.tree.reduce((sum, item) => sum + item.totalBudget, 0)
})

const breakdown = computed(() => {
  return props.tree
    .filter(item => item.totalBudget > 0 && !item.goal.done)
    .sort((a, b) => b.totalBudget - a.totalBudget)
})
</script>

<template>
  <div
    v-if="breakdown.length > 0"
    class="space-y-3"
  >
    <div
      v-for="item in breakdown"
      :key="item.goal.id"
      class="space-y-1"
    >
      <div class="flex items-center justify-between text-sm">
        <span class="truncate">{{ item.goal.title }}</span>
        <span class="font-medium shrink-0 ml-2">{{ formatCurrency(item.totalBudget) }}</span>
      </div>
      <div class="h-2 bg-muted rounded-full overflow-hidden">
        <div
          class="h-full bg-primary rounded-full transition-all"
          :style="{ width: `${totalBudget > 0 ? (item.totalBudget / totalBudget * 100) : 0}%` }"
        />
      </div>
    </div>
  </div>
  <p
    v-else
    class="text-sm text-muted"
  >
    No budget data to display
  </p>
</template>
