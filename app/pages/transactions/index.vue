<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold">
          収支管理
        </h1>
        <p class="text-muted">
          収入・支出取引の登録・編集・削除
        </p>
      </div>
      <UButton
        to="/transactions/new"
        color="primary"
        size="sm"
      >
        <UIcon
          name="lucide:plus"
          size="16"
          class="mr-1"
        />
        取引を追加
      </UButton>
    </div>

    <UTable
      :data="transactions"
      :columns="columns"
      density="compact"
      :paginated="true"
      :per-page="10"
      :server-pagination="true"
    >
      <template #actions="{ row }">
        <UDropdown
          label="操作"
          size="sm"
          trigger="click"
        >
          <template #default>
            <UDropdownItem
              :label="`編集: ${row.category}`"
              @click="editTransaction(row.id)"
            />
            <UDropdownItem
              :label="`削除: ${row.category}`"
              class="text-error-600"
              @click="deleteTransaction(row.id)"
            />
          </template>
        </UDropdown>
      </template>
    </UTable>
  </div>
</template>

<script setup>
const { data: result } = await useFetch('/api/transactions')

const transactions = computed(() => result.value?.transactions || [])

const columns = [
  { key: 'date', label: '日付', sortable: true },
  { key: 'type', label: '種別' },
  { key: 'category', label: 'カテゴリ' },
  { key: 'amount', label: '金額', sortable: true },
  { key: 'note', label: 'メモ' },
  { key: 'actions', label: '操作' }
]

const editTransaction = (id) => {
  navigateTo(`/transactions/${id}`)
}

const deleteTransaction = async (id) => {
  if (confirm('この取引を削除してもよろしいですか？')) {
    await fetch(`/api/transactions/${id}`, { method: 'DELETE' })
    const { data: _result } = await useFetch('/api/transactions')
    // refresh handled by useFetch re-fetch on navigation
  }
}
</script>
