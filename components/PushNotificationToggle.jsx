import { useEffect, useState } from 'react'
import {
  disablePushNotifications,
  enablePushNotifications,
  getExistingSubscription,
  getPushPreference,
  isPushSupported,
} from '@/src/lib/pushNotifications'
import { getErrorMessage } from '@/src/lib/api'

export default function PushNotificationToggle({ role = 'user', compact = false }) {
  const supported = isPushSupported()
  const [enabled, setEnabled] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (!supported) return
      const sub = await getExistingSubscription()
      if (!cancelled) {
        setEnabled(Boolean(sub) || getPushPreference())
      }
    })()
    return () => {
      cancelled = true
    }
  }, [supported])

  const onToggle = async () => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (enabled) {
        await disablePushNotifications(role)
        setEnabled(false)
        setMessage('Push notifications turned off')
      } else {
        await enablePushNotifications(role)
        setEnabled(true)
        setMessage('Push notifications enabled')
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update notification settings'))
    } finally {
      setBusy(false)
    }
  }

  if (!supported) {
    return (
      <p className="text-xs text-gray-500">
        Push notifications are not supported in this browser. On iPhone, install the app to Home Screen first.
      </p>
    )
  }

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-900">Push notifications</p>
          <p className="mt-0.5 text-xs text-gray-500">
            Booking updates even when the app is closed
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          disabled={busy}
          onClick={onToggle}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
            enabled ? 'bg-primary' : 'bg-gray-300'
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow transition-transform ${
              enabled ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
      {error && <p className="err-text text-xs">{error}</p>}
      {message && !error && <p className="text-xs text-green-600">{message}</p>}
    </div>
  )
}
