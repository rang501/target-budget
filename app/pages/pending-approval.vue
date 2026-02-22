<script setup lang="ts">
definePageMeta({ layout: false })
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-default">
    <div class="w-full max-w-sm space-y-6 p-6 text-center">
      <UIcon
        name="i-lucide-clock"
        class="w-16 h-16 mx-auto text-warning"
      />
      <h1 class="text-2xl font-bold">
        Pending Approval
      </h1>
      <p class="text-muted">
        Your account has been created, but an administrator needs to approve your access.
        Please check back later.
      </p>
      <UButton
        to="/login"
        label="Back to Login"
        variant="outline"
        color="neutral"
      />
    </div>
  </div>
</template>
