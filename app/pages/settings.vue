<script setup lang="ts">
const { user } = useUserSession()
const typedUser = computed(() => user.value as { name?: string, email?: string, avatarUrl?: string, role?: string } | null)
const isAdmin = computed(() => typedUser.value?.role === 'admin')
const toast = useToast()

const {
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
} = useBudgetCategories()

const {
  accounts,
  fetchAccounts,
  createAccount,
  updateAccount,
  deleteAccount,
  reorderAccounts
} = useAccounts()

await Promise.all([fetchFundSources(), fetchSpendingCategories(), fetchSpendingCategoryGroups(), fetchAccounts()])

function isHttpError(e: unknown): e is { response?: { status?: number }, message?: string } {
  return typeof e === 'object' && e !== null
}

async function handleDeleteFundSource(id: number) {
  try {
    await deleteFundSource(id)
    toast.add({ title: 'Source deleted', color: 'success' })
  } catch (e: unknown) {
    if (isHttpError(e) && e.response?.status === 409) {
      toast.add({ title: 'Cannot delete', description: 'This source has month data. Deactivate it instead.', color: 'warning' })
    } else {
      toast.add({ title: 'Error', description: (e as Error).message, color: 'error' })
    }
  }
}

async function handleDeleteSpendingCategory(id: number) {
  try {
    await deleteSpendingCategory(id)
    toast.add({ title: 'Category deleted', color: 'success' })
  } catch (e: unknown) {
    if (isHttpError(e) && e.response?.status === 409) {
      toast.add({ title: 'Cannot delete', description: 'This category has month data. Deactivate it instead.', color: 'warning' })
    } else {
      toast.add({ title: 'Error', description: (e as Error).message, color: 'error' })
    }
  }
}

async function handleDeleteSpendingCategoryGroup(id: number) {
  try {
    await deleteSpendingCategoryGroup(id)
    toast.add({ title: 'Group deleted', description: 'Categories have been moved to ungrouped.', color: 'success' })
  } catch (e: unknown) {
    toast.add({ title: 'Error', description: (e as Error).message, color: 'error' })
  }
}

async function handleDeleteAccount(id: number) {
  try {
    await deleteAccount(id)
    toast.add({ title: 'Account deleted', color: 'success' })
  } catch (e: unknown) {
    if (isHttpError(e) && e.response?.status === 409) {
      toast.add({ title: 'Cannot delete', description: 'This account has month data. Deactivate it instead.', color: 'warning' })
    } else {
      toast.add({ title: 'Error', description: (e as Error).message, color: 'error' })
    }
  }
}
</script>

<template>
  <div class="space-y-8">
    <h1 class="text-2xl font-bold">
      Settings
    </h1>

    <!-- User Info -->
    <UCard>
      <template #header>
        <div class="flex items-center gap-2">
          <UIcon
            name="i-lucide-user"
            class="w-5 h-5"
          />
          <span class="font-semibold">Your Account</span>
        </div>
      </template>

      <div class="flex items-center gap-4">
        <UAvatar
          :src="typedUser?.avatarUrl"
          :alt="typedUser?.name || ''"
          size="lg"
        />
        <div>
          <p class="font-medium">
            {{ typedUser?.name }}
          </p>
          <p class="text-sm text-muted">
            {{ typedUser?.email }}
          </p>
          <UBadge
            :color="isAdmin ? 'warning' : 'neutral'"
            variant="subtle"
            size="sm"
            class="mt-1"
          >
            {{ typedUser?.role || 'user' }}
          </UBadge>
        </div>
      </div>
    </UCard>

    <!-- Monthly Funds -->
    <UCard>
      <template #header>
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <UIcon
              name="i-lucide-banknote"
              class="w-5 h-5"
            />
            <span class="font-semibold">Monthly Funds</span>
          </div>
          <UButton
            label="Open Monthly Funds"
            icon="i-lucide-arrow-right"
            variant="outline"
            size="sm"
            to="/funds"
          />
        </div>
      </template>

      <p class="text-sm text-muted">
        Configure your income sources and fixed spending categories below, then create budget months on the Monthly Funds page.
      </p>
    </UCard>

    <!-- Fund Sources -->
    <UCard>
      <template #header>
        <div class="flex items-center gap-2">
          <UIcon
            name="i-lucide-banknote"
            class="w-5 h-5"
          />
          <span class="font-semibold">Fund Sources</span>
        </div>
      </template>

      <p class="text-sm text-muted mb-4">
        Configure income sources that appear on the monthly funds page (e.g. Salary, Freelance, Dividends).
      </p>

      <CategoryManager
        :items="fundSources"
        @create="(label) => createFundSource(label)"
        @update="(id, data) => updateFundSource(id, data)"
        @delete="handleDeleteFundSource"
        @reorder="reorderFundSources"
      />
    </UCard>

    <!-- Spending Categories -->
    <UCard>
      <template #header>
        <div class="flex items-center gap-2">
          <UIcon
            name="i-lucide-receipt"
            class="w-5 h-5"
          />
          <span class="font-semibold">Fixed Spending Categories</span>
        </div>
      </template>

      <p class="text-sm text-muted mb-4">
        Configure fixed monthly expenses. Create groups to organize categories, and drag items between groups.
      </p>

      <SpendingCategoryManager
        :groups="spendingCategoryGroups"
        :categories="spendingCategories"
        @create-group="(label, icon) => createSpendingCategoryGroup(label, icon)"
        @update-group="(id, data) => updateSpendingCategoryGroup(id, data)"
        @delete-group="handleDeleteSpendingCategoryGroup"
        @reorder-groups="reorderSpendingCategoryGroups"
        @create-category="(label, groupId) => createSpendingCategory(label, groupId)"
        @update-category="(id, data) => updateSpendingCategory(id, data)"
        @delete-category="handleDeleteSpendingCategory"
        @reorder-categories="reorderSpendingCategories"
      />
    </UCard>

    <!-- Accounts -->
    <UCard>
      <template #header>
        <div class="flex items-center gap-2">
          <UIcon
            name="i-lucide-landmark"
            class="w-5 h-5"
          />
          <span class="font-semibold">Accounts</span>
        </div>
      </template>

      <p class="text-sm text-muted mb-4">
        Configure savings accounts and credit cards. These appear on the monthly funds page for tracking balances and contributions.
      </p>

      <AccountManager
        :items="accounts"
        @create="(data) => createAccount(data)"
        @update="(id, data) => updateAccount(id, data)"
        @delete="handleDeleteAccount"
        @reorder="reorderAccounts"
      />
    </UCard>

    <!-- User Management (Admin only) -->
    <UCard v-if="isAdmin">
      <template #header>
        <div class="flex items-center gap-2">
          <UIcon
            name="i-lucide-users"
            class="w-5 h-5"
          />
          <span class="font-semibold">User Management</span>
        </div>
      </template>

      <UserManagement />
    </UCard>

    <!-- Google Calendar Status -->
    <UCard>
      <template #header>
        <div class="flex items-center gap-2">
          <UIcon
            name="i-simple-icons-google"
            class="w-5 h-5"
          />
          <span class="font-semibold">Google Calendar</span>
        </div>
      </template>

      <div class="space-y-3">
        <p class="text-sm text-muted">
          Google Calendar integration is configured during sign-in.
          Your calendar events will appear on the Calendar page.
        </p>
        <UButton
          to="/auth/google"
          external
          label="Reconnect Google Account"
          icon="i-simple-icons-google"
          variant="outline"
          color="neutral"
          size="sm"
        />
      </div>
    </UCard>
  </div>
</template>
