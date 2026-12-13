<template>
  <header class="navbar">

    <div class="title-group">
      <button
        type="button"
        class="menu-btn"
        aria-controls="app-menu"
        :aria-expanded="menuOpen"
        :aria-label="menuOpen ? 'Close menu' : 'Open menu'"
        @click="$emit('toggle-menu')"
      >
        <X v-if="menuOpen" :size="20" aria-hidden="true" />
        <Menu v-else :size="20" aria-hidden="true" />
      </button>
      <h2>{{ title }}</h2>
    </div>

    <div class="user-info">
      <span class="user-name">{{ username || roleLabel }}</span>
      <button type="button" @click="handleLogout" class="logout-btn" aria-label="Sign Out">
        <LogOut :size="16" aria-hidden="true" />
        <span class="logout-label">Sign Out</span>
      </button>
    </div>

  </header>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { LogOut, Menu, X } from 'lucide-vue-next'
import { clearSession, getUser } from '../services/session'

defineProps({
  title: { type: String, default: 'Emergency Command Center' },
  menuOpen: { type: Boolean, default: false }
})
defineEmits(['toggle-menu'])

const router = useRouter()
const username = ref('')
const roleLabel = ref('')

onMounted(() => {
  const user = getUser()
  username.value = user?.username || ''
  roleLabel.value = user?.role === 'admin' ? 'Administrator' : 'Dispatcher'
})

const handleLogout = () => {
  clearSession()
  router.push('/')
}
</script>

<style scoped>
.navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid #e5e7eb;
  background: #fff;
  color: #172033;
}
.title-group {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}
.title-group h2 {
  margin: 0;
  overflow: hidden;
  font-size: 1.25rem;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.menu-btn {
  display: none;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border: 1px solid #dfe4ec;
  border-radius: 0.5rem;
  background: #fff;
  color: #172033;
  cursor: pointer;
}
.menu-btn:hover { border-color: #b9c2d0; }
.menu-btn:focus-visible,
.logout-btn:focus-visible {
  outline: 2px solid rgb(200 50 64 / 35%);
  outline-offset: 2px;
}
.user-info {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 1rem;
  color: #475569;
  font-size: 0.9rem;
}
.user-name {
  max-width: 180px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.logout-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  background: #fff;
  color: #b82b38;
  border: 1px solid #e3a3aa;
  padding: 0.4rem 0.8rem;
  border-radius: 0.5rem;
  cursor: pointer;
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  white-space: nowrap;
  transition: background-color 0.2s, border-color 0.2s, color 0.2s;
}
.logout-btn:hover {
  background: #c83240;
  border-color: #c83240;
  color: #fff;
}

@media (max-width: 900px) {
  .navbar { padding: 0.75rem 1rem; }
  .menu-btn { display: inline-flex; }
}
@media (max-width: 560px) {
  .title-group h2 { font-size: 1.05rem; }
  .user-name { display: none; }
}
@media (max-width: 380px) {
  .logout-label { display: none; }
  .logout-btn { padding: 0.45rem; }
}
</style>
