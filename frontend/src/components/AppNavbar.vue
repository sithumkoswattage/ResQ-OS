<template>
  <header class="navbar">

    <div>
      <h2>{{ title }}</h2>
    </div>

    <div class="user-info">
      <span>{{ username || roleLabel }}</span>
      <button type="button" @click="handleLogout" class="logout-btn">
        <LogOut :size="16" aria-hidden="true" />
        Sign Out
      </button>
    </div>

  </header>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { LogOut } from 'lucide-vue-next'
import { clearSession, getUser } from '../services/session'

defineProps({
  title: { type: String, default: 'Emergency Command Center' }
})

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
  padding: 1rem 1.5rem;
  border-bottom: 1px solid #e5e7eb;
  background: #fff;
  color: #172033;
}
.user-info {
  display: flex;
  align-items: center;
  gap: 1rem;
  color: #475569;
  font-size: 0.9rem;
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
  transition: background-color 0.2s, border-color 0.2s, color 0.2s;
}
.logout-btn:hover {
  background: #c83240;
  border-color: #c83240;
  color: #fff;
}
.logout-btn:focus-visible {
  outline: 2px solid rgb(200 50 64 / 35%);
  outline-offset: 2px;
}
</style>