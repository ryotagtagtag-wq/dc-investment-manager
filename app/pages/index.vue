<template>
  <div>
    <div class="mb-6">
      <h1 class="text-2xl font-bold">
        ダッシュボード
      </h1>
      <p class="text-muted">
        資金状況の概要
      </p>
    </div>

    <UGrid>
      <UCol
        :xs="6"
        :sm="3"
      >
        <UCard>
          <UCardHeader>
            <div class="flex items-center justify-between">
              <div>
                <div class="text-sm text-muted">
                  現在の資金残高
                </div>
                <div class="text-2xl font-bold">
                  {{ formatCurrency(balance) }}円
                </div>
              </div>
              <UAvatar
                icon="lucide:wallet"
                size="xl"
              />
            </div>
          </UCardHeader>
        </UCard>
      </UCol>

      <UCol
        :xs="6"
        :sm="3"
      >
        <UCard>
          <UCardHeader>
            <div class="flex items-center justify-between">
              <div>
                <div class="text-sm text-muted">
                  累計収入
                </div>
                <div class="text-2xl font-bold text-success-600 dark:text-success-400">
                  {{ formatCurrency(totalIncome) }}円
                </div>
              </div>
              <UAvatar
                icon="lucide:arrow-circle-up"
                size="xl"
              />
            </div>
          </UCardHeader>
        </UCard>
      </UCol>

      <UCol
        :xs="6"
        :sm="3"
      >
        <UCard>
          <UCardHeader>
            <div class="flex items-center justify-between">
              <div>
                <div class="text-sm text-muted">
                  累計支出
                </div>
                <div class="text-2xl font-bold text-error-600 dark:text-error-400">
                  {{ formatCurrency(totalExpense) }}円
                </div>
              </div>
              <UAvatar
                icon="lucide:arrow-circle-down"
                size="xl"
              />
            </div>
          </UCardHeader>
        </UCard>
      </UCol>

      <UCol
        :xs="6"
        :sm="3"
      >
        <UCard>
          <UCardHeader>
            <div class="flex items-center justify-between">
              <div>
                <div class="text-sm text-muted">
                  今月の収支
                </div>
                <div class="text-2xl font-bold">
                  {{ formatCurrency(monthlyBalance) }}円
                </div>
              </div>
              <UAvatar
                icon="lucide:calendar"
                size="xl"
              />
            </div>
          </UCardHeader>
        </UCard>
      </UCol>
    </UGrid>

    <UGrid class="mt-6">
      <UCol
        :xs="6"
        :lg="4"
      >
        <UCard>
          <UCardHeader>
            <div class="flex items-center justify-between">
              <h3 class="font-semibold">
                貯金目標
              </h3>
              <ULink
                to="/goals"
                class="text-sm"
              >一覧を見る</ULink>
            </div>
          </UCardHeader>
          <UCardBody>
            <div
              v-if="goals.length === 0"
              class="text-center py-8 text-muted"
            >
              <p>貯金目標が設定されていません</p>
              <UButton
                size="sm"
                to="/goals"
                variant="ghost"
              >
                目標を設定
              </UButton>
            </div>
            <div
              v-else
              class="space-y-3"
            >
              <div
                v-for="goal of goals"
                :key="goal.id"
                class="space-y-1"
              >
                <div class="flex justify-between text-sm">
                  <span>{{ goal.name }}</span>
                  <span>{{ goal.progress }}%</span>
                </div>
                <UProgress
                  :value="goal.progress"
                  color="primary"
                />
              </div>
            </div>
          </UCardBody>
        </UCard>
      </UCol>

      <UCol
        :xs="6"
        :lg="4"
      >
        <UCard>
          <UCardHeader>
            <div class="flex items-center justify-between">
              <h3 class="font-semibold">
                現金箱
              </h3>
              <ULink
                to="/cashbox"
                class="text-sm"
              >照合する</ULink>
            </div>
          </UCardHeader>
          <UCardBody class="space-y-2">
            <div class="flex justify-between text-sm">
              <span>帳簿残高</span>
              <span class="font-semibold">{{ cashbox.book_balance }}円</span>
            </div>
            <div
              v-if="cashbox.latest_reconciliation"
              class="flex justify-between text-sm"
            >
              <span>実際残高</span>
              <span class="font-semibold">{{ cashbox.latest_reconciliation.actual_balance }}円</span>
            </div>
            <div
              v-if="cashbox.latest_reconciliation"
              class="flex justify-between text-sm"
            >
              <span>差額</span>
              <span
                :class="[
                  'font-semibold',
                  cashbox.latest_reconciliation.difference < 0 ? 'text-error-600 dark:text-error-400' : 'text-success-600 dark:text-success-400'
                ]"
              >
                {{ cashbox.latest_reconciliation.difference }}円
              </span>
            </div>
            <div
              v-else
              class="text-xs text-muted"
            >
              まだ照合が行われていません
            </div>
          </UCardBody>
        </UCard>
      </UCol>

      <UCol
        :xs="12"
        :lg="4"
      >
        <UCard>
          <UCardHeader>
            <h3 class="font-semibold">
              最近の取引
            </h3>
          </UCardHeader>
          <UCardBody>
            <div
              v-if="recentTransactions.length === 0"
              class="text-center py-4 text-muted"
            >
              取引がありません
            </div>
            <UTable
              v-else
              :data="recentTransactions"
              :columns="transactionColumns"
              density="compact"
              :paginated="false"
            />
          </UCardBody>
        </UCard>
      </UCol>
    </UGrid>
  </div>
</template>

<script setup lang="ts">
const { data: dashboard } = await useFetch('/api/dashboard')

const formatCurrency = (value: number) => {
  return value.toLocaleString('ja-JP')
}

const balance = computed(() => dashboard.value?.balance || 0)
const totalIncome = computed(() => dashboard.value?.totalIncome || 0)
const totalExpense = computed(() => dashboard.value?.totalExpense || 0)
const monthlyBalance = computed(() => (dashboard.value?.monthlyIncome || 0) - (dashboard.value?.monthlyExpense || 0))
const goals = computed(() => dashboard.value?.goals || [])
const cashbox = computed(() => {
  const latest = dashboard.value?.latestReconciliation
  return {
    book_balance: latest?.book_balance ?? 0,
    latest_reconciliation: latest || null
  }
})
const recentTransactions = computed(() => dashboard.value?.recentTransactions || [])

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const transactionColumns: any[] = [
  { key: 'date', label: '日付' },
  { key: 'type', label: '種別' },
  { key: 'category', label: 'カテゴリ' },
  { key: 'amount', label: '金額' },
  { key: 'note', label: 'メモ' }
]
</script>
