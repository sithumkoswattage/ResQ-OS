<template>
  <div class="dispatcher-layout">
    <AdminSidebar id="app-menu" :class="{ open: menuOpen }" />
    <div v-if="menuOpen" class="menu-backdrop" @click="closeMenu"></div>

    <div class="main-section">
      <AppNavbar title="Administration" :menu-open="menuOpen" @toggle-menu="toggleMenu" />

      <main class="page-content">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup>
import AdminSidebar from '../components/AdminSidebar.vue'
import AppNavbar from '../components/AppNavbar.vue'
import { useMobileMenu } from '../services/mobileMenu'
import '../styles/console.css'

const { menuOpen, toggleMenu, closeMenu } = useMobileMenu()
</script>
