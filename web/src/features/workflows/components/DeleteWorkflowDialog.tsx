import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Notice } from '@/components/ui/Notice'
import { workflowsApi } from '@/api/workflows'
import type { Workflow } from '../types'

interface DeleteWorkflowDialogProps {
  workflow: Workflow | null
  onClose: () => void
  onDeleted: (workflow: Workflow) => void
}

export function DeleteWorkflowDialog({ workflow, onClose, onDeleted }: DeleteWorkflowDialogProps) {
  const { t } = useTranslation()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function confirm() {
    if (!workflow) return
    setPending(true)
    setFailed(false)
    try {
      await workflowsApi.remove(workflow.id)
      onDeleted(workflow)
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog
      open={workflow !== null}
      onClose={onClose}
      title={t('workflows.delete.title', { name: workflow?.name ?? '' })}
      icon="trash"
      tone="danger"
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button danger icon="trash" loading={pending} onClick={() => void confirm()}>
            {t('workflows.delete.confirm')}
          </Button>
        </>
      }
    >
      <p>{t('workflows.delete.text')}</p>
      {failed && (
        <Notice tone="danger" live="assertive">
          {t('workflows.delete.error')}
        </Notice>
      )}
    </Dialog>
  )
}
