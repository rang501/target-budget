export interface FundSource {
  id: number
  label: string
  sortOrder: number
  active: boolean
  createdAt: string
}

export interface SpendingCategoryGroup {
  id: number
  label: string
  icon: string
  sortOrder: number
  createdAt: string
}

export interface SpendingCategory {
  id: number
  label: string
  groupId: number | null
  sortOrder: number
  active: boolean
  createdAt: string
}

export function useBudgetCategories() {
  const fundSources = useState<FundSource[]>('fund-sources', () => [])
  const spendingCategories = useState<SpendingCategory[]>('spending-categories', () => [])
  const spendingCategoryGroups = useState<SpendingCategoryGroup[]>('spending-category-groups', () => [])
  const requestFetch = useRequestFetch()

  async function fetchFundSources() {
    fundSources.value = await requestFetch<FundSource[]>('/api/fund-sources')
  }

  async function fetchSpendingCategories() {
    spendingCategories.value = await requestFetch<SpendingCategory[]>('/api/spending-categories')
  }

  async function fetchSpendingCategoryGroups() {
    spendingCategoryGroups.value = await requestFetch<SpendingCategoryGroup[]>('/api/spending-category-groups')
  }

  // Fund sources
  async function createFundSource(label: string) {
    const created = await $fetch<FundSource>('/api/fund-sources', {
      method: 'POST',
      body: { label }
    })
    fundSources.value.push(created)
    return created
  }

  async function updateFundSource(id: number, data: Partial<FundSource>) {
    const updated = await $fetch<FundSource>(`/api/fund-sources/${id}`, {
      method: 'PUT',
      body: data
    })
    const index = fundSources.value.findIndex(s => s.id === id)
    if (index !== -1) fundSources.value[index] = updated
    return updated
  }

  async function deleteFundSource(id: number) {
    await $fetch(`/api/fund-sources/${id}`, { method: 'DELETE' })
    fundSources.value = fundSources.value.filter(s => s.id !== id)
  }

  async function reorderFundSources(items: Array<{ id: number, sortOrder: number }>) {
    await $fetch('/api/fund-sources/reorder', {
      method: 'POST',
      body: { items }
    })
    for (const item of items) {
      const source = fundSources.value.find(s => s.id === item.id)
      if (source) source.sortOrder = item.sortOrder
    }
  }

  // Spending categories
  async function createSpendingCategory(label: string, groupId?: number | null) {
    const created = await $fetch<SpendingCategory>('/api/spending-categories', {
      method: 'POST',
      body: { label, groupId: groupId ?? null }
    })
    spendingCategories.value.push(created)
    return created
  }

  async function updateSpendingCategory(id: number, data: Partial<SpendingCategory>) {
    const updated = await $fetch<SpendingCategory>(`/api/spending-categories/${id}`, {
      method: 'PUT',
      body: data
    })
    const index = spendingCategories.value.findIndex(c => c.id === id)
    if (index !== -1) spendingCategories.value[index] = updated
    return updated
  }

  async function deleteSpendingCategory(id: number) {
    await $fetch(`/api/spending-categories/${id}`, { method: 'DELETE' })
    spendingCategories.value = spendingCategories.value.filter(c => c.id !== id)
  }

  async function reorderSpendingCategories(items: Array<{ id: number, sortOrder: number, groupId?: number | null }>) {
    await $fetch('/api/spending-categories/reorder', {
      method: 'POST',
      body: { items }
    })
    for (const item of items) {
      const cat = spendingCategories.value.find(c => c.id === item.id)
      if (cat) {
        cat.sortOrder = item.sortOrder
        if (item.groupId !== undefined) cat.groupId = item.groupId
      }
    }
  }

  // Spending category groups
  async function createSpendingCategoryGroup(label: string, icon: string = 'i-lucide-folder') {
    const created = await $fetch<SpendingCategoryGroup>('/api/spending-category-groups', {
      method: 'POST',
      body: { label, icon }
    })
    spendingCategoryGroups.value.push(created)
    return created
  }

  async function updateSpendingCategoryGroup(id: number, data: Partial<SpendingCategoryGroup>) {
    const updated = await $fetch<SpendingCategoryGroup>(`/api/spending-category-groups/${id}`, {
      method: 'PUT',
      body: data
    })
    const index = spendingCategoryGroups.value.findIndex(g => g.id === id)
    if (index !== -1) spendingCategoryGroups.value[index] = updated
    return updated
  }

  async function deleteSpendingCategoryGroup(id: number) {
    await $fetch(`/api/spending-category-groups/${id}`, { method: 'DELETE' })
    spendingCategoryGroups.value = spendingCategoryGroups.value.filter(g => g.id !== id)
    // Categories in this group become ungrouped
    for (const cat of spendingCategories.value) {
      if (cat.groupId === id) cat.groupId = null
    }
  }

  async function reorderSpendingCategoryGroups(items: Array<{ id: number, sortOrder: number }>) {
    await $fetch('/api/spending-category-groups/reorder', {
      method: 'POST',
      body: { items }
    })
    for (const item of items) {
      const group = spendingCategoryGroups.value.find(g => g.id === item.id)
      if (group) group.sortOrder = item.sortOrder
    }
  }

  return {
    fundSources,
    spendingCategories,
    spendingCategoryGroups,
    fetchFundSources,
    fetchSpendingCategories,
    fetchSpendingCategoryGroups,
    createFundSource,
    updateFundSource,
    deleteFundSource,
    reorderFundSources,
    createSpendingCategory,
    updateSpendingCategory,
    deleteSpendingCategory,
    reorderSpendingCategories,
    createSpendingCategoryGroup,
    updateSpendingCategoryGroup,
    deleteSpendingCategoryGroup,
    reorderSpendingCategoryGroups
  }
}
