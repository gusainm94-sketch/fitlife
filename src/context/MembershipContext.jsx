import { useCallback, useEffect, useMemo, useState } from 'react'
import { createDefaultMembership, MEMBERSHIP_STORAGE_KEY, normalizeMembership, redeemPartnerCode, startPremiumMembership } from '../data/membership.js'
import { getAccountStorageKey, readLocalJson, STORAGE_UPDATED_EVENT, writeLocalJson } from '../utils/localStorage.js'
import MembershipContext from './membershipContext.js'

function loadMembership() {
  const membership = normalizeMembership(readLocalJson(MEMBERSHIP_STORAGE_KEY, null))
  return { membership, storageError: !writeLocalJson(MEMBERSHIP_STORAGE_KEY, membership) }
}

export function MembershipProvider({ children, userId }) {
  const [initialState] = useState(loadMembership)
  const [membership, setMembership] = useState(initialState.membership)
  const [storageError, setStorageError] = useState(initialState.storageError)

  useEffect(() => {
    const refreshMembership = () => {
      const next = normalizeMembership(readLocalJson(MEMBERSHIP_STORAGE_KEY, null))
      setMembership((current) => JSON.stringify(current) === JSON.stringify(next) ? current : next)
    }
    const matches = (event) => event.type === 'storage'
      ? event.key === getAccountStorageKey(MEMBERSHIP_STORAGE_KEY)
      : event.detail?.key === MEMBERSHIP_STORAGE_KEY || event.detail?.storageKey === getAccountStorageKey(MEMBERSHIP_STORAGE_KEY)
    const handleUpdate = (event) => { if (matches(event)) refreshMembership() }
    window.addEventListener(STORAGE_UPDATED_EVENT, handleUpdate)
    window.addEventListener('storage', handleUpdate)
    window.addEventListener('focus', refreshMembership)
    window.addEventListener('pageshow', refreshMembership)
    return () => {
      window.removeEventListener(STORAGE_UPDATED_EVENT, handleUpdate)
      window.removeEventListener('storage', handleUpdate)
      window.removeEventListener('focus', refreshMembership)
      window.removeEventListener('pageshow', refreshMembership)
    }
  }, [])

  const commitMembership = useCallback((nextMembership) => {
    if (!writeLocalJson(MEMBERSHIP_STORAGE_KEY, nextMembership)) {
      setStorageError(true)
      return false
    }
    setMembership(nextMembership)
    setStorageError(false)
    return true
  }, [])

  const redeemCode = useCallback((code) => {
    const result = redeemPartnerCode(membership, code)
    if (!result.membership) return result
    return commitMembership(result.membership) ? result : { error: 'Unable to save membership. Please check browser storage and try again.' }
  }, [commitMembership, membership])

  const activatePremium = useCallback((months) => {
    const nextMembership = startPremiumMembership(membership, months)
    if (!nextMembership) return { error: 'Choose one of the available demo durations.' }
    if (!commitMembership(nextMembership)) return { error: 'Unable to save membership. Please check browser storage and try again.' }
    return { membership: nextMembership }
  }, [commitMembership, membership])

  const value = useMemo(() => ({
    membership: membership ?? createDefaultMembership(),
    redeemCode,
    activatePremium,
    storageError,
  }), [membership, redeemCode, activatePremium, storageError])

  return <MembershipContext.Provider value={value}>{userId && children}</MembershipContext.Provider>
}
