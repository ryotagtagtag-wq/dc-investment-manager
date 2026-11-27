<template>
  <div class="min-h-screen flex items-center justify-center bg-muted dark:bg-default">
    <UCard class="w-full sm:w-[400px]">
      <UCardHeader>
        <div class="flex flex-col items-center text-center">
          <UIcon
            name="lucide:building-2"
            size="48"
            class="text-primary mb-4"
          />
          <h1 class="text-2xl font-bold">
            DC Investment Manager
          </h1>
          <p class="text-muted">
            ログイン
          </p>
        </div>
      </UCardHeader>

      <UCardBody class="space-y-4">
        <UForm @submit="handleSubmit">
          <UFormField
            label="ユーザー名"
            name="username"
            :model-value="form.username"
          >
            <UInput
              v-model="form.username"
              placeholder="ユーザー名を入力"
            />
          </UFormField>

          <UFormField
            label="パスワード"
            name="password"
            :model-value="form.password"
          >
            <UInput
              v-model="form.password"
              type="password"
              placeholder="パスワードを入力"
            />
          </UFormField>

          <p
            v-if="error"
            class="text-sm text-error-500 dark:text-error-400"
          >
            {{ error }}
          </p>

          <UButton
            type="submit"
            color="primary"
            class="w-full"
            :loading="loading"
          >
            ログイン
          </UButton>
        </UForm>
      </UCardBody>
    </UCard>
  </div>
</template>

<script setup>
const form = useState('loginForm', () => ({ username: '', password: '' }))
const error = useState('loginError', () => '')
const loading = useState('loginLoading', () => false)

const handleSubmit = async () => {
  error.value = ''
  loading.value = true

  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form.value),
      credentials: 'include'
    })

    const data = await response.json()

    if (response.ok) {
      window.location.href = '/'
    } else {
      error.value = data.error || 'ログインに失敗しました'
    }
  } catch {
    error.value = '通信エラーが発生しました'
  } finally {
    loading.value = false
  }
}
</script>
