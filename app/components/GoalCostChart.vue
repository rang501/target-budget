<script setup lang="ts">
const props = defineProps<{
  data: Array<{ year: number, month: number, label: string, goals: number, accounts: number, spending: number }>
}>()

const width = 600
const height = 260
const paddingLeft = 45
const paddingRight = 10
const paddingTop = 20
const paddingBottom = 40
const chartWidth = width - paddingLeft - paddingRight
const chartHeight = height - paddingTop - paddingBottom

const maxTotal = computed(() => {
  const max = Math.max(...props.data.map(d => d.spending + d.goals + d.accounts))
  return max > 0 ? max : 100
})

const gap = 6
const barWidth = computed(() => {
  return (chartWidth - gap * (props.data.length - 1)) / props.data.length
})

const bars = computed(() => {
  const bw = barWidth.value
  return props.data.map((d, i) => {
    const total = d.spending + d.goals + d.accounts
    const x = paddingLeft + i * (bw + gap)
    const toH = (v: number) => maxTotal.value > 0 ? (v / maxTotal.value) * chartHeight : 0

    const spendingH = toH(d.spending)
    const goalsH = toH(d.goals)
    const accountsH = toH(d.accounts)

    // Stack bottom-to-top: spending, goals, accounts
    const spendingY = paddingTop + chartHeight - spendingH
    const goalsY = spendingY - goalsH
    const accountsY = goalsY - accountsH
    const totalY = paddingTop + chartHeight - toH(total)

    return {
      x,
      width: bw,
      total,
      totalY,
      spendingY, spendingH,
      goalsY, goalsH,
      accountsY, accountsH,
      ...d
    }
  })
})

const yTicks = computed(() => {
  const max = maxTotal.value
  const step = max > 0 ? Math.ceil(max / 4 / 100) * 100 : 100
  const ticks = []
  for (let v = 0; v <= max; v += step) {
    ticks.push({
      value: v,
      y: paddingTop + chartHeight - (v / max) * chartHeight,
      label: v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : String(v)
    })
  }
  return ticks
})

function formatAmount(v: number): string {
  return v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : String(v)
}

const now = new Date()
const currentMonthIndex = computed(() => {
  return props.data.findIndex(d => d.year === now.getFullYear() && d.month === now.getMonth() + 1)
})

function showYear(i: number): boolean {
  if (i === 0) return true
  return props.data[i].year !== props.data[i - 1].year
}

// Tooltip state
const hoveredIndex = ref<number | null>(null)
const tooltipX = ref(0)
const tooltipY = ref(0)
const chartEl = ref<HTMLElement>()

function onBarEnter(event: MouseEvent, index: number) {
  hoveredIndex.value = index
  updateTooltipPosition(event)
}

function onBarMove(event: MouseEvent) {
  updateTooltipPosition(event)
}

function onBarLeave() {
  hoveredIndex.value = null
}

function updateTooltipPosition(event: MouseEvent) {
  if (!chartEl.value) return
  const rect = chartEl.value.getBoundingClientRect()
  tooltipX.value = event.clientX - rect.left
  tooltipY.value = event.clientY - rect.top
}

const hoveredBar = computed(() => {
  if (hoveredIndex.value === null) return null
  return bars.value[hoveredIndex.value]
})

function fullMonthLabel(bar: { label: string, year: number }): string {
  return `${bar.label} ${bar.year}`
}
</script>

