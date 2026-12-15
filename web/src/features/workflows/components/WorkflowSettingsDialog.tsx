import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Notice } from '@/components/ui/Notice'
import { TextArea, TextField } from '@/components/ui/TextField'
import { workflowsApi } from '@/api/workflows'
import type { Workflow } from '../types'
import styles from './WorkflowsView.module.css'

interface Props {
  workflow: Workflow
  onClose: () => void
  onDelete: () => void
  onSaved: (workflow: Workflow) => void
}

export function WorkflowSettingsDialog({ workflow, onClose, onDelete, onSaved }: Props) {
  const { t } = useTranslation()
  const formId = useId()
  const [name, setName] = useState(workflow.name)
  const [description, setDescription] = useState(workflow.description)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !name.trim()) return
    setPending(true)
    setFailed(false)
    const { trigger, reactions, condition } = workflow
    try {
      onSaved(await workflowsApi.update(workflow.id, { name: name.trim(), description, trigger, reactions, condition }))
    } catch {
      setFailed(true)
      setPending(false)
    }
  }

  return (
    <Dialog
      open
      icon="settings"
      title={t('workflows.settingsTitle')}
      onClose={() => {
        if (!pending) onClose()
      }}
      actions={
        <>
          <Button variant="secondary" disabled={pending} onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={formId} loading={pending} disabled={!name.trim()}>
            {t('builder.save')}
          </Button>
        </>
      }
    >
      <form className={styles.settingsForm} id={formId} onSubmit={(event) => void save(event)}>
        <TextField
          label={t('builder.info.name')}
          required
          maxLength={100}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <TextArea
          label={t('builder.info.description')}
          maxLength={500}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        {failed && (
          <Notice tone="danger" live="assertive">
            {t('builder.saveError')}
          </Notice>
        )}
      </form>
      <Button variant="secondary" danger icon="trash" disabled={pending} onClick={onDelete}>
        {t('workflows.delete.confirm')}
      </Button>
    </Dialog>
  )
}
