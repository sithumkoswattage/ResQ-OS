// App-wide feedback: short toast messages after an action, and a styled
// confirmation dialog in place of the browser's confirm(). Rendered once by
// components/AppFeedback.vue, which App.vue mounts.
import { reactive } from 'vue'

export const feedback = reactive({ toasts: [], dialog: null })

let nextId = 1

// tone: 'success' | 'error' | 'info'
export function notify(message, tone = 'success') {
  const id = nextId++
  feedback.toasts.push({ id, message, tone })
  setTimeout(() => dismissToast(id), tone === 'error' ? 7000 : 4000)
}

export function dismissToast(id) {
  const index = feedback.toasts.findIndex((toast) => toast.id === id)
  if (index !== -1) feedback.toasts.splice(index, 1)
}

// Resolves true when the user confirms, false when they cancel.
export function confirmAction({ title, message = '', confirmLabel = 'Confirm', danger = false }) {
  if (feedback.dialog) feedback.dialog.resolve(false)
  return new Promise((resolve) => {
    feedback.dialog = { title, message, confirmLabel, danger, resolve }
  })
}

export function closeDialog(confirmed) {
  const dialog = feedback.dialog
  feedback.dialog = null
  dialog?.resolve(confirmed)
}
