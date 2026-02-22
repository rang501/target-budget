<script setup lang="ts">
// Goals targeting this month, using tree to include children's budgets
import type { Goal, GoalTreeItem } from '~/composables/useGoals'

const props = defineProps<{
  year: number
  month: number
}>()

const {
  fundEntries,
  spendingEntries,
  accountEntries,
  totalFunds,
  totalSpending,
  totalAccountContributions,
  loading,
  fetchMonth,
  saveMonth,
  copyFromPrevious
} = useMonthFunds()

const { goalTree, fetchGoals } = useGoals()

const toast = useToast()
const saving = ref(false)

await Promise.all([fetchMonth(props.year, props.month), fetchGoals()])

interface MonthGoalEntry {
  id: number
  title: string
  deadline: string
  deadlineType: string | null
  totalBudget: number
  goal: Goal
}

function deadlineMatchesMonth(deadline: string, deadlineType: string | null, monthPrefix: string, monthStart: Date, monthEnd: Date): boolean {
  switch (deadlineType) {
    case 'month':
      return deadline.startsWith(monthPrefix)
    case 'week': {
      const weekDate = new Date(deadline + 'T00:00:00')
      const day = weekDate.getDay()
      const mondayOffset = weekDate.getDate() - day + (day === 0 ? -6 : 1)
      const weekStart = new Date(weekDate)
      weekStart.setDate(mondayOffset)
      const weekEnd = new Date(weekStart)
      weekEnd.setDate(weekEnd.getDate() + 6)
      return weekStart <= monthEnd && weekEnd >= monthStart
    }
    case 'day':
      return deadline.startsWith(monthPrefix)
    default:
      return false
  }
}

const monthGoals = computed(() => {
  const monthStart = new Date(props.year, props.month - 1, 1)
  const monthEnd = new Date(props.year, props.month, 0)
  const monthPrefix = `${props.year}-${String(props.month).padStart(2, '0')}`

  const result: MonthGoalEntry[] = []

  function collectFromTree(items: GoalTreeItem[]) {
    for (const item of items) {
      if (item.goal.done) continue
      if (item.goal.deadline && deadlineMatchesMonth(item.goal.deadline, item.goal.deadlineType, monthPrefix, monthStart, monthEnd)) {
        result.push({
          id: item.goal.id,
          title: item.goal.title,
          deadline: item.goal.deadline,
          deadlineType: item.goal.deadlineType,
          totalBudget: item.totalBudget,
          goal: item.goal
        })
        // Don't recurse — children's budgets are already included in totalBudget
        continue
      }
      if (item.children) {
        collectFromTree(item.children)
      }
    }
  }

  collectFromTree(goalTree.value)
  return result
})

const totalGoalBudgets = computed(() => monthGoals.value.reduce((sum, g) => sum + g.totalBudget, 0))

// Group spending entries by category group
interface SpendingGroup {
  groupId: number | null
  label: string | null
  icon: string | null
  sortOrder: number | null
  entries: typeof spendingEntries.value
}

