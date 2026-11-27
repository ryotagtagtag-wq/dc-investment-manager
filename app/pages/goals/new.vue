<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold">
          貯金目標を追加
        </h1>
        <p class="text-muted">
          貯金目標を設定
        </p>
      </div>
      <UButton
        to="/goals"
        color="secondary"
        size="sm"
      >
        一覧に戻る
      </UButton>
    </div>

    <UCard>
      <UCardHeader>
        <h3 class="font-semibold">
          目標情報
        </h3>
      </UCardHeader>
      <UCardBody>
        <UForm @submit.prevent="handleSubmit">
          <UGrid>
            <UCol :xs="6">
              <UFormField
                label="目標名"
                name="name"
              >
                <UInput
                  v-model="form.name"
                  placeholder="例：サーバー購入資金"
                />
              </UFormField>
            </UCol>
            <UCol :xs="6">
              <UFormField
                label="目標金額（円）"
                name="target_amount"
              >
                <UInput
                  v-model.number="form.target_amount"
                  type="number"
                  min="0"
                  placeholder="0（任意）"
                />
              </UFormField>
            </UCol>
            <UCol :xs="12">
              <UFormField
                label="現在の達成金額（円）"
                name="current_amount"
              >
                <UInput
                  v-model.number="form.current_amount"
                  type="number"
                  min="0"
                  placeholder="0"
                />
              </UFormField>
            </UCol>
          </UGrid>

          <div class="mt-6 flex justify-end">
            <UButton
              type="button"
              to="/goals"
              color="secondary"
              size="sm"
            >
              キャンセル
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
const form = useState('newGoalForm', () => ({
  name: '',
  target_amount: null,
  current_amount: 0
}))

const error = useState('newGoalError', () => '')
const loading = useState('newGoalLoading', () => false)

const handleSubmit = async () => {
  error.value = ''
  loading.value = true

  try {
    const response = await fetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form.value),
      credentials: 'include'
    })

    const data = await response.json()

    if (response.ok) {
      window.location.href = '/goals'
    } else {
      error.value = data.error || '目標の保存に失敗しました'
    }
  } catch {
    error.value = '通信エラーが発生しました'
  } finally {
    loading.value = false
  }
}
</script>
