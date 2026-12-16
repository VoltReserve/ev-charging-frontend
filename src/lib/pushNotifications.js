import { api, adminHttp } from './api'

const PREF_KEY = 'ev-push-enabled-v1'

const urlBase64ToUint8Array = (base64String) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)))
}

export const isPushSupported = () =>
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window

export const getPushPreference = () => {
  try {
    return localStorage.getItem(PREF_KEY) === '1'
  } catch {
    return false
  }
}

export const setPushPreference = (enabled) => {
  try {
    if (enabled) localStorage.setItem(PREF_KEY, '1')
    else localStorage.removeItem(PREF_KEY)
  } catch {
    // ignore
  }
}

const getHttp = (role) => (role === 'admin' ? adminHttp : api)

export const fetchVapidPublicKey = async () => {
  const fromEnv = import.meta.env.VITE_VAPID_PUBLIC_KEY
  if (fromEnv) return fromEnv

  const response = await api.get('/api/push/vapid-public-key')
  return response.data?.publicKey
}

export const getExistingSubscription = async () => {
  if (!isPushSupported()) return null
  const registration = await navigator.serviceWorker.ready
  return registration.pushManager.getSubscription()
}

export const enablePushNotifications = async (role = 'user') => {
  if (!isPushSupported()) {
    throw new Error('Push notifications are not supported in this browser')
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error('Notification permission was not granted')
  }

  const publicKey = await fetchVapidPublicKey()
  if (!publicKey) {
    throw new Error('Push is not configured on the server')
  }

  const registration = await navigator.serviceWorker.ready
  let subscription = await registration.pushManager.getSubscription()

  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    })
  }

  const json = subscription.toJSON()
  await getHttp(role).post('/api/push/subscribe', {
    endpoint: json.endpoint,
    keys: json.keys,
  })

  setPushPreference(true)
  return subscription
}

export const disablePushNotifications = async (role = 'user') => {
  const subscription = await getExistingSubscription()
  if (subscription) {
    const json = subscription.toJSON()
    try {
      await getHttp(role).delete('/api/push/subscribe', {
        data: { endpoint: json.endpoint },
      })
    } catch {
      // still drop local subscription
    }
    await subscription.unsubscribe()
  }
  setPushPreference(false)
}

export const syncPushSubscription = async (role) => {
  if (!role || !getPushPreference() || !isPushSupported()) return false
  if (Notification.permission !== 'granted') return false

  try {
    await enablePushNotifications(role)
    return true
  } catch {
    return false
  }
}
