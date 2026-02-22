<script setup lang="ts">
import type { Goal } from '~/composables/useGoals'
import type { GoogleCalendarEvent } from '~/composables/useCalendar'

const props = defineProps<{
  goals: Goal[]
  googleEvents: GoogleCalendarEvent[]
}>()

const emit = defineEmits<{
  goalClick: [goal: Goal]
}>()

const { currentMonth, monthLabel, calendarDays, nextMonth, prevMonth, goToToday, getGoalsForDay, getEventsForDay, isSameDay } = useCalendar()

const today = new Date()
const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
</script>

<template>
  <div>
    <!-- Month navigation -->
    <div class="flex items-center justify-between mb-4">
      <div class="flex items-center gap-2">
        <UButton
          icon="i-lucide-chevron-left"
          variant="ghost"
          color="neutral"
          size="sm"
          @click="prevMonth"
        />
        <UButton
          icon="i-lucide-chevron-right"
          variant="ghost"
          color="neutral"
          size="sm"
          @click="nextMonth"
        />
        <h2 class="text-lg font-semibold ml-2">
          {{ monthLabel }}
        </h2>
      </div>
      <UButton
        label="Today"
        variant="outline"
        color="neutral"
        size="sm"
        @click="goToToday"
      />
    </div>

    <!-- Day of week headers -->
    <div class="grid grid-cols-7 gap-px mb-px">
      <div
        v-for="day in dayNames"
        :key="day"
        class="text-center text-xs font-medium text-muted py-2 bg-elevated"
      >
        {{ day }}
      </div>
    </div>

    <!-- Calendar grid -->
    <div class="grid grid-cols-7 gap-px bg-muted rounded-b-lg overflow-hidden">
      <CalendarDay
        v-for="day in calendarDays"
        :key="day.toISOString()"
        :date="day"
        :goals="getGoalsForDay(props.goals, day)"
        :google-events="getEventsForDay(props.googleEvents, day)"
        :is-current-month="day.getMonth() === currentMonth"
        :is-today="isSameDay(day, today)"
        @goal-click="emit('goalClick', $event)"
      />
    </div>
  </div>
</template>
