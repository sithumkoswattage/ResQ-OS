<template>
  <aside class="sidebar">
    <div class="logo">
      <span class="logo-mark"><ShieldCheck :size="20" aria-hidden="true" /></span>
      <span>ResQ<span class="logo-accent">-OS</span></span>
    </div>

    <nav class="sidebar-nav">
      <RouterLink
        to="/dispatcher"
        active-class="is-parent"
        class="sidebar-link"
      >
        <LayoutDashboard :size="20" />
        <span>Dashboard</span>
      </RouterLink>

      <RouterLink
        to="/dispatcher/incidents"
        class="sidebar-link"
      >
        <Siren :size="20" />
        <span>Incidents</span>
      </RouterLink>

      <RouterLink
        to="/dispatcher/resources"
        class="sidebar-link"
      >
        <Ambulance :size="20" />
        <span>Resources</span>
      </RouterLink>

      <RouterLink
        to="/dispatcher/command-center"
        class="sidebar-link"
      >
        <MapPinned :size="20" />
        <span>Command Center</span>
      </RouterLink>

      <RouterLink
        to="/dispatcher/alerts"
        class="sidebar-link"
      >
        <Bell :size="20" />
        <span>Alerts</span>
      </RouterLink>

      <RouterLink
        v-if="isAdmin"
        to="/admin"
        class="sidebar-link"
      >
        <ShieldCheck :size="20" />
        <span>Admin console</span>
      </RouterLink>
    </nav>
  </aside>
</template>

<script setup>
import {
  LayoutDashboard,
  Siren,
  Ambulance,
  MapPinned,
  Bell,
  ShieldCheck
} from 'lucide-vue-next'
import { getRole } from '../services/session'

const isAdmin = getRole() === 'admin'
</script>

<style scoped>

.sidebar {
  box-sizing: border-box;
  width: 250px;
  min-height: 100vh;
  background: #0f172a;
  color: #f8fafc;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 24px 20px;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.logo-mark {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, #e11d48, #ea580c);
  color: #fff;
}

.logo-accent {
  color: #f43f5e;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 12px;
}

.sidebar-link {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 8px;
  color: #cbd5e1;
  text-decoration: none;
  transition: background-color 0.2s, color 0.2s;
}

.sidebar-link:hover {
  background-color: #334155;
  color: white;
}

.sidebar-link.router-link-active,
.sidebar-link.router-link-exact-active {
  background-color: #c83240;
  color: white;
}

.sidebar-link svg {
  flex-shrink: 0;
}
</style>