<script setup lang="ts">
const route = useRoute()
const slug = route.params.slug as string
const [yearStr, monthStr] = slug.split('-')
const year = Number(yearStr)
const month = Number(monthStr)

if (!year || !month || month < 1 || month > 12) {
  throw createError({ statusCode: 404, statusMessage: 'Invalid month' })
}

const { formatMonthLabel } = useMonthFunds()
const title = formatMonthLabel(year, month)
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center gap-4">
      <UButton
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="ghost"
        to="/funds"
      />
      <h1 class="text-2xl font-bold">
        {{ title }}
      </h1>
    </div>

    <MonthFundsView
      :year="year"
      :month="month"
    />
  </div>
</template>
