<template>
  <div class="min-h-screen bg-muted dark:bg-default">
    <UHeader
      fixed
      reveal
    >
      <template #left>
        <ULink
          to="/"
          class="flex items-center space-x-2"
        >
          <UIcon
            name="lucide:building-2"
            class="text-primary"
          />
          <span class="font-semibold">DC Investment Manager</span>
        </ULink>
      </template>

      <template #right>
        <UDropdown
          label="メニュー"
          trigger="click"
          :model-value="false"
        >
          <template #trigger="{ label }">
            <UButton
              size="sm"
              ghost
              color="primary"
              class="flex items-center space-x-1"
            >
              <span>{{ label }}</span>
              <UIcon
                name="lucide:chevron-down"
                size="14"
              />
            </UButton>
          </template>
          <template #default>
            <UDropdownItem to="/">
              ダッシュボード
            </UDropdownItem>
            <UDropdownItem to="/transactions">
              収支管理
            </UDropdownItem>
            <UDropdownItem to="/goals">
              貯金目標
            </UDropdownItem>
            <UDropdownItem to="/cashbox">
              現金箱
            </UDropdownItem>
            <UDropdownItem to="/investments">
              機材投資台帳
            </UDropdownItem>
            <UDropdownItem to="/analytics">
              分析
            </UDropdownItem>
            <UDropdownItem to="/settings">
              設定
            </UDropdownItem>
            <UDropdownItem
              :header="true"
            >
              アカウント
            </UDropdownItem>
            <UDropdownItem @click="logout">
              ログアウト
            </UDropdownItem>
          </template>
        </UDropdown>
      </template>
    </UHeader>

    <main class="container mx-auto py-6 px-4">
      <slot />
    </main>
  </div>
</template>

<script setup>
const logout = async () => {
  await fetch('/api/auth/logout', { method: 'POST' })
  document.cookie = 'dcim_csrf=; Path=/; Max-Age=0'
  window.location.href = '/login'
}
</script>
