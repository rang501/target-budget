<script setup lang="ts">
import type { Goal, GoalTreeItem } from '~/composables/useGoals'

const props = defineProps<{
  showCompleted?: boolean
}>()

const { goalTree, updateGoal, deleteGoal, fetchGoals, reorderGoals, goals } = useGoals()
const toast = useToast()

const showForm = ref(false)
const showPanel = ref(false)
const selectedGoal = ref<Goal | null>(null)
const editParentId = ref<number | null>(null)
const confirmDelete = ref(false)
const goalToDelete = ref<GoalTreeItem | null>(null)

const filteredTree = computed(() => {
  if (props.showCompleted) return goalTree.value
  return filterDone(goalTree.value)
})

function filterDone(items: GoalTreeItem[]): GoalTreeItem[] {
  return items
    .filter(item => !item.goal.done)
    .map(item => ({
      ...item,
      children: item.children ? filterDone(item.children) : undefined
    }))
}

function flattenTree(items: GoalTreeItem[], level = 0): Array<{ item: GoalTreeItem, level: number }> {
  const result: Array<{ item: GoalTreeItem, level: number }> = []
  for (const item of items) {
    result.push({ item, level })
    if (item.children) {
      result.push(...flattenTree(item.children, level + 1))
    }
  }
  return result
}

const flatItems = computed(() => flattenTree(filteredTree.value))

async function toggleDone(goal: Goal) {
  await updateGoal(goal.id, { done: !goal.done })
}

function openCreate(parentId: number | null = null) {
  selectedGoal.value = null
  editParentId.value = parentId
  showForm.value = true
}

function openPanel(goal: Goal) {
  selectedGoal.value = goal
  showPanel.value = true
}

function requestDelete(item: GoalTreeItem) {
  goalToDelete.value = item
  confirmDelete.value = true
}

async function confirmDeleteGoal() {
  if (!goalToDelete.value) return
  try {
    await deleteGoal(goalToDelete.value.goal.id)
    toast.add({ title: 'Goal deleted', color: 'success' })
    // Close panel if the deleted goal was selected
    if (selectedGoal.value?.id === goalToDelete.value.goal.id) {
      showPanel.value = false
    }
  } catch (e: unknown) {
    toast.add({ title: 'Error', description: (e as Error).message, color: 'error' })
  }
  confirmDelete.value = false
  goalToDelete.value = null
}

async function handleFormSaved() {
  showForm.value = false
  await fetchGoals()
}

async function handlePanelSaved() {
  await fetchGoals()
}

function getDropdownItems(item: GoalTreeItem) {
  return [
    [{
      label: item.goal.done ? 'Mark active' : 'Mark done',
      icon: item.goal.done ? 'i-lucide-rotate-ccw' : 'i-lucide-check',
      onSelect: () => toggleDone(item.goal)
    }],
    [{
      label: 'Delete',
      icon: 'i-lucide-trash-2',
      color: 'error' as const,
      onSelect: () => requestDelete(item)
    }]
  ]
}

// Drag and drop
const dragIndex = ref<number | null>(null)
const dropIndex = ref<number | null>(null)

function onDragStart(index: number) {
  dragIndex.value = index
}

function onDragOver(e: DragEvent, index: number) {
  e.preventDefault()
  dropIndex.value = index
}

async function onDrop(index: number) {
  if (dragIndex.value === null || dragIndex.value === index) {
    dragIndex.value = null
    dropIndex.value = null
    return
  }

  const items = flatItems.value
  const draggedItem = items[dragIndex.value]
  const targetItem = items[index]

  if (!draggedItem || !targetItem) return

  // Move the dragged item to be a sibling of the target, at the target's position
  const newParentId = targetItem.item.goal.parentId
  const siblings = goals.value
    .filter(g => g.parentId === newParentId && g.id !== draggedItem.item.goal.id)
    .sort((a, b) => a.sortOrder - b.sortOrder)

  const targetSortIndex = siblings.findIndex(g => g.id === targetItem.item.goal.id)
  const insertAt = targetSortIndex === -1 ? siblings.length : targetSortIndex

  siblings.splice(insertAt, 0, draggedItem.item.goal)

  const reorderItems = siblings.map((g, i) => ({
    id: g.id,
    parentId: newParentId,
    sortOrder: i
  }))

  try {
    await reorderGoals(reorderItems)
    await fetchGoals()
  } catch (e: unknown) {
    toast.add({ title: 'Reorder failed', description: (e as Error).message, color: 'error' })
  }

  dragIndex.value = null
  dropIndex.value = null
}

function onDragEnd() {
  dragIndex.value = null
  dropIndex.value = null
}
</script>

