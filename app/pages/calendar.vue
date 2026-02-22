<script setup lang="ts">
import type { GoogleCalendarEvent } from '~/composables/useCalendar'
import type { Goal } from '~/composables/useGoals'

const { goals, fetchGoals } = useGoals()
const { timeRange } = useCalendar()
const requestFetch = useRequestFetch()

await fetchGoals()

const googleEvents = ref<GoogleCalendarEvent[]>([])
const googleConnected = ref(false)
const loadingGoogle = ref(false)

async function fetchGoogleEvents() {
  loadingGoogle.value = true
  try {
    const data = await requestFetch<{ events: GoogleCalendarEvent[], connected: boolean }>('/api/calendar/google', {
      params: {
        timeMin: timeRange.value.timeMin,
        timeMax: timeRange.value.timeMax
      }
    })
    googleEvents.value = data.events
    googleConnected.value = data.connected
  } catch {
    googleEvents.value = []
  } finally {
    loadingGoogle.value = false
  }
}

// Fetch Google events when month changes
watch(timeRange, () => {
  fetchGoogleEvents()
}, { immediate: true })

// Goal panel handling
const showPanel = ref(false)
const selectedGoal = ref<Goal | null>(null)

function onGoalClick(goal: Goal) {
  selectedGoal.value = goal
  showPanel.value = true
}

async function handlePanelSaved() {
  await fetchGoals()
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold">
        Calendar
      </h1>
      <div class="flex items-center gap-2">
        <UBadge
          v-if="googleConnected"
          variant="subtle"
          color="success"
          size="sm"
        >
          <UIcon
            name="i-simple-icons-google"
            class="w-3 h-3 mr-1"
          />
          Calendar connected
        </UBadge>
        <UBadge
          v-else
          variant="subtle"
          color="neutral"
          size="sm"
        >
          Google Calendar not connected
        </UBadge>
      </div>
    </div>

    <CalendarView
      :goals="goals.filter(g => !g.done && g.deadline)"
      :google-events="googleEvents"
      @goal-click="onGoalClick"
    />

    <!-- Legend -->
    <div class="flex items-center gap-4 text-xs text-muted">
      <div class="flex items-center gap-1">
        <span class="w-3 h-3 rounded bg-primary/20" /> Specific day
      </div>
      <div class="flex items-center gap-1">
        <span class="w-3 h-3 rounded bg-info/20" /> Week target
      </div>
      <div class="flex items-center gap-1">
        <span class="w-3 h-3 rounded bg-warning/20" /> Month target
      </div>
      <div
        v-if="googleConnected"
        class="flex items-center gap-1"
      >
        <span class="w-3 h-3 rounded bg-secondary/20" /> Google Calendar
      </div>
    </div>

    <!-- Goal panel -->
    <USlideover v-model:open="showPanel">
      <template #header>
        <h3 class="text-lg font-semibold">
          {{ selectedGoal?.title }}
        </h3>
      </template>
      <template #body>
        <GoalPanel
          v-if="selectedGoal"
          :goal="selectedGoal"
          @saved="handlePanelSaved"
          @close="showPanel = false"
        />
      </template>
    </USlideover>
  </div>
</template>
