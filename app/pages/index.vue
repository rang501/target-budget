<script setup lang="ts">
const { goals, goalTree, fetchGoals } = useGoals()
const { months, fetchMonths, formatMonthLabel } = useMonthFunds()
const requestFetch = useRequestFetch()

await Promise.all([fetchGoals(), fetchMonths()])

const goalMonthlyCosts = ref<Array<{ year: number, month: number, label: string, goals: number, accounts: number, spending: number }>>([])
try {
  goalMonthlyCosts.value = await requestFetch('/api/goals/monthly-costs')
} catch {
  // Silently ignore - dashboard works without cost data
}

// Build a map of goal id -> totalBudget (including children) from the tree
function collectBudgetMap(items: typeof goalTree.value, map: Map<number, number>) {
  for (const item of items) {
    map.set(item.goal.id, item.totalBudget)
    if (item.children) collectBudgetMap(item.children, map)
  }
}
const goalBudgetMap = computed(() => {
  const map = new Map<number, number>()
  collectBudgetMap(goalTree.value, map)
  return map
})

const upcomingDeadlines = computed(() => {
  const today = new Date().toISOString().split('T')[0]
  const cutoff = new Date(now.getFullYear(), now.getMonth() + 4, 0).toISOString().split('T')[0]
  return goals.value
    .filter(g => !g.done && g.deadline && g.deadline >= today && g.deadline <= cutoff)
    .sort((a, b) => (a.deadline || '').localeCompare(b.deadline || ''))
    .map(g => ({ ...g, totalBudget: goalBudgetMap.value.get(g.id) ?? g.budget ?? 0 }))
})

function deadlineMonth(deadline: string): string {
  const d = new Date(deadline + 'T00:00:00')
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

function isNewMonth(index: number): boolean {
  if (index === 0) return true
  const prev = upcomingDeadlines.value[index - 1]
  const curr = upcomingDeadlines.value[index]
  return deadlineMonth(prev.deadline!) !== deadlineMonth(curr.deadline!)
}

// Monthly funds - previous, current, next month
const now = new Date()
const sortedMonths = computed(() => {
  return [...months.value].sort((a, b) => a.year - b.year || a.month - b.month)
})

function getMonthData(year: number, month: number) {
  return sortedMonths.value.find(m => m.year === year && m.month === month)
}

const currentMonth = computed(() => getMonthData(now.getFullYear(), now.getMonth() + 1))

const displayMonths = computed(() => {
  const result: MonthSummary[] = []
  for (let offset = 0; offset <= 2; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1)
    const m = getMonthData(d.getFullYear(), d.getMonth() + 1)
    if (m) result.push(m)
  }
  return result
})
</script>

