<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold">
          貯金目標
        </h1>
        <p class="text-muted">
          貯金目標の設定と進捗管理
        </p>
      </div>
      <UButton
        to="/goals/new"
        color="primary"
        size="sm"
      >
        <UIcon
          name="lucide:plus"
          size="16"
          class="mr-1"
        />
        目標を追加
      </UButton>
    </div>

    <UCard v-if="goals.length === 0">
      <UCardBody class="text-center py-8">
        <p class="text-muted">
          貯金目標が設定されていません
        </p>
        <UButton
          to="/goals/new"
          color="primary"
          size="sm"
        >
          目標を設定
        </UButton>
      </UCardBody>
    </UCard>

    <UGrid v-else>
      <UCol
        v-for="goal in goals"
        :key="goal.id"
        :xs="6"
        :sm="4"
      >
        <UCard>
          <UCardHeader>
            <div class="flex items-center justify-between">
              <div>
                <div class="text-sm text-muted">
                  {{ goal.name }}
                </div>
                <div class="text-xl font-bold">
                  {{ formatCurrency(goal.current_amount) }}円
                </div>
              </div>
              <UAvatar
                icon="lucide:target"
                size="xl"
              />
            </div>
          </UCardHeader>
          <UCardBody>
            <div class="mb-2">
              <div class="flex justify-between text-sm">
                <span>目標金額</span>
                <span>{{ formatCurrency(goal.target_amount ?? 0) }}円</span>
              </div>
              <UProgress
                :value="goal.progress ?? 0"
                :color="(goal.progress ?? 0) >= 100 ? 'green' : 'primary'"
              />
            </div>
            <div class="text-xs text-muted">
              達成率: {{ goal.progress ?? 0 }}%
            </div>
          </UCardBody>
        </UCard>
      </UCol>
    </UGrid>
  </div>
</template>

<script setup lang="ts">
const { data: result } = await useFetch('/api/goals')

type Goal = {
  id: number
  name: string
  target_amount?: number | null
  current_amount: number
  progress?: number
}

const formatCurrency = (value: number) => {
  return value.toLocaleString('ja-JP')
}

const goals = computed(() => (result.value as { goals: Goal[] } | null)?.goals || [])

const progress = (goal: Goal) => {
  const target = goal.target_amount
  if (!target || target === 0) return 0
  return Math.round((goal.current_amount / target) * 100)
}

// Attach progress to each goal
goals.value.forEach((g) => {
  g.progress = progress(g)
})
</script>
