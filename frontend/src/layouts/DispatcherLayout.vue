<template>
  <div class="dispatcher-layout">
    <AppSidebar id="app-menu" :class="{ open: menuOpen }" />
    <div v-if="menuOpen" class="menu-backdrop" @click="closeMenu"></div>

    <div class="main-section">
      <AppNavbar :menu-open="menuOpen" @toggle-menu="toggleMenu" />

      <main class="page-content">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup>
import AppSidebar from '../components/AppSidebar.vue'
import AppNavbar from '../components/AppNavbar.vue'
import { useMobileMenu } from '../services/mobileMenu'

const { menuOpen, toggleMenu, closeMenu } = useMobileMenu()
</script>

<style>
/* Shared by the dispatcher and admin layouts. */
.dispatcher-layout {
  display: flex;
  min-height: 100vh;
  width: 100%;
  background: #f3f4f6;
}

.dispatcher-layout .sidebar {
  width: 250px;
  min-width: 250px;
  min-height: 100vh;
  align-self: stretch;
  background: #0f172a;
  color: #f8fafc;
}

.main-section {
  flex: 1;
  min-width: 0;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.page-content {
  flex: 1;
  min-width: 0;
  padding: 24px;
  /* keep map layers (z-index 400+) from covering the sliding menu */
  isolation: isolate;
  background: #f3f4f6;
}

.menu-backdrop {
  display: none;
}

/* Narrow windows and phones: the sidebar slides in over the page from the
   menu button in the top bar instead of taking up permanent width. */
@media (max-width: 900px) {
  .dispatcher-layout .sidebar {
    position: fixed;
    top: 0;
    left: 0;
    z-index: 40;
    height: 100vh;
    max-width: 85vw;
    overflow-y: auto;
    box-shadow: 0 0 40px rgb(0 0 0 / 35%);
    transform: translateX(-100%);
    visibility: hidden;
    transition: transform 0.2s ease, visibility 0s linear 0.2s;
  }

  .dispatcher-layout .sidebar.open {
    transform: none;
    visibility: visible;
    transition: transform 0.2s ease;
  }

  .menu-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 30;
    background: rgb(15 23 42 / 45%);
  }

  .page-content {
    padding: 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dispatcher-layout .sidebar,
  .dispatcher-layout .sidebar.open {
    transition: none;
  }
}
</style>
