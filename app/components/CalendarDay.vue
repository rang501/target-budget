<script setup lang="ts">
import type { Goal } from '~/composables/useGoals'
import type { GoogleCalendarEvent } from '~/composables/useCalendar'

defineProps<{
  date: Date
  goals: Goal[]
  googleEvents: GoogleCalendarEvent[]
  isCurrentMonth: boolean
  isToday: boolean
}>()

const emit = defineEmits<{
  goalClick: [goal: Goal]
}>()

function deadlineColor(type: string | null): string {
  switch (type) {
    case 'day': return 'primary'
    case 'week': return 'info'
    case 'month': return 'warning'
    default: return 'neutral'
  }
}
</script>

<template>
  <div
    :class="[
      'min-h-24 p-1.5 bg-default',
      isCurrentMonth ? '' : 'opacity-40',
      isToday ? 'ring-2 ring-primary ring-inset' : ''
    ]"
  >
    <p :class="['text-xs font-medium mb-1', isToday ? 'text-primary' : 'text-muted']">
      {{ date.getDate() }}
    </p>

    <div class="space-y-0.5">
      <!-- Goals -->
      <div
        v-for="goal in goals.slice(0, 3)"
        :key="goal.id"
        class="text-xs truncate px-1 py-0.5 rounded cursor-pointer hover:opacity-80"
        :class="{
          'bg-primary/10 text-primary': goal.deadlineType === 'day',
          'bg-info/10 text-info': goal.deadlineType === 'week',
          'bg-warning/10 text-warning': goal.deadlineType === 'month',
          'line-through opacity-60': goal.done
        }"
        @click="emit('goalClick', goal)"
      >
        <span v-if="goal.budget" class="font-medium">{{ formatCurrency(goal.budget) }}</span>
        {{ goal.title }}
      </div>
      <p v-if="goals.length > 3" class="text-xs text-muted px-1">
        +{{ goals.length - 3 }} more
      </p>

      <!-- Google Calendar events -->
      <div
        v-for="evt in googleEvents.slice(0, 2)"
        :key="evt.id"
        class="text-xs truncate px-1 py-0.5 rounded bg-secondary/10 text-secondary"
      >
        {{ evt.summary }}
      </div>
    </div>
  </div>
</template>
