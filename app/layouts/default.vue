<script setup lang="ts">
const { loggedIn, user, clear: logout } = useUserSession()

const navItems = computed(() => [
  {
    label: 'Dashboard',
    icon: 'i-lucide-layout-dashboard',
    to: '/'
  },
  {
    label: 'Goals',
    icon: 'i-lucide-target',
    to: '/goals'
  },
  {
    label: 'Funds',
    icon: 'i-lucide-banknote',
    to: '/funds'
  },
  {
    label: 'Calendar',
    icon: 'i-lucide-calendar',
    to: '/calendar'
  },
  {
    label: 'Settings',
    icon: 'i-lucide-settings',
    to: '/settings'
  }
])

async function handleLogout() {
  await logout()
  navigateTo('/login')
}
</script>

<template>
  <div>
    <UHeader v-if="loggedIn">
      <template #left>
        <NuxtLink
          to="/"
          class="flex items-center gap-2"
        >
          <UIcon
            name="i-lucide-wallet"
            class="w-6 h-6 text-primary"
          />
          <span class="font-bold text-lg">TargetBudget</span>
        </NuxtLink>
      </template>

      <UNavigationMenu :items="navItems" />

      <template #right>
        <UColorModeButton />
        <UDropdownMenu
          :items="[
            [{ label: user?.name || 'User', type: 'label' as const }],
            [
              { label: 'Settings', icon: 'i-lucide-settings', to: '/settings' },
              { label: 'Sign out', icon: 'i-lucide-log-out', onSelect: handleLogout }
            ]
          ]"
        >
          <UButton
            color="neutral"
            variant="ghost"
            size="sm"
            class="gap-2"
          >
            <UAvatar
              :src="(user as any)?.avatarUrl"
              :alt="user?.name || ''"
              size="xs"
            />
            <span class="hidden sm:inline text-sm">{{ user?.name }}</span>
          </UButton>
        </UDropdownMenu>
      </template>

      <template #body>
        <UNavigationMenu
          :items="navItems"
          orientation="vertical"
          class="-mx-2.5"
        />
      </template>
    </UHeader>

    <UMain>
      <UContainer class="py-6">
        <slot />
      </UContainer>
    </UMain>
  </div>
</template>
