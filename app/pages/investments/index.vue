<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold">
          機材投資台帳
        </h1>
        <p class="text-muted">
          サーバー機材の購入履歴と台帳管理
        </p>
      </div>
      <UButton
        to="/investments/new"
        color="primary"
        size="sm"
      >
        <UIcon
          name="lucide:plus"
          size="16"
          class="mr-1"
        />
        機材を追加
      </UButton>
    </div>

    <UTable
      :data="investments"
      :columns="columns"
      density="compact"
      :paginated="true"
      :per-page="10"
    />
  </div>
</template>

<script setup>
const { data: result } = await useFetch('/api/investments')

const investments = computed(() => result.value?.investments || [])

const columns = [
  { key: 'purchase_date', label: '購入日' },
  { key: 'name', label: '機材名' },
  { key: 'manufacturer', label: 'メーカー' },
  { key: 'category', label: 'カテゴリ' },
  { key: 'purchase_amount', label: '購入金額' },
  { key: 'purchase_place', label: '購入先' }
]
</script>
