<script setup lang="ts">
const props = defineProps<{
  spending: number
  goals: number
  accounts: number
  remaining: number
}>()

const size = 200
const cx = size / 2
const cy = size / 2
const radius = 80
const innerRadius = 50

interface Segment {
  label: string
  value: number
  fillClass: string
  dotClass: string
}

const segments = computed<Segment[]>(() => {
  const all: Segment[] = []
  if (props.spending > 0) all.push({ label: 'Spending', value: props.spending, fillClass: 'fill-error', dotClass: 'bg-error' })
  if (props.goals > 0) all.push({ label: 'Goals', value: props.goals, fillClass: 'fill-primary', dotClass: 'bg-primary' })
  if (props.accounts > 0) all.push({ label: 'Accounts', value: props.accounts, fillClass: 'fill-info', dotClass: 'bg-info' })
  if (props.remaining > 0) all.push({ label: 'Remaining', value: props.remaining, fillClass: 'fill-success', dotClass: 'bg-success' })
  return all
})

const total = computed(() => segments.value.reduce((sum, s) => sum + s.value, 0))

function polarToCartesian(cx: number, cy: number, r: number, angle: number) {
  const rad = (angle - 90) * Math.PI / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function arcPath(startAngle: number, endAngle: number, outerR: number, innerR: number): string {
  const outerStart = polarToCartesian(cx, cy, outerR, startAngle)
  const outerEnd = polarToCartesian(cx, cy, outerR, endAngle)
  const innerStart = polarToCartesian(cx, cy, innerR, endAngle)
  const innerEnd = polarToCartesian(cx, cy, innerR, startAngle)
  const largeArc = endAngle - startAngle > 180 ? 1 : 0

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerStart.x} ${innerStart.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerEnd.x} ${innerEnd.y}`,
    'Z'
  ].join(' ')
}

const arcs = computed(() => {
  if (total.value === 0) return []
  const result: Array<{ path: string, segment: Segment, startAngle: number, endAngle: number }> = []
  let currentAngle = 0
  for (const seg of segments.value) {
    const sweep = (seg.value / total.value) * 360
    const endAngle = currentAngle + sweep
    // Avoid rendering a full 360 arc (SVG can't draw it as a single arc)
    const path = sweep >= 359.99
      ? arcPath(0, 179.99, radius, innerRadius) + ' ' + arcPath(180, 359.99, radius, innerRadius)
      : arcPath(currentAngle, endAngle, radius, innerRadius)
    result.push({ path, segment: seg, startAngle: currentAngle, endAngle })
    currentAngle = endAngle
  }
  return result
})

// Tooltip state
const hoveredIndex = ref<number | null>(null)
const tooltipX = ref(0)
const tooltipY = ref(0)
const chartEl = ref<HTMLElement>()

function onSegmentEnter(event: MouseEvent, index: number) {
  hoveredIndex.value = index
  updateTooltipPosition(event)
}

function onSegmentMove(event: MouseEvent) {
  updateTooltipPosition(event)
}

function onSegmentLeave() {
  hoveredIndex.value = null
}

function updateTooltipPosition(event: MouseEvent) {
  if (!chartEl.value) return
  const rect = chartEl.value.getBoundingClientRect()
  tooltipX.value = event.clientX - rect.left
  tooltipY.value = event.clientY - rect.top
}

const hoveredSegment = computed(() => {
  if (hoveredIndex.value === null) return null
  return arcs.value[hoveredIndex.value]?.segment ?? null
})
</script>

<template>
  <div
    ref="chartEl"
    class="relative flex flex-col items-center"
  >
    <svg
      :viewBox="`0 0 ${size} ${size}`"
      :width="size"
      :height="size"
    >
      <!-- Empty state circle -->
      <circle
        v-if="total === 0"
        :cx="cx"
        :cy="cy"
        :r="(radius + innerRadius) / 2"
        fill="none"
        class="stroke-[var(--ui-border)]"
        :stroke-width="radius - innerRadius"
      />

      <!-- Donut segments -->
      <path
        v-for="(arc, i) in arcs"
        :key="i"
        :d="arc.path"
        :class="[arc.segment.fillClass, 'cursor-pointer transition-opacity']"
        :opacity="hoveredIndex === null || hoveredIndex === i ? 1 : 0.4"
        @mouseenter="onSegmentEnter($event, i)"
        @mousemove="onSegmentMove"
        @mouseleave="onSegmentLeave"
      />

      <!-- Center total -->
      <text
        :x="cx"
        :y="cy - 6"
        text-anchor="middle"
        class="fill-[var(--ui-text-muted)] text-[10px]"
      >
        Total
      </text>
      <text
        :x="cx"
        :y="cy + 10"
        text-anchor="middle"
        class="fill-[var(--ui-text-highlighted)] text-[14px] font-bold"
      >
        {{ formatCurrency(total) }}
      </text>
    </svg>

    <!-- Tooltip -->
    <div
      v-if="hoveredSegment"
      class="absolute pointer-events-none z-10 bg-[var(--ui-bg-elevated)] border border-[var(--ui-border)] rounded-md shadow-lg px-3 py-2 text-xs whitespace-nowrap"
      :style="{
        left: `${tooltipX}px`,
        top: `${tooltipY - 8}px`,
        transform: 'translate(-50%, -100%)'
      }"
    >
      <div class="flex items-center gap-2">
        <span
          class="w-2 h-2 rounded-sm inline-block"
          :class="hoveredSegment.dotClass"
        />
        <span class="font-medium">{{ hoveredSegment.label }}</span>
      </div>
      <div class="flex items-center justify-between gap-4 mt-1">
        <span class="font-bold">{{ formatCurrency(hoveredSegment.value) }}</span>
        <span class="text-muted">{{ total > 0 ? Math.round(hoveredSegment.value / total * 100) : 0 }}%</span>
      </div>
    </div>

    <!-- Legend -->
    <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 mt-3 text-xs text-muted">
      <div class="flex items-center gap-1.5">
        <span class="w-3 h-3 rounded-sm bg-error inline-block" />
        <span>Spending</span>
      </div>
      <div class="flex items-center gap-1.5">
        <span class="w-3 h-3 rounded-sm bg-primary inline-block" />
        <span>Goals</span>
      </div>
      <div class="flex items-center gap-1.5">
        <span class="w-3 h-3 rounded-sm bg-info inline-block" />
        <span>Accounts</span>
      </div>
      <div class="flex items-center gap-1.5">
        <span class="w-3 h-3 rounded-sm bg-success inline-block" />
        <span>Remaining</span>
      </div>
    </div>
  </div>
</template>
