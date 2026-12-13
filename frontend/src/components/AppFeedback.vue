<template>
  <div class="fb-toasts" role="status" aria-live="polite">
    <TransitionGroup name="fb-toast">
      <div v-for="toast in feedback.toasts" :key="toast.id" class="fb-toast" :class="toast.tone">
        <CircleCheck v-if="toast.tone === 'success'" :size="18" aria-hidden="true" />
        <CircleAlert v-else-if="toast.tone === 'error'" :size="18" aria-hidden="true" />
        <Info v-else :size="18" aria-hidden="true" />
        <span>{{ toast.message }}</span>
        <button type="button" class="fb-close" aria-label="Dismiss" @click="dismissToast(toast.id)">
          <X :size="16" aria-hidden="true" />
        </button>
      </div>
    </TransitionGroup>
  </div>

  <div v-if="feedback.dialog" class="fb-backdrop" @mousedown.self="closeDialog(false)">
    <div
      class="fb-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="fb-dialog-title"
      :aria-describedby="feedback.dialog.message ? 'fb-dialog-message' : undefined"
      @keydown.esc="closeDialog(false)"
    >
      <h2 id="fb-dialog-title">{{ feedback.dialog.title }}</h2>
      <p v-if="feedback.dialog.message" id="fb-dialog-message">{{ feedback.dialog.message }}</p>
      <div class="fb-actions">
        <button ref="cancelButton" type="button" class="fb-btn" @click="closeDialog(false)">Cancel</button>
        <button
          type="button"
          class="fb-btn"
          :class="feedback.dialog.danger ? 'danger' : 'primary'"
          @click="closeDialog(true)"
        >
          {{ feedback.dialog.confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue'
import { CircleAlert, CircleCheck, Info, X } from 'lucide-vue-next'
import { closeDialog, dismissToast, feedback } from '../services/feedback'

const cancelButton = ref(null)

// Focus Cancel when a dialog opens, so Enter never confirms a destructive
// action by accident.
watch(() => feedback.dialog, async (dialog) => {
  if (!dialog) return
  await nextTick()
  cancelButton.value?.focus()
})
</script>

<style scoped>
.fb-toasts {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 2000;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  max-width: calc(100vw - 40px);
  pointer-events: none;
}
.fb-toast {
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: 380px;
  border: 1px solid #d5eadf;
  border-left: 4px solid #2fa37a;
  border-radius: 10px;
  padding: 10px 10px 10px 12px;
  background: #fff;
  color: #1f2a3d;
  font-size: 14px;
  line-height: 1.4;
  box-shadow: 0 10px 30px rgb(15 23 42 / 18%);
  pointer-events: auto;
}
.fb-toast > svg { flex-shrink: 0; color: #2fa37a; }
.fb-toast span { flex: 1; }
.fb-toast.error { border-color: #f1c3c8; border-left-color: #c83240; }
.fb-toast.error > svg { color: #c83240; }
.fb-toast.info { border-color: #d6e3f5; border-left-color: #3976cb; }
.fb-toast.info > svg { color: #3976cb; }
.fb-close {
  display: inline-flex;
  border: 0;
  border-radius: 6px;
  padding: 4px;
  background: transparent;
  color: #8993a4;
  cursor: pointer;
}
.fb-close:hover { background: #f0f2f6; color: #354057; }

.fb-toast-enter-active, .fb-toast-leave-active { transition: opacity 0.2s, transform 0.2s; }
.fb-toast-enter-from, .fb-toast-leave-to { opacity: 0; transform: translateY(8px); }

.fb-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1900;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgb(15 23 42 / 55%);
}
.fb-dialog {
  width: min(420px, 100%);
  border-radius: 12px;
  padding: 20px;
  background: #fff;
  color: #172033;
  box-shadow: 0 24px 60px rgb(0 0 0 / 30%);
}
.fb-dialog h2 { margin: 0 0 8px; font-size: 17px; }
.fb-dialog p { margin: 0; color: #566176; font-size: 14px; line-height: 1.5; }
.fb-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }
.fb-btn {
  min-height: 36px;
  border: 1px solid #dfe4ec;
  border-radius: 8px;
  padding: 0 14px;
  background: #fff;
  color: #354057;
  font: inherit;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
}
.fb-btn:hover { border-color: #b9c2d0; }
.fb-btn:focus-visible { outline: 2px solid rgb(200 50 64 / 35%); outline-offset: 2px; }
.fb-btn.primary, .fb-btn.danger { border-color: #c83240; background: #c83240; color: #fff; }
.fb-btn.primary:hover, .fb-btn.danger:hover { background: #ab2633; }
</style>
