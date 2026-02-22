export interface Goal {
  id: number
  title: string
  budget: number | null
  deadline: string | null
  deadlineType: 'day' | 'week' | 'month' | null
  done: boolean
  notes: string | null
  parentId: number | null
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface GoalTreeItem {
  label: string
  goal: Goal
  totalBudget: number
  children?: GoalTreeItem[]
  defaultExpanded?: boolean
  icon?: string
}

export interface GoalFunding {
  accountId: number
  accountLabel: string
  accountType: string
  amount: number
}

export function useGoals() {
  const goals = useState<Goal[]>('goals', () => [])
  const loading = useState('goals-loading', () => false)
  const requestFetch = useRequestFetch()

  async function fetchGoals() {
    loading.value = true
    try {
      goals.value = await requestFetch<Goal[]>('/api/goals')
    } finally {
      loading.value = false
    }
  }

  function buildTree(allGoals: Goal[], parentId: number | null): GoalTreeItem[] {
    return allGoals
      .filter(g => g.parentId === parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((g) => {
        const children = buildTree(allGoals, g.id)
        const childBudgetSum = children.reduce((sum, c) => sum + c.totalBudget, 0)
        return {
          label: g.title,
          goal: g,
          totalBudget: (g.budget || 0) + childBudgetSum,
          children: children.length > 0 ? children : undefined,
          defaultExpanded: !g.done
        }
      })
  }

  const goalTree = computed<GoalTreeItem[]>(() => {
    return buildTree(goals.value, null)
  })

  const totalActiveBudget = computed(() => {
    return goals.value
      .filter(g => !g.done)
      .reduce((sum, g) => sum + (g.budget || 0), 0)
  })

  const totalBudgetWithChildren = computed(() => {
    return goalTree.value.reduce((sum, item) => sum + item.totalBudget, 0)
  })

  async function createGoal(data: Partial<Goal>) {
    const created = await $fetch<Goal>('/api/goals', {
      method: 'POST',
      body: data
    })
    goals.value.push(created)
    return created
  }

  async function updateGoal(id: number, data: Partial<Goal>) {
    const updated = await $fetch<Goal>(`/api/goals/${id}`, {
      method: 'PUT',
      body: data
    })
    const index = goals.value.findIndex(g => g.id === id)
    if (index !== -1) goals.value[index] = updated
    return updated
  }

  async function deleteGoal(id: number) {
    await $fetch(`/api/goals/${id}`, { method: 'DELETE' })
    // Remove the goal and all its descendants
    const idsToRemove = new Set<number>()
    function collectIds(goalId: number) {
      idsToRemove.add(goalId)
      goals.value.filter(g => g.parentId === goalId).forEach(g => collectIds(g.id))
    }
    collectIds(id)
    goals.value = goals.value.filter(g => !idsToRemove.has(g.id))
  }

  async function reorderGoals(items: Array<{ id: number, parentId: number | null, sortOrder: number }>) {
    await $fetch('/api/goals/reorder', {
      method: 'POST',
      body: { items }
    })
    // Update local state
    for (const item of items) {
      const goal = goals.value.find(g => g.id === item.id)
      if (goal) {
        goal.parentId = item.parentId
        goal.sortOrder = item.sortOrder
      }
    }
  }

  async function fetchGoalFunding(goalId: number): Promise<GoalFunding[]> {
    return await $fetch<GoalFunding[]>(`/api/goals/${goalId}/funding`)
  }

  async function saveGoalFunding(goalId: number, funding: Array<{ accountId: number, amount: number }>) {
    await $fetch(`/api/goals/${goalId}/funding`, {
      method: 'PUT',
      body: { funding }
    })
  }

  return {
    goals,
    goalTree,
    loading,
    totalActiveBudget,
    totalBudgetWithChildren,
    fetchGoals,
    createGoal,
    updateGoal,
    deleteGoal,
    reorderGoals,
    buildTree,
    fetchGoalFunding,
    saveGoalFunding
  }
}
