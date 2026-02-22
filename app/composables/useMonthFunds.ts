export interface FundEntry {
  fundSourceId: number
  label: string
  active: boolean
  amount: number
}

export interface SpendingEntry {
  spendingCategoryId: number
  label: string
  active: boolean
  amount: number
  groupId: number | null
  groupLabel: string | null
  groupIcon: string | null
  groupSortOrder: number | null
}

export interface AccountEntry {
  accountId: number
  label: string
  type: 'savings' | 'credit_card'
  creditLimit: number | null
  active: boolean
  plannedAmount: number
  actualBalance: number | null
  balanceBefore: number
}

export interface MonthSummary {
  year: number
  month: number
  totalFunds: number
  totalSpending: number
  totalAccountContributions: number
  totalGoalBudgets: number
  remaining: number
}

export function useMonthFunds() {
  const months = useState<MonthSummary[]>('month-funds-list', () => [])
  const fundEntries = useState<FundEntry[]>('month-fund-entries', () => [])
  const spendingEntries = useState<SpendingEntry[]>('month-spending-entries', () => [])
  const accountEntries = useState<AccountEntry[]>('month-account-entries', () => [])
  const loading = useState('month-funds-loading', () => false)
  const requestFetch = useRequestFetch()

  const totalFunds = computed(() => fundEntries.value.reduce((sum, e) => sum + (Number(e.amount) || 0), 0))
  const totalSpending = computed(() => spendingEntries.value.reduce((sum, e) => sum + (Number(e.amount) || 0), 0))
  const totalAccountContributions = computed(() =>
    accountEntries.value
      .filter(e => (Number(e.plannedAmount) || 0) > 0)
      .reduce((sum, e) => sum + (Number(e.plannedAmount) || 0), 0)
  )
  const remaining = computed(() => totalFunds.value - totalSpending.value - totalAccountContributions.value)

  function formatMonthLabel(year: number, month: number) {
    const date = new Date(year, month - 1)
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  }

  async function fetchMonths() {
    months.value = await requestFetch<MonthSummary[]>('/api/month-funds/list')
  }

  async function fetchMonth(year: number, month: number) {
    loading.value = true
    try {
      const data = await requestFetch<{
        year: number
        month: number
        funds: FundEntry[]
        spending: SpendingEntry[]
        accounts: AccountEntry[]
      }>('/api/month-funds', {
        params: { year, month }
      })
      fundEntries.value = data.funds
      spendingEntries.value = data.spending
      accountEntries.value = data.accounts ?? []
    } finally {
      loading.value = false
    }
  }

  async function saveMonth(year: number, month: number) {
    await $fetch('/api/month-funds', {
      method: 'PUT',
      body: {
        year,
        month,
        funds: fundEntries.value.map(e => ({
          fundSourceId: e.fundSourceId,
          amount: e.amount
        })),
        spending: spendingEntries.value.map(e => ({
          spendingCategoryId: e.spendingCategoryId,
          amount: e.amount
        })),
        accounts: accountEntries.value.map(e => ({
          accountId: e.accountId,
          plannedAmount: e.plannedAmount,
          actualBalance: e.actualBalance
        }))
      }
    })
  }

  async function createMonth(year: number, month: number, copyFromPrevious: boolean) {
    return await $fetch<{ ok: boolean, year: number, month: number, copiedFrom: { year: number, month: number } | null }>('/api/month-funds/create', {
      method: 'POST',
      body: { year, month, copyFromPrevious }
    })
  }

  async function copyFromPrevious(year: number, month: number) {
    let sourceYear = year
    let sourceMonth = month - 1
    if (sourceMonth < 1) {
      sourceMonth = 12
      sourceYear--
    }

    await $fetch('/api/month-funds/copy', {
      method: 'POST',
      body: {
        sourceYear,
        sourceMonth,
        targetYear: year,
        targetMonth: month
      }
    })

    await fetchMonth(year, month)
  }

  return {
    months,
    fundEntries,
    spendingEntries,
    accountEntries,
    totalFunds,
    totalSpending,
    totalAccountContributions,
    remaining,
    loading,
    formatMonthLabel,
    fetchMonths,
    fetchMonth,
    saveMonth,
    createMonth,
    copyFromPrevious
  }
}
