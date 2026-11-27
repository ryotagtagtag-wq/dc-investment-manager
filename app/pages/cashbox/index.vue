<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold">
          現金箱管理
        </h1>
        <p class="text-muted">
          帳簿残高と実際の現金残高を照合
        </p>
      </div>
    </div>

    <UCard>
      <UCardHeader>
        <h3 class="font-semibold">
          現在の残高状況
        </h3>
      </UCardHeader>
      <UCardBody class="space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="bg-elevated dark:bg-muted p-4 rounded-lg">
            <div class="text-sm text-muted">
              帳簿残高（取引から計算）
            </div>
            <div class="text-2xl font-bold">
              {{ cashbox.book_balance }}円
            </div>
          </div>
          <div class="bg-elevated dark:bg-muted p-4 rounded-lg">
            <div class="text-sm text-muted">
              最後の照合時の実際残高
            </div>
            <div class="text-2xl font-bold">
              {{ cashbox.latest_actual_balance }}円
            </div>
          </div>
          <div class="bg-elevated dark:bg-muted p-4 rounded-lg">
            <div class="text-sm text-muted">
              差額
            </div>
            <div
              class="text-2xl font-bold"
              :class="[
                cashbox.difference < 0 ? 'text-error-600 dark:text-error-400' : 'text-success-600 dark:text-success-400'
              ]"
            >
              {{ cashbox.difference }}円
            </div>
          </div>
        </div>

        <UForm @submit.prevent="handleReconcile">
          <UFormField
            label="実際の現金残高（円）"
            name="actual_balance"
          >
            <UInput
              v-model="reconcileForm.actual_balance"
              type="number"
              placeholder="実際の現金残高を入力"
            />
          </UFormField>
          <UFormField
            label="メモ"
            name="note"
          >
            <UInput
              v-model="reconcileForm.note"
              placeholder="メモ（任意）"
            />
          </UFormField>
          <UButton
            type="submit"
            color="primary"
            class="w-full"
          >
            照合を記録
          </UButton>
        </UForm>

        <p
          v-if="error"
          class="text-sm text-error-500 dark:text-error-400"
        >
          {{ error }}
        </p>
        <p
          v-if="success"
          class="text-sm text-success-600 dark:text-success-400"
        >
          {{ success }}
        </p>
      </UCardBody>
    </UCard>

    <UCard class="mt-6">
      <UCardHeader>
        <h3 class="font-semibold">
          照合履歴
        </h3>
      </UCardHeader>
      <UCardBody>
        <UTable
          v-if="reconciliations.length > 0"
          :data="reconciliations"
          :columns="reconciliationColumns"
          density="compact"
          :paginated="false"
        />
        <div
          v-else
          class="text-center py-4 text-muted"
        >
          照合履歴がありません
        </div>
      </UCardBody>
    </UCard>
  </div>
</template>

<script setup>
const { data: cashboxData } = await useFetch('/api/cashbox')

const reconcileForm = useState('reconcileForm', () => ({ actual_balance: 0, note: '' }))
const error = useState('reconcileError', () => '')
const success = useState('reconcileSuccess', () => '')

const cashbox = computed(() => ({
  book_balance: cashboxData.value?.book_balance || 0,
  latest_actual_balance: cashboxData.value?.latest_reconciliation?.actual_balance || 0,
  difference: cashboxData.value?.latest_reconciliation?.difference || 0
}))

const reconciliations = computed(() => cashboxData.value?.reconciliations || [])

const reconciliationColumns = [
  { key: 'reconciled_at', label: '照合日時' },
  { key: 'book_balance', label: '帳簿残高' },
  { key: 'actual_balance', label: '実際残高' },
  { key: 'difference', label: '差額' },
  { key: 'note', label: 'メモ' }
]

const handleReconcile = async () => {
  error.value = ''
  success.value = ''

  try {
    const response = await fetch('/api/cashbox/reconcile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reconcileForm.value),
      credentials: 'include'
    })

    const data = await response.json()

    if (response.ok) {
      success.value = '照合を記録しました'
      reconcileForm.value.actual_balance = 0
      reconcileForm.value.note = ''
      // Refresh data
      await useFetch('/api/cashbox')
    } else {
      error.value = data.error || '照合記録に失敗しました'
    }
  } catch {
    error.value = '通信エラーが発生しました'
  }
}
</script>
