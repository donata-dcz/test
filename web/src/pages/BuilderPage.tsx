import { useParams } from 'react-router'
import { BuilderView } from '@/features/builder'

export function BuilderPage() {
  const { id } = useParams()
  return <BuilderView key={id ?? 'new'} workflowId={id} />
}
