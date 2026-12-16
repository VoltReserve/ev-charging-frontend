import { useEffect, useState } from 'react'
import { applyPwaUpdate, subscribePwaUpdate } from '@/src/pwa'

export default function PwaUpdateBanner() {
  const [needRefresh, setNeedRefresh] = useState(false)
  const [updating, setUpdating] = useState(false)

  useEffect(() => subscribePwaUpdate(setNeedRefresh), [])

  if (!needRefresh) return null

  const onReload = async () => {
    setUpdating(true)
    try {
      await applyPwaUpdate()
    } catch {
      setUpdating(false)
    }
  }

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-0 z-[100] flex items-center justify-center gap-3 border-t border-border bg-background px-4 py-3 text-sm text-foreground shadow-lg"
    >
      <span>New version available.</span>
      <button
        type="button"
        onClick={onReload}
        disabled={updating}
        className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
      >
        {updating ? 'Updating…' : 'Reload'}
      </button>
    </div>
  )
}