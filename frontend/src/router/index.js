import { createRouter, createWebHistory } from 'vue-router'

import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import DispatcherLayout from '../layouts/DispatcherLayout.vue'
import AdminLayout from '../layouts/AdminLayout.vue'
import DashboardView from '../views/DispatcherDashboardView.vue'
import IncidentsView from '../views/IncidentsView.vue'
import IncidentDetailsView from '../views/IncidentDetailsView.vue'
import ResourcesView from '../views/ResourcesView.vue'
import CommandCenterView from '../views/CommandCenterView.vue'
import AlertsView from '../views/AlertsView.vue'
import FieldDashboard from '../views/FieldDashboard.vue'
import AdminOverviewView from '../views/admin/AdminOverviewView.vue'
import AdminUsersView from '../views/admin/AdminUsersView.vue'
import AdminUnitsView from '../views/admin/AdminUnitsView.vue'
import AdminAuditView from '../views/admin/AdminAuditView.vue'
import { clearSession, getRole, getToken, homeFor } from '../services/session'

const routes = [
  {
    path: '/',
    name: 'login',
    meta: { title: 'Sign in' },
    component: LoginView
  },
  {
    path: '/register',
    name: 'register',
    meta: { title: 'Set up' },
    component: RegisterView
  },
  {
    path: '/dispatcher',
    component: DispatcherLayout,
    meta: { roles: ['dispatcher', 'admin'] },
    children: [
      { path: '', name: 'dispatcher', component: DashboardView, meta: { title: 'Dashboard' } },
      { path: 'incidents', name: 'incidents', component: IncidentsView, meta: { title: 'Incidents' } },
      { path: 'incidents/:id', name: 'incident-details', component: IncidentDetailsView, meta: { title: 'Incident' } },
      { path: 'resources', name: 'resources', component: ResourcesView, meta: { title: 'Resources' } },
      { path: 'command-center', name: 'command-center', component: CommandCenterView, meta: { title: 'Command Center' } },
      { path: 'alerts', name: 'alerts', component: AlertsView, meta: { title: 'Alerts' } }
    ]
  },
  {
    path: '/admin',
    component: AdminLayout,
    meta: { roles: ['admin'] },
    children: [
      { path: '', name: 'admin', component: AdminOverviewView, meta: { title: 'Admin overview' } },
      { path: 'users', name: 'admin-users', component: AdminUsersView, meta: { title: 'Accounts' } },
      { path: 'units', name: 'admin-units', component: AdminUnitsView, meta: { title: 'Units' } },
      { path: 'audit', name: 'admin-audit', component: AdminAuditView, meta: { title: 'Activity log' } }
    ]
  },
  {
    path: '/field',
    name: 'field',
    component: FieldDashboard,
    meta: { roles: ['responder'], title: 'Field' }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to) => {
  const token = getToken()
  const role = getRole()
  const allowed = to.matched.find((record) => record.meta.roles)?.meta.roles

  if (allowed) {
    if (!token || !role) {
      clearSession()
      return { name: 'login', query: { redirect: to.fullPath } }
    }
    if (!allowed.includes(role)) return homeFor(role)
  } else if ((to.name === 'login' || to.name === 'register') && token && role) {
    return homeFor(role)
  }
  return true
})

router.afterEach((to) => {
  const title = [...to.matched].reverse().find((record) => record.meta.title)?.meta.title
  document.title = title ? `${title} · ResQ-OS` : 'ResQ-OS'
})

export default router
