<script setup lang="ts">
const toast = useToast()

interface User {
  id: number
  email: string
  name: string
  avatarUrl: string | null
  role: 'admin' | 'user'
  approved: boolean
  createdAt: string
}

const { data: users, refresh } = await useFetch<User[]>('/api/users')

async function toggleApproval(user: User) {
  try {
    await $fetch(`/api/users/${user.id}`, {
      method: 'PUT',
      body: { approved: !user.approved }
    })
    toast.add({
      title: user.approved ? 'User access revoked' : 'User approved',
      color: user.approved ? 'warning' : 'success'
    })
    refresh()
  } catch (e: unknown) {
    toast.add({ title: 'Error', description: (e as Error).message, color: 'error' })
  }
}

async function toggleRole(user: User) {
  try {
    await $fetch(`/api/users/${user.id}`, {
      method: 'PUT',
      body: { role: user.role === 'admin' ? 'user' : 'admin' }
    })
    toast.add({ title: 'Role updated', color: 'success' })
    refresh()
  } catch (e: unknown) {
    toast.add({ title: 'Error', description: (e as Error).message, color: 'error' })
  }
}
</script>

<template>
  <div class="space-y-4">
    <div
      v-if="!users?.length"
      class="text-center text-muted py-4"
    >
      No users found
    </div>

    <div
      v-for="user in users"
      :key="user.id"
      class="flex items-center gap-4 p-3 rounded-lg bg-elevated"
    >
      <UAvatar
        :src="user.avatarUrl || undefined"
        :alt="user.name"
        size="md"
      />

      <div class="flex-1 min-w-0">
        <p class="font-medium truncate">
          {{ user.name }}
        </p>
        <p class="text-sm text-muted truncate">
          {{ user.email }}
        </p>
      </div>

      <UBadge
        :color="user.role === 'admin' ? 'warning' : 'neutral'"
        variant="subtle"
        size="sm"
      >
        {{ user.role }}
      </UBadge>

      <div class="flex items-center gap-2">
        <USwitch
          :model-value="user.approved"
          @update:model-value="toggleApproval(user)"
        />
        <span class="text-xs text-muted w-16">
          {{ user.approved ? 'Approved' : 'Pending' }}
        </span>
      </div>

      <UDropdownMenu
        :items="[[
          {
            label: user.role === 'admin' ? 'Demote to user' : 'Promote to admin',
            icon: user.role === 'admin' ? 'i-lucide-arrow-down' : 'i-lucide-arrow-up',
            onSelect: () => toggleRole(user)
          }
        ]]"
      >
        <UButton
          icon="i-lucide-ellipsis-vertical"
          color="neutral"
          variant="ghost"
          size="xs"
        />
      </UDropdownMenu>
    </div>
  </div>
</template>
