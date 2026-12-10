import { useParams } from 'react-router'
import { RunDetailView } from '@/features/history'

export function RunDetailPage() {
  const { id = '' } = useParams()
  return <RunDetailView runId={id} />
}