<template>
  <div class="space-y-8">
    <!-- Monthly Funds -->
    <div v-if="displayMonths.length">
      <div class="flex items-center justify-between mb-3">
        <div class="flex items-center gap-2">
          <UIcon
            name="i-lucide-banknote"
            class="w-5 h-5 text-primary"
          />
          <span class="font-semibold">Monthly Funds</span>
        </div>
        <UButton
          label="View All"
          variant="ghost"
          color="neutral"
          size="sm"
          to="/funds"
        />
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <NuxtLink
          v-for="item in displayMonths"
          :key="`${item.year}-${item.month}`"
          :to="`/funds/${item.year}-${item.month}`"
          class="block"
        >
          <UCard
            variant="soft"
            class="transition-all cursor-pointer h-full bg-primary/10 hover:bg-primary/15 ring-primary/20 ring-1"
            :class="[
              item.year === now.getFullYear() && item.month === now.getMonth() + 1
                && 'ring-2 ring-primary'
            ]"
          >
            <div class="space-y-2">
              <h3 class="font-semibold text-base">
                {{ formatMonthLabel(item.year, item.month) }}
                <UBadge
                  v-if="item.year === now.getFullYear() && item.month === now.getMonth() + 1"
                  variant="subtle"
                  color="primary"
                  size="xs"
                  class="ml-2"
                >
                  Current
                </UBadge>
              </h3>

              <div class="flex items-center justify-between text-sm">
                <span class="text-muted">Income</span>
                <span class="font-medium text-success">{{ formatCurrency(item.totalFunds) }}</span>
              </div>
              <div class="flex items-center justify-between text-sm">
                <span class="text-muted">Spending</span>
                <span class="font-medium text-error">{{ formatCurrency(item.totalSpending) }}</span>
              </div>
              <div class="flex items-center justify-between text-sm">
                <span class="text-muted">Goals</span>
                <span class="font-medium text-primary">{{ formatCurrency(item.totalGoalBudgets) }}</span>
              </div>
              <div class="pt-2 border-t border-default flex items-center justify-between">
                <span class="text-sm font-medium">Remaining</span>
                <span
                  class="font-bold"
                  :class="item.remaining >= 0 ? 'text-success' : 'text-error'"
                >
                  {{ formatCurrency(item.remaining) }}
                </span>
              </div>
            </div>
          </UCard>
        </NuxtLink>
      </div>
    </div>

    <!-- Empty state when no goals exist -->
    <div
      v-if="!goals.length"
      class="text-center py-16"
    >
      <UIcon
        name="i-lucide-target"
        class="w-16 h-16 mx-auto mb-4 text-muted opacity-50"
      />
      <h2 class="text-xl font-semibold mb-2">
        No goals yet
      </h2>
      <p class="text-muted mb-6 max-w-md mx-auto">
        Create your first goal to start tracking budgets, target dates, and progress.
      </p>
      <UButton
        label="Create Your First Goal"
        icon="i-lucide-plus"
        size="lg"
        to="/goals"
      />
    </div>

    <template v-if="goals.length">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Goal Costs Chart -->
        <UCard v-if="goalMonthlyCosts.length">
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon
                name="i-lucide-trending-up"
                class="w-5 h-5 text-primary"
              />
              <span class="font-semibold">Monthly Commitments</span>
            </div>
          </template>
          <GoalCostChart :data="goalMonthlyCosts" />
        </UCard>

        <!-- Current Month Breakdown Pie Chart -->
        <UCard v-if="currentMonth">
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon
                name="i-lucide-pie-chart"
                class="w-5 h-5 text-primary"
              />
              <span class="font-semibold">{{ formatMonthLabel(currentMonth.year, currentMonth.month) }} Breakdown</span>
            </div>
          </template>
          <MonthBreakdownChart
            :spending="currentMonth.totalSpending"
            :goals="currentMonth.totalGoalBudgets"
            :accounts="currentMonth.totalAccountContributions"
            :remaining="currentMonth.remaining > 0 ? currentMonth.remaining : 0"
          />
        </UCard>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Budget Breakdown -->
        <UCard>
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon
                name="i-lucide-bar-chart-3"
                class="w-5 h-5 text-primary"
              />
              <span class="font-semibold">Budget Breakdown</span>
            </div>
          </template>
          <BudgetSummary :tree="goalTree" />
        </UCard>

        <!-- Upcoming Targets -->
        <UCard>
          <template #header>
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <UIcon
                  name="i-lucide-clock"
                  class="w-5 h-5 text-warning"
                />
                <span class="font-semibold">Upcoming Targets</span>
              </div>
              <UButton
                label="New Goal"
                icon="i-lucide-plus"
                size="xs"
                to="/goals"
              />
            </div>
          </template>

          <div
            v-if="upcomingDeadlines.length"
            class="space-y-1"
          >
            <template
              v-for="(goal, index) in upcomingDeadlines"
              :key="goal.id"
            >
              <div
                v-if="isNewMonth(index)"
                :class="index > 0 ? 'pt-2' : ''"
              >
                <p class="text-xs font-semibold text-muted uppercase tracking-wide px-2 pb-1">
                  {{ deadlineMonth(goal.deadline!) }}
                </p>
              </div>
              <NuxtLink
                to="/goals"
                class="flex items-center justify-between hover:bg-elevated -mx-2 px-2 py-1.5 rounded-md transition-colors"
              >
                <div class="flex items-center gap-2 min-w-0">
                  <UIcon
                    name="i-lucide-circle"
                    class="w-3 h-3 text-primary shrink-0"
                  />
                  <span class="truncate text-sm">{{ goal.title }}</span>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <UBadge
                    variant="subtle"
                    color="neutral"
                    size="sm"
                  >
                    {{ formatDeadline(goal.deadline!, goal.deadlineType) }}
                  </UBadge>
                  <span
                    v-if="goal.totalBudget"
                    class="text-sm font-medium text-primary"
                  >
                    {{ formatCurrency(goal.totalBudget) }}
                  </span>
                </div>
              </NuxtLink>
            </template>
          </div>
          <p
            v-else
            class="text-sm text-muted"
          >
            No upcoming targets
          </p>
        </UCard>
      </div>
    </template>
  </div>
</template>
