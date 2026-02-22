<script setup lang="ts">
const { fetchGoals, totalActiveBudget, goals } = useGoals()
await fetchGoals()

const showCompleted = ref(false)

const showForm = ref(false)
const activeCount = computed(() => goals.value.filter(g => !g.done).length)
const completedCount = computed(() => goals.value.filter(g => g.done).length)
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold">
          Goals
        </h1>
        <p class="text-sm text-muted mt-1">
          {{ activeCount }} active
          <span v-if="completedCount"> &middot; {{ completedCount }} completed</span>
          <span v-if="totalActiveBudget > 0"> &middot; {{ formatCurrency(totalActiveBudget) }} total budget</span>
        </p>
      </div>

      <div class="flex items-center gap-3">
        <label class="flex items-center gap-2 text-sm cursor-pointer">
          <USwitch v-model="showCompleted" />
          <span class="text-muted">Show completed</span>
        </label>
        <UButton
          label="New Goal"
          icon="i-lucide-plus"
          @click="showForm = true"
        />
      </div>
    </div>

    <GoalTree :show-completed="showCompleted" />

    <!-- Quick create modal accessible from page level too -->
    <UModal v-model:open="showForm">
      <template #header>
        <h3 class="text-lg font-semibold">
          New Goal
        </h3>
      </template>
      <template #body>
        <GoalForm
          @saved="showForm = false; fetchGoals()"
          @cancel="showForm = false"
        />
      </template>
    </UModal>
  </div>
</template>
