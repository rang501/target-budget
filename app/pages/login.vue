<script setup lang="ts">
definePageMeta({ layout: false })

const route = useRoute()
const error = route.query.error
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-default">
    <div class="w-full max-w-sm space-y-6 p-6">
      <div class="text-center space-y-2">
        <div class="flex items-center justify-center gap-2 mb-4">
          <UIcon
            name="i-lucide-wallet"
            class="w-10 h-10 text-primary"
          />
        </div>
        <h1 class="text-2xl font-bold">
          TargetBudget
        </h1>
        <p class="text-muted">
          Sign in to manage your goals and budget
        </p>
      </div>

      <UAlert
        v-if="error"
        color="error"
        title="Authentication failed"
        description="Please try again."
        class="mb-4"
      />

      <UButton
        to="/auth/google"
        external
        icon="i-simple-icons-google"
        label="Sign in with Google"
        color="neutral"
        variant="outline"
        block
        size="lg"
      />
    </div>
  </div>
</template>
