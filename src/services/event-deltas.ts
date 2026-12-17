import { useEffect, useRef } from 'react'
import { ApiEvent } from '../api/client'
import { onSocket, watchEvent } from './socket'

export function patchApiEvent(event: ApiEvent, patch: { eventId?: string; participantCount?: number; status?: string } | null | undefined): ApiEvent {
  if (!patch || event.id !== patch.eventId) return event
  return {
    ...event,
    ...(typeof patch.participantCount === 'number' ? { confirmedParticipantCount: patch.participantCount } : {}),
    ...(patch.status ? { status: { ...event.status, enum: patch.status } } : {}),
  }
}

export function useEventDeltas(ids: string[], patch: (value: any) => void) {
  const patchRef = useRef(patch)
  patchRef.current = patch
  const key = [...new Set(ids)].sort().slice(0, 500).join(',')
  useEffect(() => {
    const releases = key.split(',').filter(Boolean).map(watchEvent)
    const forward = (value: unknown) => patchRef.current(value)
    const cleanups = ['event:summary', 'event:participant_count_changed', 'event:started', 'event:cancelled', 'event:ended', 'event:updated'].map(name => onSocket(name, forward))
    return () => { releases.forEach(release => release()); cleanups.forEach(cleanup => cleanup()) }
  }, [key])
}
