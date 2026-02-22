<script setup lang="ts">
const { months, fetchMonths, createMonth, formatMonthLabel } = useMonthFunds()
const toast = useToast()

await fetchMonths()

// New month form
const showCreateModal = ref(false)
const now = new Date()
const newYear = ref(now.getFullYear())
const newMonth = ref(now.getMonth() + 1)
const copyPrevious = ref(true)
const creating = ref(false)

// Generate month options
const monthOptions = [
  { label: 'January', value: 1 },
  { label: 'February', value: 2 },
  { label: 'March', value: 3 },
  { label: 'April', value: 4 },
  { label: 'May', value: 5 },
  { label: 'June', value: 6 },
  { label: 'July', value: 7 },
  { label: 'August', value: 8 },
  { label: 'September', value: 9 },
  { label: 'October', value: 10 },
  { label: 'November', value: 11 },
  { label: 'December', value: 12 }
]

const yearOptions = Array.from({ length: 5 }, (_, i) => {
  const y = now.getFullYear() - 1 + i
  return { label: String(y), value: y }
})

const selectedYear = computed(() => Number(newYear.value))
const selectedMonth = computed(() => Number(newMonth.value))

const monthAlreadyExists = computed(() => {
  return months.value.some(m => m.year === selectedYear.value && m.month === selectedMonth.value)
})

async function handleCreate() {
  creating.value = true
  try {
    const result = await createMonth(selectedYear.value, selectedMonth.value, !!copyPrevious.value)
    if (copyPrevious.value && !result.copiedFrom) {
      toast.add({ title: 'Month created', description: 'Previous month not found — initialized with empty values.', color: 'warning' })
    } else {
      toast.add({ title: 'Month created', color: 'success' })
    }
    showCreateModal.value = false
    await fetchMonths()
    navigateTo(`/funds/${selectedYear.value}-${selectedMonth.value}`)
  } catch (e: unknown) {
    const err = e as { response?: { _data?: { statusMessage?: string } }, message?: string }
    const msg = err?.response?._data?.statusMessage || err.message
    toast.add({ title: 'Error', description: msg, color: 'error' })
  } finally {
    creating.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold">
        Monthly Funds
      </h1>
      <UButton
        label="New Month"
        icon="i-lucide-plus"
        @click="showCreateModal = true"
      />
    </div>

    <!-- Empty state -->
    <div
      v-if="!months.length"
      class="text-center py-16"
    >
      <UIcon
        name="i-lucide-banknote"
        class="w-16 h-16 mx-auto mb-4 text-muted opacity-50"
      />
      <h2 class="text-xl font-semibold mb-2">
        No budget months yet
      </h2>
      <p class="text-muted mb-6 max-w-md mx-auto">
        Create your first budget month to start tracking income and spending.
      </p>
      <UButton
        label="Create First Month"
        icon="i-lucide-plus"
        size="lg"
        @click="showCreateModal = true"
      />
    </div>

    <!-- Month cards -->
    <div
      v-else
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
    >
      <NuxtLink
        v-for="m in months"
        :key="`${m.year}-${m.month}`"
        :to="`/funds/${m.year}-${m.month}`"
        class="block"
      >
        <UCard class="hover:ring-2 hover:ring-primary/30 transition-all cursor-pointer h-full">
          <div class="space-y-3">
            <h3 class="font-semibold text-lg">{{ formatMonthLabel(m.year, m.month) }}</h3>

            <div class="flex items-center justify-between text-sm">
              <span class="text-muted">Income</span>
              <span class="font-medium text-success">{{ formatCurrency(m.totalFunds) }}</span>
            </div>

            <div class="flex items-center justify-between text-sm">
              <span class="text-muted">Spending</span>
              <span class="font-medium text-error">{{ formatCurrency(m.totalSpending) }}</span>
            </div>

            <div
              v-if="m.totalAccountContributions > 0"
              class="flex items-center justify-between text-sm"
            >
              <span class="text-muted">Accounts</span>
              <span class="font-medium text-info">{{ formatCurrency(m.totalAccountContributions) }}</span>
            </div>

            <div
              v-if="m.totalGoalBudgets > 0"
              class="flex items-center justify-between text-sm"
            >
              <span class="text-muted">Goals</span>
              <span class="font-medium text-primary">{{ formatCurrency(m.totalGoalBudgets) }}</span>
            </div>

            <div class="pt-2 border-t border-default flex items-center justify-between">
              <span class="text-sm font-medium">Remaining</span>
              <span
                class="text-lg font-bold"
                :class="m.remaining >= 0 ? 'text-success' : 'text-error'"
              >
                {{ formatCurrency(m.remaining) }}
              </span>
            </div>
          </div>
        </UCard>
      </NuxtLink>
    </div>

    <!-- Create Month Modal -->
    <UModal v-model:open="showCreateModal">
      <template #header>
        <h3 class="text-lg font-semibold">
          New Budget Month
        </h3>
      </template>
      <template #body>
        <div class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-1">Month</label>
              <USelect
                v-model="newMonth"
                :items="monthOptions"
                value-key="value"
                class="w-full"
              />
            </div>
            <div>
              <label class="block text-sm font-medium mb-1">Year</label>
              <USelect
                v-model="newYear"
                :items="yearOptions"
                value-key="value"
                class="w-full"
              />
            </div>
          </div>

          <label class="flex items-center gap-2 cursor-pointer">
            <UCheckbox v-model="copyPrevious" />
            <span class="text-sm">Copy values from previous month</span>
          </label>

          <p
            v-if="monthAlreadyExists"
            class="text-sm text-warning"
          >
            This month already exists. You can open it from the list.
          </p>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2">
          <UButton
            label="Cancel"
            color="neutral"
            variant="ghost"
            @click="showCreateModal = false"
          />
          <UButton
            label="Create"
            :loading="creating"
            :disabled="monthAlreadyExists"
            @click="handleCreate"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
