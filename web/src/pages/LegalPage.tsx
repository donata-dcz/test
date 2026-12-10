import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { CenteredLayout } from '@/components/layout/CenteredLayout'
import { LegalDocument } from '@/features/errors'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { NotFoundPage } from './NotFoundPage'

const DOCUMENTS = { privacy: 'legal.privacy', terms: 'legal.terms', notice: 'legal.notice' } as const

export function LegalPage() {
  const { t } = useTranslation()
  const { document = '' } = useParams()
  const key = DOCUMENTS[document as keyof typeof DOCUMENTS]
  useDocumentTitle(key ? t(key) : '')
  if (!key) return <NotFoundPage />
  return (
    <CenteredLayout>
      <LegalDocument title={t(key)} />
    </CenteredLayout>
  )
}
