import type { SharedCandidateSyncState } from '@sourcing/candidate-domain/workspace'
import { candidateSyncText, needsSharedCandidateRetry, sharedCandidateRetryLabel } from './sharedCandidatePolling'

export default function SharedCandidateSyncBar({ sync, onSync }: { sync: SharedCandidateSyncState; onSync: () => void }) {
  return (
    <div className="candidate-sync-status" role="status">
      <span>{candidateSyncText(sync)}</span>
      {needsSharedCandidateRetry(sync) && (
        <button type="button" onClick={onSync}>{sharedCandidateRetryLabel(sync)}</button>
      )}
    </div>
  )
}
