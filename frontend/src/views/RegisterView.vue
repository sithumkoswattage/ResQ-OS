<template>
  <div class="min-h-screen w-full relative overflow-hidden flex items-center justify-center lg:justify-end px-6 py-12 sm:px-12 lg:pr-[10%] text-slate-200">
    <div
      class="absolute inset-0 bg-cover bg-center bg-no-repeat pointer-events-none"
      :style="{ backgroundImage: `url('${loginBg}')` }"
    ></div>
    <div class="absolute inset-0 bg-[#0d1322]/35 pointer-events-none"></div>
    <div class="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-black/40 pointer-events-none"></div>

    <main class="relative z-10 w-full max-w-120">
      <div class="flex items-center gap-3 mb-7 px-2">
        <div class="w-14 h-14 rounded-xl flex items-center justify-center shadow-lg bg-linear-to-br from-rose-600 to-orange-600 shadow-rose-900/40">
          <svg class="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        </div>
        <div>
          <h2 class="text-3xl font-extrabold tracking-tight text-white leading-none">
            ResQ<span class="text-rose-600">-OS</span>
          </h2>
          <p class="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
            Emergency Response & Resource Dispatch Platform
          </p>
        </div>
      </div>

      <div class="relative w-full rounded-[26px] bg-[#0d1322]/60 backdrop-blur-xl border border-white/12 shadow-[0_24px_60px_rgba(0,0,0,0.50)] p-7 sm:p-9 overflow-hidden">
        <div class="absolute inset-x-6 top-0 h-px bg-linear-to-r from-transparent via-white/25 to-transparent"></div>

        <p v-if="loadingStatus" class="text-slate-300" role="status">Checking setup…</p>

        <template v-else>
          <h2 class="text-3xl font-bold tracking-tight text-white">
            {{ isSetup ? 'Create the administrator' : 'Create an account' }}
          </h2>
          <p class="mt-2 text-sm text-slate-300">
            {{ isSetup
              ? 'This system has no accounts yet. The account you create now is the first administrator, and can then add dispatchers, field units and other admins.'
              : 'Join ResQ-OS. Choose how you will use it.' }}
          </p>

          <form class="mt-5 space-y-4" novalidate @submit.prevent="handleSubmit">
            <fieldset v-if="!isSetup">
              <legend class="sr-only">Account type</legend>
              <div class="grid grid-cols-2 gap-3">
                <label
                  v-for="option in roleOptions"
                  :key="option.value"
                  class="cursor-pointer rounded-2xl border px-4 py-3 transition-colors"
                  :class="role === option.value
                    ? 'border-rose-500 bg-rose-950/40 text-white'
                    : 'border-white/12 bg-black/20 text-slate-300 hover:border-white/25'"
                >
                  <input v-model="role" type="radio" name="role" :value="option.value" class="sr-only" />
                  <span class="block text-base font-semibold">{{ option.label }}</span>
                  <span class="block text-xs text-slate-400 mt-0.5">{{ option.hint }}</span>
                </label>
              </div>
            </fieldset>

            <label class="block">
              <span class="sr-only">Username</span>
              <input v-model="username" type="text" autocomplete="username" placeholder="Username" required :class="inputClass" />
            </label>
            <label class="block">
              <span class="sr-only">Email address</span>
              <input v-model="email" type="email" autocomplete="email" placeholder="Email address" required :class="inputClass" />
            </label>
            <label class="block relative">
              <span class="sr-only">Password</span>
              <input
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                placeholder="Password (8+ characters)"
                required
                :class="inputClass"
              />
              <button
                type="button"
                class="absolute right-5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
                @click="showPassword = !showPassword"
              >
                <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                  <circle cx="12" cy="12" r="3" />
                  <path v-if="showPassword" d="M3 3l18 18" />
                </svg>
              </button>
            </label>
            <label class="block">
              <span class="sr-only">Confirm password</span>
              <input
                v-model="confirmPassword"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                placeholder="Confirm password"
                required
                :class="inputClass"
              />
            </label>

            <div
              v-if="errorMessage"
              class="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
              role="alert"
            >
              {{ errorMessage }}
            </div>

            <button
              type="submit"
              :disabled="isSubmitting"
              class="w-full h-14.5 rounded-xl text-base font-bold text-white flex items-center justify-center gap-3 shadow-lg transition-all duration-300 hover:brightness-110 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed bg-linear-to-r from-rose-600 to-orange-600 shadow-rose-900/35"
            >
              {{ isSubmitting ? 'Creating account…' : (isSetup ? 'Create administrator' : 'Create account') }}
            </button>
          </form>

          <p class="mt-6 text-center text-sm text-slate-400">
            Already have an account?
            <RouterLink to="/" class="font-semibold text-rose-500 hover:text-rose-400">Sign in</RouterLink>
          </p>
        </template>
      </div>
    </main>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import loginBg from '../assets/login-bg.jpg'
import api from '../services/api'
import { clearSession, getRole, homeFor } from '../services/session'

const router = useRouter()
const username = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const isSubmitting = ref(false)
const errorMessage = ref('')
const loadingStatus = ref(true)
const isSetup = ref(false)
const role = ref('dispatcher')
const roleOptions = [
  { value: 'dispatcher', label: 'Dispatcher', hint: 'Dashboard, incidents, map' },
  { value: 'responder', label: 'Field unit', hint: 'Receive dispatches' }
]

const inputClass = 'w-full h-14.5 rounded-2xl border border-white/12 bg-black/20 focus:bg-black/30 pl-4 pr-12 text-base text-white placeholder-slate-400 outline-none transition-all focus:border-rose-500 focus:ring-4 focus:ring-rose-500/15'

onMounted(async () => {
  try {
    const { data } = await api.get('/auth/setup-status')
    isSetup.value = Boolean(data?.needsSetup)
  } catch {
    isSetup.value = false
  } finally {
    loadingStatus.value = false
  }
})

const messageFrom = (err, fallback) => {
  if (!err.response) return 'Unable to connect to the server.'
  return err.response.data?.message || err.response.data?.error || fallback
}

const handleSubmit = async () => {
  errorMessage.value = ''
  const name = username.value.trim()
  const mail = email.value.trim()
  if (!name || !mail || !password.value) {
    errorMessage.value = 'Please fill in username, email and password.'
    return
  }
  if (password.value.length < 8) {
    errorMessage.value = 'Password must be at least 8 characters.'
    return
  }
  if (password.value !== confirmPassword.value) {
    errorMessage.value = 'The two passwords do not match.'
    return
  }

  isSubmitting.value = true
  try {
    const body = { username: name, email: mail, password: password.value }
    if (!isSetup.value) body.role = role.value
    await api.post(isSetup.value ? '/auth/setup' : '/auth/register', body)
  } catch (err) {
    if (err.response?.data?.code === 'setup_complete') {
      isSetup.value = false
      errorMessage.value = 'Someone has already set up this system. You can sign up as a dispatcher or field unit instead.'
    } else {
      errorMessage.value = messageFrom(err, 'Could not create the account.')
    }
    isSubmitting.value = false
    return
  }

  // Account created: sign straight in.
  try {
    const { data } = await api.post('/auth/login', { identifier: name, password: password.value })
    clearSession()
    sessionStorage.setItem('token', data.token)
    sessionStorage.setItem('user', JSON.stringify(data.user || { username: data.username, role: data.role }))
    await router.push(homeFor(getRole()))
  } catch {
    await router.push({ name: 'login', query: { created: '1' } })
  } finally {
    isSubmitting.value = false
  }
}
</script>