<template>
  <div>
    <div
      v-if="flatItems.length === 0"
      class="text-center py-12 text-muted"
    >
      <UIcon
        name="i-lucide-target"
        class="w-12 h-12 mx-auto mb-4 opacity-50"
      />
      <p class="text-lg">
        No goals yet
      </p>
      <p class="text-sm">
        Create your first goal to get started
      </p>
      <UButton
        label="Create Goal"
        icon="i-lucide-plus"
        class="mt-4"
        @click="openCreate()"
      />
    </div>

    <div
      v-else
      class="rounded-lg overflow-hidden border border-default"
    >
      <div
        v-for="({ item, level }, index) in flatItems"
        :key="item.goal.id"
        :draggable="true"
        :class="[
          'flex items-center gap-2 pr-3 py-2 transition-colors group cursor-pointer',
          'hover:bg-elevated',
          index % 2 === 0 ? 'bg-default' : 'bg-elevated/50',
          dropIndex === index ? 'bg-primary/10 border-t-2 border-primary' : '',
          dragIndex === index ? 'opacity-50' : ''
        ]"
        :style="{ paddingLeft: `${level * 24 + 12}px` }"
        @click="openPanel(item.goal)"
        @dragstart="onDragStart(index)"
        @dragover="onDragOver($event, index)"
        @drop="onDrop(index)"
        @dragend="onDragEnd"
      >
        <!-- Drag handle -->
        <UIcon
          name="i-lucide-grip-vertical"
          class="w-4 h-4 text-muted opacity-0 group-hover:opacity-100 cursor-grab shrink-0"
          @click.stop
        />

        <!-- Done checkbox -->
        <UCheckbox
          :model-value="item.goal.done"
          @click.stop
          @update:model-value="toggleDone(item.goal)"
        />

        <!-- Expand indicator for parents -->
        <UIcon
          v-if="item.children?.length"
          name="i-lucide-chevron-down"
          class="w-4 h-4 text-muted shrink-0"
        />
        <span
          v-else
          class="w-4 shrink-0"
        />

        <!-- Title -->
        <span
          class="flex-1 min-w-0 truncate"
          :class="{ 'line-through text-muted': item.goal.done }"
        >
          {{ item.goal.title }}
        </span>

        <!-- Target date badge -->
        <UBadge
          v-if="item.goal.deadline"
          variant="subtle"
          color="neutral"
          size="sm"
          class="shrink-0"
        >
          {{ formatDeadline(item.goal.deadline, item.goal.deadlineType) }}
        </UBadge>

        <!-- Budget -->
        <span
          v-if="item.totalBudget > 0"
          class="text-sm font-medium text-primary shrink-0"
        >
          {{ formatCurrency(item.totalBudget) }}
          <span
            v-if="item.goal.budget && item.children?.length"
            class="text-muted text-xs"
          >
            ({{ formatCurrency(item.goal.budget) }})
          </span>
        </span>

        <!-- Add sub-goal button -->
        <UButton
          icon="i-lucide-plus"
          color="neutral"
          variant="ghost"
          size="xs"
          class="opacity-0 group-hover:opacity-100 shrink-0"
          @click.stop="openCreate(item.goal.id)"
        />

        <!-- Actions dropdown (delete, toggle done) -->
        <UDropdownMenu :items="getDropdownItems(item)">
          <UButton
            icon="i-lucide-ellipsis-vertical"
            color="neutral"
            variant="ghost"
            size="xs"
            class="opacity-0 group-hover:opacity-100"
            @click.stop
          />
        </UDropdownMenu>
      </div>
    </div>

    <!-- Create Modal (only for new goals) -->
    <UModal v-model:open="showForm">
      <template #header>
        <h3 class="text-lg font-semibold">
          New Goal
        </h3>
      </template>
      <template #body>
        <GoalForm
          :parent-id="editParentId"
          @saved="handleFormSaved"
          @cancel="showForm = false"
        />
      </template>
    </UModal>

    <!-- Edit Panel (slideover with inline editing) -->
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

    <!-- Delete Confirmation -->
    <UModal v-model:open="confirmDelete">
      <template #header>
        <h3 class="text-lg font-semibold">
          Delete Goal
        </h3>
      </template>
      <template #body>
        <p>
          Are you sure you want to delete <strong>{{ goalToDelete?.goal.title }}</strong>?
        </p>
        <p
          v-if="goalToDelete?.children?.length"
          class="text-sm text-warning mt-2"
        >
          This will also delete {{ goalToDelete.children.length }} sub-goal(s).
        </p>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2">
          <UButton
            label="Cancel"
            color="neutral"
            variant="ghost"
            @click="confirmDelete = false"
          />
          <UButton
            label="Delete"
            color="error"
            @click="confirmDeleteGoal"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