<template>
  <div
    ref="chartEl"
    class="relative"
  >
    <svg
      :viewBox="`0 0 ${width} ${height}`"
      class="w-full h-auto"
    >
      <!-- Y-axis grid lines -->
      <line
        v-for="tick in yTicks"
        :key="tick.value"
        :x1="paddingLeft"
        :y1="tick.y"
        :x2="width - paddingRight"
        :y2="tick.y"
        class="stroke-[var(--ui-border)]"
        stroke-width="1"
        stroke-dasharray="4 4"
      />
      <!-- Y-axis labels -->
      <text
        v-for="tick in yTicks"
        :key="`label-${tick.value}`"
        :x="paddingLeft - 8"
        :y="tick.y + 4"
        text-anchor="end"
        class="fill-[var(--ui-text-muted)] text-[10px]"
      >
        {{ tick.label }}
      </text>

      <!-- Stacked bars -->
      <template
        v-for="(bar, i) in bars"
        :key="i"
      >
        <!-- Spending segment (bottom) -->
        <rect
          v-if="bar.spendingH > 0"
          :x="bar.x"
          :y="bar.spendingY"
          :width="bar.width"
          :height="bar.spendingH"
          :rx="bar.goalsH > 0 || bar.accountsH > 0 ? 0 : 2"
          :class="i === currentMonthIndex || i === hoveredIndex ? 'fill-error' : 'fill-error/40'"
        />
        <!-- Goals segment (middle) -->
        <rect
          v-if="bar.goalsH > 0"
          :x="bar.x"
          :y="bar.goalsY"
          :width="bar.width"
          :height="bar.goalsH"
          :rx="bar.accountsH > 0 ? 0 : 2"
          :class="i === currentMonthIndex || i === hoveredIndex ? 'fill-primary' : 'fill-primary/40'"
        />
        <!-- Accounts segment (top) -->
        <rect
          v-if="bar.accountsH > 0"
          :x="bar.x"
          :y="bar.accountsY"
          :width="bar.width"
          :height="bar.accountsH"
          rx="2"
          :class="i === currentMonthIndex || i === hoveredIndex ? 'fill-info' : 'fill-info/40'"
        />

        <!-- Invisible hover target covering full bar area -->
        <rect
          :x="bar.x"
          :y="paddingTop"
          :width="bar.width"
          :height="chartHeight"
          fill="transparent"
          class="cursor-pointer"
          @mouseenter="onBarEnter($event, i)"
          @mousemove="onBarMove"
          @mouseleave="onBarLeave"
        />

        <!-- Total value label -->
        <text
          v-if="bar.total > 0"
          :x="bar.x + bar.width / 2"
          :y="bar.totalY - 4"
          text-anchor="middle"
          class="fill-[var(--ui-text-muted)] text-[9px] pointer-events-none"
        >
          {{ formatAmount(bar.total) }}
        </text>

        <!-- Month label -->
        <text
          :x="bar.x + bar.width / 2"
          :y="paddingTop + chartHeight + 14"
          text-anchor="middle"
          class="pointer-events-none"
          :class="[
            'text-[10px]',
            i === currentMonthIndex ? 'fill-[var(--ui-text-highlighted)] font-semibold' : 'fill-[var(--ui-text-muted)]'
          ]"
        >
          {{ bar.label }}
        </text>
        <!-- Year label -->
        <text
          v-if="showYear(i)"
          :x="bar.x + bar.width / 2"
          :y="paddingTop + chartHeight + 26"
          text-anchor="middle"
          class="fill-[var(--ui-text-muted)] text-[9px] pointer-events-none"
        >
          {{ bar.year }}
        </text>
      </template>
    </svg>

    <!-- Tooltip -->
    <div
      v-if="hoveredBar"
      class="absolute pointer-events-none z-10 bg-[var(--ui-bg-elevated)] border border-[var(--ui-border)] rounded-md shadow-lg px-3 py-2 text-xs whitespace-nowrap"
      :style="{
        left: `${tooltipX}px`,
        top: `${tooltipY - 8}px`,
        transform: 'translate(-50%, -100%)'
      }"
    >
      <p class="font-semibold mb-1">
        {{ fullMonthLabel(hoveredBar) }}
      </p>
      <div class="space-y-0.5">
        <div
          v-if="hoveredBar.spending"
          class="flex items-center gap-2 justify-between"
        >
          <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-sm bg-error inline-block" />Spending</span>
          <span class="font-medium">{{ formatCurrency(hoveredBar.spending) }}</span>
        </div>
        <div
          v-if="hoveredBar.goals"
          class="flex items-center gap-2 justify-between"
        >
          <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-sm bg-primary inline-block" />Goals</span>
          <span class="font-medium">{{ formatCurrency(hoveredBar.goals) }}</span>
        </div>
        <div
          v-if="hoveredBar.accounts"
          class="flex items-center gap-2 justify-between"
        >
          <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-sm bg-info inline-block" />Accounts</span>
          <span class="font-medium">{{ formatCurrency(hoveredBar.accounts) }}</span>
        </div>
        <div class="pt-1 mt-1 border-t border-[var(--ui-border)] flex justify-between gap-4">
          <span class="font-medium">Total</span>
          <span class="font-bold">{{ formatCurrency(hoveredBar.total) }}</span>
        </div>
      </div>
    </div>

    <!-- Legend -->
    <div class="flex items-center justify-center gap-4 mt-2 text-xs text-muted">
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
    </div>
  </div>
</template>
