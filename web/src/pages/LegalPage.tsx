import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { CenteredLayout } from '@/components/layout/CenteredLayout'
import { LegalLinks } from '@/components/layout/LegalLinks'
import { LegalDocument } from '@/features/errors'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { NotFoundPage } from './NotFoundPage'

const DOCUMENTS = { privacy: 'legal.privacy', terms: 'legal.terms', notice: 'legal.notice' } as const

export function LegalPage() {
  const { t } = useTranslation()
  const { document = '' } = useParams()
  const key = Object.hasOwn(DOCUMENTS, document) ? DOCUMENTS[document as keyof typeof DOCUMENTS] : undefined
  useDocumentTitle(key ? t(key) : '')
  if (!key) return <NotFoundPage />
  return (
    <CenteredLayout wide plain footer={<LegalLinks />}>
      <LegalDocument title={t(key)} section={document as keyof typeof DOCUMENTS} />
    </CenteredLayout>
  )
}
