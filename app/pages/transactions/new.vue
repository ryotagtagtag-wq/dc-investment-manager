<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold">
          取引を追加
        </h1>
        <p class="text-muted">
          収入または支出を記録
        </p>
      </div>
      <UButton
        to="/transactions"
        color="secondary"
        size="sm"
      >
        一覧に戻る
      </UButton>
    </div>

    <UCard>
      <UCardHeader>
        <h3 class="font-semibold">
          取引情報
        </h3>
      </UCardHeader>
      <UCardBody>
        <UForm @submit.prevent="handleSubmit">
          <UGrid>
            <UCol :xs="6">
              <UFormField
                label="種別"
                name="type"
              >
                <USegmentedControl
                  v-model="form.type"
                  :options="['income', 'expense']"
                />
              </UFormField>
            </UCol>
            <UCol :xs="6">
              <UFormField
                label="金額（円）"
                name="amount"
              >
                <UInput
                  v-model.number="form.amount"
                  type="number"
                  min="0"
                  placeholder="0"
                />
              </UFormField>
            </UCol>
            <UCol :xs="6">
              <UFormField
                label="日付"
                name="date"
              >
                <UInput
                  v-model="form.date"
                  type="date"
                />
              </UFormField>
            </UCol>
            <UCol :xs="6">
              <UFormField
                label="カテゴリ"
                name="category"
              >
                <USelect
                  v-model="form.category"
                  :options="categories"
                  placeholder="カテゴリを選択"
                />
              </UFormField>
            </UCol>
            <UCol :xs="12">
              <UFormField
                label="メモ"
                name="note"
              >
                <UInput
                  v-model="form.note"
                  placeholder="メモ（任意）"
                />
              </UFormField>
            </UCol>
          </UGrid>

          <div class="mt-6 flex justify-end">
            <UButton
              type="button"
              to="/transactions"
              color="secondary"
              size="sm"
              @click="form = initialForm"
            >
              リセット
            </UButton>
            <UButton
              type="submit"
              color="primary"
              size="sm"
              :loading="loading"
            >
              保存
            </UButton>
          </div>
        </UForm>

        <p
          v-if="error"
          class="mt-4 text-sm text-error-500 dark:text-error-400"
        >
          {{ error }}
        </p>
      </UCardBody>
    </UCard>
  </div>
</template>

<script setup>
const categories = useState('transactionCategories', () => [
  '毎月のお小遣い',
  'お手伝い報酬',
  '不用品の売却',
  '創作・IT活動',
  'お祝い・臨時収入',
  'その他',
  'サーバー本体',
  'CPU',
  'RAM',
  'ストレージ',
  'ネットワーク機器',
  'ラック・設備',
  '電源・UPS',
  '冷却設備',
  'ケーブル・周辺機器'
])

const form = useState('newTransactionForm', () => ({
  type: 'income',
  amount: 0,
  date: new Date().toISOString().split('T')[0],
  category: '',
  note: ''
}))

const initialForm = {
  type: 'income',
  amount: 0,
  date: new Date().toISOString().split('T')[0],
  category: '',
  note: ''
}

const error = useState('newTransactionError', () => '')
const loading = useState('newTransactionLoading', () => false)

const handleSubmit = async () => {
  error.value = ''
  loading.value = true

  try {
    const response = await fetch('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form.value),
      credentials: 'include'
    })

    const data = await response.json()

    if (response.ok) {
      window.location.href = '/transactions'
    } else {
      error.value = data.error || '取引の保存に失敗しました'
    }
  } catch {
    error.value = '通信エラーが発生しました'
  } finally {
    loading.value = false
  }
}
</script>
