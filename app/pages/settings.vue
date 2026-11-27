<template>
  <div>
    <div class="mb-6">
      <h1 class="text-2xl font-bold">
        設定
      </h1>
      <p class="text-muted">
        アプリケーション設定とバックアップ・復元
      </p>
    </div>

    <UCard>
      <UCardHeader>
        <h3 class="font-semibold">
          バックアップ・復元
        </h3>
      </UCardHeader>
      <UCardBody class="space-y-4">
        <div class="flex gap-2">
          <UButton
            color="primary"
            @click="exportBackup"
          >
            JSONエクスポート
          </UButton>
          <UButton
            color="secondary"
            @click="showImport = true"
          >
            JSONインポート
          </UButton>
        </div>

        <UDialog
          v-model:open="showImport"
          width="md"
        >
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon name="lucide:upload" />
              <span class="font-semibold">JSONインポート</span>
            </div>
          </template>
          <template #default>
            <p class="text-sm text-muted mb-4">
              バックアップファイルを選択してインポートします。既存データはすべて置き換えられます。
            </p>
            <UInput
              type="file"
              accept=".json"
              @change="handleFileSelect"
            />
          </template>
          <template #footer>
            <UButton
              label="キャンセル"
              size="sm"
              ghost
              @click="showImport = false"
            />
            <UButton
              label="復元"
              color="primary"
              size="sm"
              :loading="importLoading"
              @click="importBackup"
            />
          </template>
        </UDialog>

        <p
          v-if="backupError"
          class="text-sm text-error-500 dark:text-error-400"
        >
          {{ backupError }}
        </p>
        <p
          v-if="backupSuccess"
          class="text-sm text-success-600 dark:text-success-400"
        >
          {{ backupSuccess }}
        </p>
      </UCardBody>
    </UCard>
  </div>
</template>

<script setup>
const showImport = useState('showImport', () => false)
const backupError = useState('backupError', () => '')
const backupSuccess = useState('backupSuccess', () => '')
const importLoading = useState('importLoading', () => false)
const selectedFile = useState('selectedFile', () => null)

const exportBackup = async () => {
  try {
    const response = await fetch('/api/backup', { credentials: 'include' })
    if (response.ok) {
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'dcim-backup.json'
      a.click()
      URL.revokeObjectURL(url)
    } else {
      backupError.value = 'エクスポートに失敗しました'
    }
  } catch {
    backupError.value = '通信エラーが発生しました'
  }
}

const handleFileSelect = (event) => {
  selectedFile.value = event.target.files[0]
}

const importBackup = async () => {
  if (!selectedFile.value) return

  importLoading.value = true
  backupError.value = ''
  backupSuccess.value = ''

  try {
    const formData = new FormData()
    formData.append('file', selectedFile.value)

    // Read file as JSON
    const text = await selectedFile.value.text()
    const data = JSON.parse(text)

    const response = await fetch('/api/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      credentials: 'include'
    })

    const result = await response.json()

    if (response.ok) {
      backupSuccess.value = '復元が完了しました'
      showImport.value = false
      setTimeout(() => window.location.reload(), 1000)
    } else {
      backupError.value = result.error || '復元に失敗しました'
    }
  } catch {
    backupError.value = 'ファイルの読み取りに失敗しました'
  } finally {
    importLoading.value = false
  }
}
</script>
