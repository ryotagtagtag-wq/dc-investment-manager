<template>
  <div>
    <div class="mb-6">
      <h1 class="text-2xl font-bold">
        資金分析
      </h1>
      <p class="text-muted">
        Chart.jsによる収支グラフ表示
      </p>
    </div>

    <UGrid>
      <UCol
        :xs="6"
        :lg="6"
      >
        <UCard>
          <UCardHeader>
            <h3 class="font-semibold">
              月別収支
            </h3>
          </UCardHeader>
          <UCardBody>
            <canvas ref="monthlyChartRef" />
          </UCardBody>
        </UCard>
      </UCol>

      <UCol
        :xs="6"
        :lg="6"
      >
        <UCard>
          <UCardHeader>
            <h3 class="font-semibold">
              カテゴリ別支出
            </h3>
          </UCardHeader>
          <UCardBody>
            <canvas ref="categoryChartRef" />
          </UCardBody>
        </UCard>
      </UCol>
    </UGrid>
  </div>
</template>

<script setup>
import { Chart, registerables } from 'chart.js'

Chart.register(...registerables)

const monthlyChartRef = shallowRef()
const categoryChartRef = shallowRef()

const { data: analytics } = await useFetch('/api/analytics')

watch(
  () => analytics.value,
  () => {
    const data = analytics.value
    if (!data) return

    if (monthlyChartRef.value?.chart) {
      monthlyChartRef.value.chart.destroy()
    }

    const monthlyCtx = monthlyChartRef.value?.getContext('2d')
    if (monthlyCtx) {
      monthlyChartRef.value.chart = new Chart(monthlyCtx, {
        type: 'bar',
        data: {
          labels: data.monthly?.map(m => m.month) || [],
          datasets: [
            {
              label: '収入',
              data: data.monthly?.map(m => m.income) || [],
              backgroundColor: '#10b981'
            },
            {
              label: '支出',
              data: data.monthly?.map(m => m.expense) || [],
              backgroundColor: '#ef4444'
            }
          ]
        },
        options: {
          responsive: true,
          plugins: { title: { display: true, text: '月別収支' } }
        }
      })
    }

    if (categoryChartRef.value?.chart) {
      categoryChartRef.value.chart.destroy()
    }

    const categoryCtx = categoryChartRef.value?.getContext('2d')
    if (categoryCtx) {
      categoryChartRef.value.chart = new Chart(categoryCtx, {
        type: 'doughnut',
        data: {
          labels: data.categoryExpense?.map(c => c.category) || [],
          datasets: [
            {
              label: 'カテゴリ別支出',
              data: data.categoryExpense?.map(c => c.amount) || []
            }
          ]
        },
        options: {
          responsive: true,
          plugins: { title: { display: true, text: 'カテゴリ別支出' } }
        }
      })
    }
  },
  { immediate: true }
)
</script>
