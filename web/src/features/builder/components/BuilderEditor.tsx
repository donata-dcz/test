import { useEffect, useReducer, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useBlocker, useNavigate } from 'react-router'
import { validationErrors } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Icon } from '@/components/ui/Icon'
import { cx } from '@/utils/cx'
import { Notice } from '@/components/ui/Notice'
import { StatusBadge } from '@/components/ui/StatusBadge'
import type { CatalogService } from '@/features/services/types'
import { workflowsApi } from '@/api/workflows'
import type { Workflow } from '@/features/workflows/types'
import { MEDIA, useMediaQuery } from '@/hooks/useMediaQuery'
import {
  CONDITION_ID,
  builderReducer,
  initialState,
  serverErrors,
  stepsOf,
  toDefinition,
  validateBuilder,
  type BuilderErrors,
} from '../builderState'
import { ConditionInspector, StepInspector } from './Inspector'
import { StepPicker } from './StepPicker'
import { TextField } from '@/components/ui/TextField'
import { StepChain } from './StepChain'
import styles from './Builder.module.css'

const SESSION_ENDED = ['/login', '/session-expired']

interface BuilderEditorProps {
  workflow?: Workflow
  catalog: CatalogService[]
  usable: CatalogService[]
}

export function BuilderEditor({ workflow, catalog, usable }: BuilderEditorProps) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const wide = useMediaQuery(MEDIA.wide)
  const [state, dispatch] = useReducer(builderReducer, workflow, initialState)
  const [errors, setErrors] = useState<BuilderErrors>({})
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [picking, setPicking] = useState(false)

  const justSaved = useRef(false)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      state.dirty &&
      !justSaved.current &&
      currentLocation.pathname !== nextLocation.pathname &&
      !SESSION_ENDED.includes(nextLocation.pathname),
  )
  useEffect(() => {
    if (!state.dirty) return
    justSaved.current = false
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [state.dirty])

  const clearError = (id: string, field: string) =>
    setErrors((current) => {
      if (!current[id]?.[field]) return current
      const { [field]: _removed, ...rest } = current[id]
      return { ...current, [id]: rest }
    })

  const selectFirstError = (found: BuilderErrors) => {
    const order = ['info', ...stepsOf(state).map((step) => step.id), CONDITION_ID]
    const first = order.find((id) => found[id] && Object.keys(found[id]).length)
    if (first === 'info') dispatch({ type: 'select', id: null })
    else if (first) dispatch({ type: 'select', id: first })
  }

  async function save() {
    if (saving) return
    setNotice(null)
    const definition = toDefinition(state)
    if (!definition) return setNotice({ tone: 'danger', text: t('builder.needTrigger') })
    if (stepsOf(state).length < 2) return setNotice({ tone: 'danger', text: t('builder.needReaction') })
    const found = validateBuilder(state, catalog, {
      required: t('builder.inspector.required'),
      unknownKey: (key) => t('builder.inspector.unknownKey', { key }),
    })
    setErrors(found)
    if (Object.keys(found).length) {
      selectFirstError(found)
      return setNotice({ tone: 'danger', text: t('builder.invalid') })
    }
    setSaving(true)
    try {
      const saved = workflow
        ? await workflowsApi.update(workflow.id, definition)
        : await workflowsApi.create(definition)
      justSaved.current = true
      if (!workflow) {
        void navigate('/workflows', { replace: true, state: { created: saved.name } })
        return
      }
      dispatch({ type: 'saved' })
      setSavedAt(new Date().toISOString())
      setNotice({ tone: 'success', text: t('builder.saved') })
    } catch (error) {
      const details = validationErrors(error)
      if (details.length) {
        const fromServer = serverErrors(state, details)
        setErrors(fromServer)
        selectFirstError(fromServer)
        setNotice({ tone: 'danger', text: t('builder.invalidServer') })
      } else setNotice({ tone: 'danger', text: t('builder.saveError') })
    } finally {
      setSaving(false)
    }
  }

  const selectedStep = stepsOf(state).find((step) => step.id === state.selected)
  const close = () => dispatch({ type: 'select', id: null })
  const inspector = (withClose: boolean) =>
    selectedStep ? (
      <StepInspector
        key={selectedStep.id}
        state={state}
        step={selectedStep}
        catalog={catalog}
        errors={errors[selectedStep.id]}
        onParam={(field, value) => {
          dispatch({ type: 'param', id: selectedStep.id, field, value })
          clearError(selectedStep.id, field)
        }}
        onMissing={(value) => dispatch({ type: 'onMissing', id: selectedStep.id, value })}
        onRemove={() =>
          dispatch(selectedStep.id === 'trigger' ? { type: 'removeTrigger' } : { type: 'remove', id: selectedStep.id })
        }
        onClose={withClose ? close : undefined}
      />
    ) : state.selected === CONDITION_ID ? (
      <ConditionInspector
        state={state}
        catalog={catalog}
        errors={errors[CONDITION_ID]}
        onField={(field, value) => {
          dispatch({ type: 'conditionField', field, value })
          clearError(CONDITION_ID, field)
        }}
        onRemove={() => dispatch({ type: 'remove', id: CONDITION_ID })}
        onClose={withClose ? close : undefined}
      />
    ) : null
  const panel = inspector(true)
  const time = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
  const checks = [
    { key: 'trigger', done: Boolean(state.trigger) },
    {
      key: 'reaction',
      done:
        state.reactions.length +
          (state.condition ? state.condition.if_true.length + state.condition.if_false.length : 0) >
        0,
    },
    { key: 'name', done: Boolean(state.name.trim()) },
  ]
  const status = state.dirty ? (
    <StatusBadge tone="warning" label={t('builder.unsaved')} />
  ) : savedAt ? (
    <span className={styles.saved}>
      <Icon name="check" size={16} />
      {t('builder.savedAt', { time: time(savedAt) })}
    </span>
  ) : workflow ? null : (
    <StatusBadge tone="neutral" label={t('builder.draft')} />
  )
  return (
    <div className={styles.builder}>
      <header className={styles.header}>
        <Link to="/workflows" className={styles.backLink} aria-label={t('nav.workflows')} title={t('nav.workflows')}>
          <Icon name="arrow-left" size={18} />
        </Link>
        <h1 className={styles.title}>{state.name.trim() || workflow?.name || t('builder.newTitle')}</h1>
        <span className={styles.headerStatus} aria-live="polite">
          {status}
        </span>
      </header>
      <div className={styles.notice} data-open={Boolean(notice)} aria-live="assertive">
        <div>{notice && <Notice tone={notice.tone}>{notice.text}</Notice>}</div>
      </div>
      <div className={styles.columns} data-panel={wide && Boolean(panel)}>
        <div className={styles.center}>
          <StepChain
            state={state}
            catalog={catalog}
            errors={errors}
            onSelect={(id) => dispatch({ type: 'select', id })}
            onAdd={(target) => {
              dispatch({ type: 'target', target })
              setPicking(true)
            }}
            onMove={(id, direction) => dispatch({ type: 'move', id, direction })}
            onRemove={(id) => dispatch({ type: 'remove', id })}
            onCondition={(on) => {
              if (on) dispatch({ type: 'addCondition' })
              else dispatch({ type: 'remove', id: CONDITION_ID })
            }}
          />
          <div className={styles.footer}>
            <div className={styles.footerFields}>
              <TextField
                label={t('builder.info.name')}
                name="name"
                required
                value={state.name}
                placeholder={t('builder.info.namePlaceholder')}
                error={errors.info?.name}
                onChange={(event) => {
                  dispatch({ type: 'info', field: 'name', value: event.target.value })
                  clearError('info', 'name')
                }}
              />
              <TextField
                label={t('builder.info.description')}
                name="description"
                value={state.description}
                placeholder={t('builder.info.descriptionPlaceholder')}
                onChange={(event) => dispatch({ type: 'info', field: 'description', value: event.target.value })}
              />
            </div>
            <ul className={styles.checks} aria-label={t('builder.footer.checks')}>
              {checks.map((check) => (
                <li key={check.key} className={cx(styles.check, check.done && styles.checkDone)}>
                  <Icon name={check.done ? 'circle-check' : 'circle'} size={16} />
                  {t(`builder.footer.${check.key}`)}
                </li>
              ))}
            </ul>
            <Button icon="check" loading={saving} onClick={() => void save()}>
              {t('builder.save')}
            </Button>
          </div>
        </div>
        {wide && panel && (
          <aside className={styles.inspector} aria-labelledby="inspector-title">
            {panel}
          </aside>
        )}
      </div>
      <StepPicker
        open={picking}
        mode={state.trigger ? 'reaction' : 'trigger'}
        services={usable}
        catalog={catalog}
        canAddCondition={!state.condition}
        onClose={() => setPicking(false)}
        onPick={(service, item) => {
          setNotice(null)
          setPicking(false)
          dispatch(
            state.trigger
              ? { type: 'addReaction', service: service.name, item: item.name }
              : { type: 'setTrigger', service: service.name, item: item.name },
          )
        }}
        onAddCondition={() => {
          setPicking(false)
          dispatch({ type: 'addCondition' })
        }}
      />
      {!wide && (
        <>
          <Dialog
            open={Boolean(state.selected)}
            onClose={close}
            title={t('builder.inspector.label')}
            actions={<Button onClick={close}>{t('common.close')}</Button>}
          >
            {inspector(false)}
          </Dialog>
        </>
      )}
      <Dialog
        open={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        title={t('builder.leave.title')}
        icon="alert-triangle"
        tone="danger"
        actions={
          <>
            <Button variant="secondary" onClick={() => blocker.reset?.()}>
              {t('builder.leave.stay')}
            </Button>
            <Button danger onClick={() => blocker.proceed?.()}>
              {t('builder.leave.confirm')}
            </Button>
          </>
        }
      >
        <p>{t('builder.leave.text')}</p>
      </Dialog>
    </div>
  )
}
