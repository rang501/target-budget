<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import type { Goal } from '~/composables/useGoals'

const props = defineProps<{
  goal: Goal
}>()
const emit = defineEmits<{
  saved: []
  close: []
}>()

const { updateGoal, fetchGoalFunding, saveGoalFunding } = useGoals()
const { accounts, fetchAccounts } = useAccounts()
const toast = useToast()

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  budget: z.number().nullable().optional(),
  deadline: z.string().nullable().optional(),
  deadlineType: z.enum(['day', 'week', 'month']).nullable().optional(),
  notes: z.string().nullable().optional()
})

type Schema = z.output<typeof schema>

const state = reactive<Schema>({
  title: '',
  budget: null,
  deadline: null,
  deadlineType: 'month',
  notes: ''
})

// Sync state when goal prop changes
watch(() => props.goal, (g) => {
  if (g) {
    state.title = g.title
    state.budget = g.budget ?? null
    state.deadline = g.deadline || null
    state.deadlineType = g.deadlineType || 'month'
    state.notes = g.notes || ''
  }
}, { immediate: true })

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
    await updateGoal(props.goal.id, event.data)
    toast.add({ title: 'Goal updated', color: 'success' })
    emit('saved')
  } catch (e: unknown) {
    toast.add({ title: 'Error', description: (e as Error).message, color: 'error' })
  } finally {
    submitting.value = false
  }
}

// Images
interface GoalImage {
  id: number
  filename: string
  mimeType: string
  createdAt: string
}

const images = ref<GoalImage[]>([])
const loadingImages = ref(false)

async function fetchImages() {
  if (!props.goal?.id) return
  loadingImages.value = true
  try {
    const data = await $fetch<{ images: GoalImage[] }>(`/api/goals/${props.goal.id}`)
    images.value = data.images || []
  } finally {
    loadingImages.value = false
  }
}

async function uploadImage(files: FileList | File[]) {
  if (!files.length) return
  const formData = new FormData()
  for (const file of files) {
    formData.append('file', file)
  }
  try {
    const created = await $fetch<GoalImage[]>(`/api/goals/${props.goal.id}/images`, {
      method: 'POST',
      body: formData
    })
    images.value.push(...created)
    toast.add({ title: 'Image uploaded', color: 'success' })
  } catch (e: unknown) {
    toast.add({ title: 'Upload failed', description: (e as Error).message, color: 'error' })
  }
}

async function deleteImage(imageId: number) {
  try {
    await $fetch(`/api/images/${imageId}`, { method: 'DELETE' })
    images.value = images.value.filter(i => i.id !== imageId)
    toast.add({ title: 'Image deleted', color: 'success' })
  } catch (e: unknown) {
    toast.add({ title: 'Delete failed', description: (e as Error).message, color: 'error' })
  }
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  if (input.files?.length) {
    uploadImage(input.files)
    input.value = ''
  }
}

watch(() => props.goal?.id, () => {
  if (props.goal?.id) fetchImages()
}, { immediate: true })

// Account funding
interface FundingEntry {
  accountId: number
  accountLabel: string
  accountType: string
  amount: number
}

interface AccountProjection {
  accountId: number
  label: string
  type: string
  projectedBalance: number
  otherGoalsFunding: number
  available: number
}

const fundingEntries = ref<FundingEntry[]>([])
const savingFunding = ref(false)
const accountProjections = ref<AccountProjection[]>([])

const activeAccounts = computed(() => accounts.value.filter(a => a.active))
const showFunding = computed(() => activeAccounts.value.length > 0 && state.budget && state.budget > 0)
const totalFunding = computed(() => fundingEntries.value.reduce((sum, f) => sum + f.amount, 0))
const unfundedAmount = computed(() => (state.budget || 0) - totalFunding.value)

async function loadFunding() {
  if (!props.goal?.id) return
  if (!accounts.value.length) await fetchAccounts()
  const existing = await fetchGoalFunding(props.goal.id)

  // Build entries for all active accounts, merging existing funding
  const existingMap = new Map(existing.map(f => [f.accountId, f.amount]))
  fundingEntries.value = activeAccounts.value.map(a => ({
    accountId: a.id,
    accountLabel: a.label,
    accountType: a.type,
    amount: existingMap.get(a.id) ?? 0
  }))

  // Load account projections if goal has a deadline
  if (props.goal.deadline) {
    try {
      accountProjections.value = await $fetch<AccountProjection[]>(`/api/goals/${props.goal.id}/account-projections`)
    } catch {
      accountProjections.value = []
    }
  } else {
    accountProjections.value = []
  }
}

