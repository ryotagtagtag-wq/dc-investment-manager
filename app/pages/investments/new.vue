<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold">
          機材を追加
        </h1>
        <p class="text-muted">
          購入した機材を台帳に登録
        </p>
      </div>
      <UButton
        to="/investments"
        color="secondary"
        size="sm"
      >
        一覧に戻る
      </UButton>
    </div>

    <UCard>
      <UCardHeader>
        <h3 class="font-semibold">
          機材情報
        </h3>
      </UCardHeader>
      <UCardBody>
        <UForm @submit.prevent="handleSubmit">
          <UGrid>
            <UCol :xs="6">
              <UFormField
                label="機材名"
                name="name"
              >
                <UInput
                  v-model="form.name"
                  placeholder="例：Dell PowerEdge R740"
                />
              </UFormField>
            </UCol>
            <UCol :xs="6">
              <UFormField
                label="メーカー"
                name="manufacturer"
              >
                <UInput
                  v-model="form.manufacturer"
                  placeholder="例：Dell"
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
                  :options="investmentCategories"
                />
              </UFormField>
            </UCol>
            <UCol :xs="6">
              <UFormField
                label="購入日"
                name="purchase_date"
              >
                <UInput
                  v-model="form.purchase_date"
                  type="date"
                />
              </UFormField>
            </UCol>
            <UCol :xs="6">
              <UFormField
                label="購入金額（円）"
                name="purchase_amount"
              >
                <UInput
                  v-model.number="form.purchase_amount"
                  type="number"
                  min="0"
                  placeholder="0"
                />
              </UFormField>
            </UCol>
            <UCol :xs="6">
              <UFormField
                label="購入先"
                name="purchase_place"
              >
                <UInput
                  v-model="form.purchase_place"
                  placeholder="例：Amazon"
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
              to="/investments"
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
const investmentCategories = useState('investmentCategories', () => [
  'Server',
  'CPU',
  'RAM',
  'Storage',
  'Networking',
  'Rack',
  'Power / UPS',
  'Cooling',
  'Other'
])

const form = useState('newInvestmentForm', () => ({
  name: '',
  manufacturer: '',
  category: 'Server',
  purchase_date: new Date().toISOString().split('T')[0],
  purchase_amount: 0,
  purchase_place: '',
  note: ''
}))

const error = useState('newInvestmentError', () => '')
const loading = useState('newInvestmentLoading', () => false)

const handleSubmit = async () => {
  error.value = ''
  loading.value = true

  try {
    const response = await fetch('/api/investments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form.value),
      credentials: 'include'
    })

    const data = await response.json()

    if (response.ok) {
      window.location.href = '/investments'
    } else {
      error.value = data.error || '機材の保存に失敗しました'
    }
  } catch {
    error.value = '通信エラーが発生しました'
  } finally {
    loading.value = false
  }
}
</script>
