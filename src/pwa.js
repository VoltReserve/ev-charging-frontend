import { registerSW } from 'virtual:pwa-register'

let updateSW = async () => false
const listeners = new Set()

export function subscribePwaUpdate(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function notifyNeedRefresh(needRefresh) {
  listeners.forEach((listener) => listener(needRefresh))
}

export function applyPwaUpdate() {
  return updateSW(true)
}

export function registerPwa() {
  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      notifyNeedRefresh(true)
    },
    onOfflineReady() {
      // App shell is cached; offline banner covers UX.
    },
  })
}