function getProjection(accountId: number) {
  return accountProjections.value.find(p => p.accountId === accountId)
}

async function handleSaveFunding() {
  savingFunding.value = true
  try {
    await saveGoalFunding(
      props.goal.id,
      fundingEntries.value.filter(f => f.amount > 0).map(f => ({
        accountId: f.accountId,
        amount: f.amount
      }))
    )
    toast.add({ title: 'Funding saved', color: 'success' })
    emit('saved')
  } catch (e: unknown) {
    toast.add({ title: 'Error', description: (e as Error).message, color: 'error' })
  } finally {
    savingFunding.value = false
  }
}

watch(() => props.goal?.id, () => {
  if (props.goal?.id) loadFunding()
}, { immediate: true })
</script>

<template>
  <div
    v-if="goal"
    class="space-y-6"
  >
    <!-- Status badge -->
    <div class="flex items-center gap-2">
      <UBadge
        :color="goal.done ? 'success' : 'primary'"
        variant="subtle"
      >
        {{ goal.done ? 'Completed' : 'Active' }}
      </UBadge>
    </div>

    <!-- Editable form -->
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
          :rows="3"
          class="w-full"
        />
      </UFormField>

      <div class="flex justify-end">
        <UButton
          type="submit"
          label="Save"
          icon="i-lucide-check"
          :loading="submitting"
        />
      </div>
    </UForm>

    <!-- Account Funding -->
    <div
      v-if="showFunding"
      class="space-y-3 border-t border-default pt-4"
    >
      <p class="text-sm text-muted font-medium">
        Account Funding
      </p>
      <p class="text-xs text-muted">
        Specify how much of this goal's budget comes from accounts.
        Unfunded: <strong :class="unfundedAmount < 0 ? 'text-error' : ''">{{ formatCurrency(unfundedAmount) }}</strong>
      </p>

      <div
        v-for="entry in fundingEntries"
        :key="entry.accountId"
        class="space-y-0.5"
      >
        <div class="flex items-center gap-3">
          <span class="text-sm flex-1 min-w-0 truncate">
            {{ entry.accountLabel }}
            <UBadge
              variant="subtle"
              :color="entry.accountType === 'savings' ? 'success' : 'warning'"
              size="xs"
              class="ml-1"
            >
              {{ entry.accountType === 'savings' ? 'Savings' : 'Credit' }}
            </UBadge>
          </span>
          <UInput
            v-model.number="entry.amount"
            type="number"
            step="0.01"
            placeholder="0.00"
            class="w-28"
            size="sm"
          >
            <template #leading>
              <span class="text-muted text-xs">€</span>
            </template>
          </UInput>
        </div>
        <p
          v-if="getProjection(entry.accountId)"
          class="text-xs text-muted"
        >
          Available at target: {{ formatCurrency(getProjection(entry.accountId)!.available) }}
        </p>
      </div>

      <div class="flex justify-end">
        <UButton
          label="Save Funding"
          icon="i-lucide-check"
          size="sm"
          variant="outline"
          :loading="savingFunding"
          :disabled="unfundedAmount < 0"
          @click="handleSaveFunding"
        />
      </div>
    </div>

    <!-- Images -->
    <div class="space-y-2 border-t border-default pt-4">
      <p class="text-sm text-muted font-medium">
        Images
      </p>
      <div
        v-if="images.length"
        class="grid grid-cols-2 gap-2"
      >
        <div
          v-for="img in images"
          :key="img.id"
          class="relative group rounded-lg overflow-hidden"
        >
          <img
            :src="`/api/images/${img.id}`"
            :alt="img.filename"
            class="w-full h-32 object-cover"
          >
          <button
            class="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 rounded-full p-1"
            @click="deleteImage(img.id)"
          >
            <UIcon
              name="i-lucide-x"
              class="text-white w-4 h-4"
            />
          </button>
        </div>
      </div>
      <label class="block">
        <input
          type="file"
          accept="image/*"
          multiple
          class="hidden"
          @change="onFileChange"
        >
        <UButton
          label="Upload Image"
          icon="i-lucide-image-plus"
          color="neutral"
          variant="outline"
          size="sm"
          as="span"
          class="cursor-pointer"
        />
      </label>
    </div>
  </div>
</template>
