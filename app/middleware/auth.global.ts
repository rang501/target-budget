export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn } = useUserSession()

  const publicRoutes = ['/login', '/pending-approval']
  if (publicRoutes.includes(to.path)) {
    return
  }

  if (!loggedIn.value) {
    return navigateTo('/login')
  }
})
