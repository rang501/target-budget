<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import type { Goal } from '~/composables/useGoals'

const props = defineProps<{
  goal?: Goal
  parentId?: number | null
}>()
const emit = defineEmits<{
  saved: []
  cancel: []
}>()

const { createGoal, updateGoal } = useGoals()
const toast = useToast()

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  budget: z.number().nullable().optional(),
  deadline: z.string().nullable().optional(),
  deadlineType: z.enum(['day', 'week', 'month']).nullable().optional(),
  notes: z.string().nullable().optional(),
  parentId: z.number().nullable().optional()
})

type Schema = z.output<typeof schema>

const isEditing = computed(() => !!props.goal?.id)

const state = reactive<Schema>({
  title: props.goal?.title || '',
  budget: props.goal?.budget ?? null,
  deadline: props.goal?.deadline || null,
  deadlineType: props.goal?.deadlineType || 'month',
  notes: props.goal?.notes || '',
  parentId: props.goal?.parentId ?? props.parentId ?? null
})

const deadlineTypeOptions = [
  { label: 'Specific day', value: 'day' },
  { label: 'Week', value: 'week' },
  { label: 'Month', value: 'month' }
]

const deadlineInput = computed({
  get() {
    if (!state.deadline) return ''
    if (state.deadlineType === 'month') return state.deadline.substring(0, 7)
    if (state.deadlineType === 'week') return dateToWeek(state.deadline)
    return state.deadline
  },
  set(val: string) {
    if (!val) {
      state.deadline = null
      return
    }
    if (state.deadlineType === 'month') state.deadline = val + '-01'
    else if (state.deadlineType === 'week') state.deadline = weekToDate(val)
    else state.deadline = val
  }
})

const deadlineInputType = computed(() => {
  if (state.deadlineType === 'month') return 'month'
  if (state.deadlineType === 'week') return 'week'
  return 'date'
})

const submitting = ref(false)

async function onSubmit(event: FormSubmitEvent<Schema>) {
  submitting.value = true
  try {
    if (isEditing.value) {
      await updateGoal(props.goal.id, event.data)
      toast.add({ title: 'Goal updated', color: 'success' })
    } else {
      await createGoal(event.data)
      toast.add({ title: 'Goal created', color: 'success' })
    }
    emit('saved')
  } catch (e: unknown) {
    toast.add({ title: 'Error', description: (e as Error).message, color: 'error' })
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <UForm
    :schema="schema"
    :state="state"
    class="space-y-4"
    @submit="onSubmit"
  >
    <UFormField
      label="Title"
      name="title"
      required
    >
      <UInput
        v-model="state.title"
        placeholder="e.g., Garden tools, Trip to Japan"
        class="w-full"
      />
    </UFormField>

    <UFormField
      label="Budget"
      name="budget"
    >
      <UInput
        v-model.number="state.budget"
        type="number"
        step="0.01"
        placeholder="0.00"
        class="w-full"
      >
        <template #leading>
          <span class="text-muted text-sm">€</span>
        </template>
      </UInput>
    </UFormField>

    <div class="grid grid-cols-2 gap-4">
      <UFormField
        label="Target precision"
        name="deadlineType"
      >
        <USelect
          v-model="state.deadlineType"
          :items="deadlineTypeOptions"
          value-key="value"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="Target date"
        name="deadline"
      >
        <UInput
          v-model="deadlineInput"
          :type="deadlineInputType"
          class="w-full"
        />
      </UFormField>
    </div>

    <UFormField
      label="Notes"
      name="notes"
    >
      <UTextarea
        v-model="state.notes"
        placeholder="Additional details, links, notes..."
        :rows="4"
        class="w-full"
      />
    </UFormField>

    <div class="flex justify-end gap-2 pt-2">
      <UButton
        label="Cancel"
        color="neutral"
        variant="ghost"
        @click="emit('cancel')"
      />
      <UButton
        type="submit"
        :label="isEditing ? 'Update' : 'Create'"
        :loading="submitting"
      />
    </div>
  </UForm>
</template>
