export interface Account {
  id: number
  label: string
  type: 'savings' | 'credit_card'
  creditLimit: number | null
  sortOrder: number
  active: boolean
  createdAt: string
}

export function useAccounts() {
  const accounts = useState<Account[]>('accounts', () => [])
  const requestFetch = useRequestFetch()

  async function fetchAccounts() {
    accounts.value = await requestFetch<Account[]>('/api/accounts')
  }

  async function createAccount(data: { label: string, type: string, creditLimit?: number | null }) {
    const created = await $fetch<Account>('/api/accounts', {
      method: 'POST',
      body: data
    })
    accounts.value.push(created)
    return created
  }

  async function updateAccount(id: number, data: Partial<Account>) {
    const updated = await $fetch<Account>(`/api/accounts/${id}`, {
      method: 'PUT',
      body: data
    })
    const index = accounts.value.findIndex(a => a.id === id)
    if (index !== -1) accounts.value[index] = updated
    return updated
  }

  async function deleteAccount(id: number) {
    await $fetch(`/api/accounts/${id}`, { method: 'DELETE' })
    accounts.value = accounts.value.filter(a => a.id !== id)
  }

  async function reorderAccounts(items: Array<{ id: number, sortOrder: number }>) {
    await $fetch('/api/accounts/reorder', {
      method: 'POST',
      body: { items }
    })
    for (const item of items) {
      const account = accounts.value.find(a => a.id === item.id)
      if (account) account.sortOrder = item.sortOrder
    }
  }

  return {
    accounts,
    fetchAccounts,
    createAccount,
    updateAccount,
    deleteAccount,
    reorderAccounts
  }
}
