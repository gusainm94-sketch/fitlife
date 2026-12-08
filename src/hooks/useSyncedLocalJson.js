import { useCallback, useEffect, useState } from 'react'
import { getAccountStorageKey, readLocalJson, STORAGE_UPDATED_EVENT } from '../utils/localStorage.js'

function sameValue(left, right) {
  return JSON.stringify(left) === JSON.stringify(right)
}

export function useSyncedLocalJson(key, fallback, normalize = (value) => value) {
  const readValue = useCallback(() => normalize(readLocalJson(key, fallback)), [fallback, key, normalize])
  const [value, setValue] = useState(readValue)

  useEffect(() => {
    const refresh = () => {
      const next = readValue()
      setValue((current) => sameValue(current, next) ? current : next)
    }
    const matches = (event) => event.type === 'storage'
      ? event.key === getAccountStorageKey(key)
      : event.detail?.key === key || event.detail?.storageKey === getAccountStorageKey(key)
    const handleUpdate = (event) => { if (matches(event)) refresh() }
    window.addEventListener(STORAGE_UPDATED_EVENT, handleUpdate)
    window.addEventListener('storage', handleUpdate)
    window.addEventListener('focus', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      window.removeEventListener(STORAGE_UPDATED_EVENT, handleUpdate)
      window.removeEventListener('storage', handleUpdate)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [key, readValue])

  return value
}