const groupedSpending = computed(() => {
  const groups = new Map<number | null, SpendingGroup>()

  for (const entry of spendingEntries.value) {
    const key = entry.groupId
    if (!groups.has(key)) {
      groups.set(key, {
        groupId: key,
        label: entry.groupLabel,
        icon: entry.groupIcon,
        sortOrder: entry.groupSortOrder,
        entries: []
      })
    }
    groups.get(key)!.entries.push(entry)
  }

  // Sort: grouped items first (by group sortOrder from settings), ungrouped last
  return [...groups.values()].sort((a, b) => {
    if (a.groupId === null) return 1
    if (b.groupId === null) return -1
    return (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
  })
})
const remaining = computed(() => totalFunds.value - totalSpending.value - totalAccountContributions.value - totalGoalBudgets.value)

async function handleSave() {
  saving.value = true
  try {
    await saveMonth(props.year, props.month)
    toast.add({ title: 'Month saved', color: 'success' })
  } catch (e: unknown) {
    toast.add({ title: 'Error', description: (e as Error).message, color: 'error' })
  } finally {
    saving.value = false
  }
}

async function handleCopy() {
  try {
    await copyFromPrevious(props.year, props.month)
    toast.add({ title: 'Copied from previous month', color: 'success' })
  } catch (e: unknown) {
    toast.add({ title: 'Copy failed', description: (e as Error).message, color: 'error' })
  }
}

// Goal panel
const showGoalPanel = ref(false)
const selectedGoal = ref<Goal | null>(null)

function openGoalPanel(goal: Goal) {
  selectedGoal.value = goal
  showGoalPanel.value = true
}

async function handleGoalPanelSaved() {
  await fetchGoals()
}
</script>

<template>
  <div class="space-y-6">
    <!-- Actions -->
    <div class="flex items-center gap-2">
      <UButton
        label="Copy from previous month"
        icon="i-lucide-copy"
        variant="outline"
        color="neutral"
        size="sm"
        @click="handleCopy"
      />
      <div class="flex-1" />
      <UButton
        label="Save"
        icon="i-lucide-save"
        :loading="saving"
        @click="handleSave"
      />
    </div>

    <div
      v-if="loading"
      class="text-center py-8 text-muted"
    >
      <UIcon
        name="i-lucide-loader-2"
        class="w-8 h-8 animate-spin mx-auto"
      />
    </div>

    <template v-else>
      <!-- Empty state -->
      <div
        v-if="!fundEntries.length && !spendingEntries.length"
        class="text-center py-12 text-muted"
      >
        <UIcon
          name="i-lucide-banknote"
          class="w-12 h-12 mx-auto mb-4 opacity-50"
        />
        <p class="text-lg">
          No fund sources or spending categories configured
        </p>
        <p class="text-sm mb-4">
          Set them up in Settings first
        </p>
        <UButton
          label="Go to Settings"
          icon="i-lucide-settings"
          to="/settings"
        />
      </div>

      <template v-else>
        <!-- Summary -->
        <UCard :class="remaining >= 0 ? 'ring-success/30 ring-2' : 'ring-error/30 ring-2'">
          <div class="flex items-center justify-between gap-6">
            <MonthBreakdownChart
              :spending="totalSpending"
              :goals="totalGoalBudgets"
              :accounts="totalAccountContributions"
              :remaining="Math.max(remaining, 0)"
            />
            <div class="flex-1 space-y-3">
              <div>
                <p class="text-sm text-muted">
                  Remaining Budget
                </p>
                <p
                  class="text-3xl font-bold"
                  :class="remaining >= 0 ? 'text-success' : 'text-error'"
                >
                  {{ formatCurrency(remaining) }}
                </p>
              </div>
              <div class="text-sm text-muted space-y-1">
                <p>{{ formatCurrency(totalFunds) }} income</p>
                <p>- {{ formatCurrency(totalSpending) }} spending</p>
                <p v-if="totalAccountContributions > 0">
                  - {{ formatCurrency(totalAccountContributions) }} accounts
                </p>
                <p v-if="totalGoalBudgets > 0">
                  - {{ formatCurrency(totalGoalBudgets) }} goals
                </p>
              </div>
            </div>
          </div>
        </UCard>

        <!-- Income & Spending -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <!-- Fund Sources -->
          <UCard v-if="fundEntries.length">
            <template #header>
              <div class="flex items-center gap-2">
                <UIcon
                  name="i-lucide-trending-up"
                  class="w-5 h-5 text-success"
                />
                <span class="font-semibold">Income</span>
              </div>
            </template>

            <div class="space-y-3">
              <div
                v-for="entry in fundEntries"
                :key="entry.fundSourceId"
                class="flex items-center gap-3"
              >
                <span
                  class="text-sm flex-1 min-w-0 truncate"
                  :class="{ 'text-muted': !entry.active }"
                >
                  {{ entry.label }}
                  <UBadge
                    v-if="!entry.active"
                    variant="subtle"
                    color="neutral"
                    size="xs"
                    class="ml-1"
                  >inactive</UBadge>
                </span>
                <UInput
                  v-model.number="entry.amount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  class="w-32"
                  size="sm"
                >
                  <template #leading>
                    <span class="text-muted text-xs">€</span>
                  </template>
                </UInput>
              </div>

              <div class="flex items-center justify-between pt-2 border-t border-default">
                <span class="text-sm font-semibold">Total Income</span>
                <span class="text-lg font-bold text-success">{{ formatCurrency(totalFunds) }}</span>
              </div>
            </div>
          </UCard>

          <!-- Spending Categories -->
          <UCard v-if="spendingEntries.length">
            <template #header>
              <div class="flex items-center gap-2">
                <UIcon
                  name="i-lucide-trending-down"
                  class="w-5 h-5 text-error"
                />
                <span class="font-semibold">Fixed Spending</span>
              </div>
            </template>

            <div class="space-y-3">
              <template
                v-for="group in groupedSpending"
                :key="group.groupId ?? 'ungrouped'"
              >
                <!-- Group header -->
                <div
                  v-if="group.groupId !== null"
                  class="flex items-center gap-2 pt-1"
                >
                  <UIcon
                    :name="group.icon || 'i-lucide-folder'"
                    class="w-4 h-4 text-muted"
                  />
                  <span class="text-xs font-semibold text-muted uppercase tracking-wide">{{ group.label }}</span>
                </div>

                <div
                  v-for="entry in group.entries"
                  :key="entry.spendingCategoryId"
                  class="flex items-center gap-3"
                  :class="group.groupId !== null ? 'pl-6' : ''"
                >
                  <span
                    class="text-sm flex-1 min-w-0 truncate"
                    :class="{ 'text-muted': !entry.active }"
                  >
                    {{ entry.label }}
                    <UBadge
                      v-if="!entry.active"
                      variant="subtle"
                      color="neutral"
                      size="xs"
                      class="ml-1"
                    >inactive</UBadge>
                  </span>
                  <UInput
                    v-model.number="entry.amount"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    class="w-32"
                    size="sm"
                  >
                    <template #leading>
                      <span class="text-muted text-xs">€</span>
                    </template>
                  </UInput>
                </div>
              </template>

              <div class="flex items-center justify-between pt-2 border-t border-default">
                <span class="text-sm font-semibold">Total Spending</span>
                <span class="text-lg font-bold text-error">{{ formatCurrency(totalSpending) }}</span>
              </div>
            </div>
          </UCard>
        </div>

        <!-- Accounts & Planned Goals -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <!-- Accounts -->
          <UCard v-if="accountEntries.length">
            <template #header>
              <div class="flex items-center gap-2">
                <UIcon
                  name="i-lucide-landmark"
                  class="w-5 h-5 text-info"
                />
                <span class="font-semibold">Accounts</span>
              </div>
            </template>

            <div class="space-y-4">
              <div
                v-for="entry in accountEntries"
                :key="entry.accountId"
                class="space-y-1"
              >
                <div class="flex items-center gap-3">
                  <div class="flex-1 min-w-0">
                    <span
                      class="text-sm truncate"
                      :class="{ 'text-muted': !entry.active }"
                    >
                      {{ entry.label }}
                    </span>
                    <UBadge
                      variant="subtle"
                      :color="entry.type === 'savings' ? 'success' : 'warning'"
                      size="xs"
                      class="ml-1"
                    >
                      {{ entry.type === 'savings' ? 'Savings' : 'Credit' }}
                    </UBadge>
                  </div>
                  <UInput
                    v-model.number="entry.plannedAmount"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    class="w-32"
                    size="sm"
                  >
                    <template #leading>
                      <span class="text-muted text-xs">€</span>
                    </template>
                  </UInput>
                </div>
                <div class="text-xs text-muted">
                  <span>Balance: {{ formatCurrency(entry.balanceBefore) }} → {{ formatCurrency(entry.balanceBefore + entry.plannedAmount) }}</span>
                  <template v-if="entry.type === 'credit_card' && entry.creditLimit">
                    <span class="ml-2">Limit: {{ formatCurrency(entry.creditLimit) }}</span>
                  </template>
                </div>
                <div
                  v-if="entry.type === 'credit_card'"
                  class="flex items-center gap-3"
                >
                  <span class="text-xs text-muted shrink-0">Actual balance:</span>
                  <UInput
                    v-model.number="entry.actualBalance"
                    type="number"
                    step="0.01"
                    placeholder="Leave empty to use calculated"
                    class="flex-1"
                    size="xs"
                  />
                </div>
              </div>

              <div class="flex items-center justify-between pt-2 border-t border-default">
                <span class="text-sm font-semibold">Total Contributions</span>
                <span class="text-lg font-bold text-info">{{ formatCurrency(totalAccountContributions) }}</span>
              </div>
            </div>
          </UCard>

          <!-- Planned Goals -->
          <UCard>
            <template #header>
              <div class="flex items-center gap-2">
                <UIcon
                  name="i-lucide-target"
                  class="w-5 h-5 text-primary"
                />
                <span class="font-semibold">Planned Goals</span>
              </div>
            </template>

            <div
              v-if="monthGoals.length"
              class="space-y-3"
            >
              <div
                v-for="goal in monthGoals"
                :key="goal.id"
                class="flex items-center gap-3 hover:bg-elevated -mx-2 px-2 py-1.5 rounded-md transition-colors cursor-pointer"
                @click="openGoalPanel(goal)"
              >
                <span class="text-sm flex-1 min-w-0 truncate">{{ goal.title }}</span>
                <UBadge
                  variant="subtle"
                  color="neutral"
                  size="xs"
                >
                  {{ formatDeadline(goal.deadline!, goal.deadlineType) }}
                </UBadge>
                <span
                  v-if="goal.totalBudget"
                  class="text-sm font-medium text-primary shrink-0"
                >{{ formatCurrency(goal.totalBudget) }}</span>
              </div>

              <div class="flex items-center justify-between pt-2 border-t border-default">
                <span class="text-sm font-semibold">Total Goals</span>
                <span class="text-lg font-bold text-primary">{{ formatCurrency(totalGoalBudgets) }}</span>
              </div>
            </div>
            <p
              v-else
              class="text-sm text-muted"
            >
              No goals targeting this month.
            </p>
          </UCard>
        </div>
      </template>
    </template>

    <!-- Goal Panel -->
    <USlideover v-model:open="showGoalPanel">
      <template #header>
        <h3 class="text-lg font-semibold">
          {{ selectedGoal?.title }}
        </h3>
      </template>
      <template #body>
        <GoalPanel
          v-if="selectedGoal"
          :goal="selectedGoal"
          @saved="handleGoalPanelSaved"
          @close="showGoalPanel = false"
        />
      </template>
    </USlideover>
  </div>
</template>
