// Open/closed state of the sidebar on narrow screens, where it slides in over
// the page. It closes on navigation and on Escape.
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

export function useMobileMenu() {
  const menuOpen = ref(false)
  const route = useRoute()

  const closeMenu = () => { menuOpen.value = false }
  const toggleMenu = () => { menuOpen.value = !menuOpen.value }
  const onKeydown = (event) => { if (event.key === 'Escape') closeMenu() }

  watch(() => route.fullPath, closeMenu)
  onMounted(() => window.addEventListener('keydown', onKeydown))
  onUnmounted(() => window.removeEventListener('keydown', onKeydown))

  return { menuOpen, toggleMenu, closeMenu }
}
