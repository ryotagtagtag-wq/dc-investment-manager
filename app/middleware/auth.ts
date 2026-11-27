export default defineNuxtRouteMiddleware((to) => {
  if (import.meta.server) return

  const token = document.cookie
    .split('; ')
    .find(row => row.startsWith('dcim_session='))
    ?.split('=')[1]

  if (!token && to.path !== '/login') {
    return navigateTo('/login')
  }

  if (token && to.path === '/login') {
    return navigateTo('/')
  }
})
