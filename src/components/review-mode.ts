'use client'

import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange)
  return () => window.removeEventListener('popstate', onChange)
}
const snapshot = () =>
  new URLSearchParams(window.location.search).get('review') === '1'
const serverSnapshot = () => false

export function useReviewMode() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot)
}
