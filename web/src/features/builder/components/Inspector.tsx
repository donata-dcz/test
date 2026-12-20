import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Icon, type IconName } from '@/components/ui/Icon'
import { Select, TextArea, TextField } from '@/components/ui/TextField'
import { serviceIcon } from '@/features/services'
import type { CatalogService } from '@/features/services/types'
import { CONDITION_OPERATORS, type OnMissing, type StepNode } from '@/features/workflows/types'
import { availableKeys, catalogItem, type BuilderState, type KeyGroup } from '../builderState'
import styles from './Builder.module.css'

const ON_MISSING: OnMissing[] = ['fail', 'skip', 'empty']

interface InspectorHeaderProps {
  icon: IconName
  meta: string
  title: string
  onClose?: () => void
}

function InspectorHeader({ icon, meta, title, onClose }: InspectorHeaderProps) {
  const { t } = useTranslation()
  return (
    <header className={styles.inspectorHeader}>
      <span className={styles.stepIcon}>
        <Icon name={icon} size={20} />
      </span>
      <span className={styles.stepTitles}>
        <span className={styles.stepMeta}>{meta}</span>
        <h2 id="inspector-title" className={styles.inspectorTitle}>
          {title}
        </h2>
      </span>
      {onClose && (
        <Button variant="ghost" icon="x" iconOnly aria-label={t('builder.inspector.close')} onClick={onClose} />
      )}
    </header>
  )
}

function groupLabel(group: KeyGroup, catalog: CatalogService[], fromTrigger: (service: string) => string): string {
  const service = catalog.find((entry) => entry.name === group.step.service)?.title ?? group.step.service
  if (group.step.id === 'trigger') return fromTrigger(service)
  return `${group.step.id}, ${catalogItem(catalog, group.step)?.description ?? group.step.name}`
}

const humanize = (name: string) => {
  const text = name.replace(/_/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function keyLabel(group: KeyGroup, key: string, catalog: CatalogService[]) {
  const name = key.slice(group.step.id.length + 1)
  const output = catalogItem(catalog, group.step)?.outputs.find((item) => item.name === name)
  return output?.description || humanize(name)
}

function KeysBox({
  groups,
  catalog,
  onInsert,
}: {
  groups: KeyGroup[]
  catalog: CatalogService[]
  onInsert?: (key: string) => void
}) {
  const { t } = useTranslation()
  return (
    <section className={styles.keys} aria-labelledby="keys-title">
      <h3 id="keys-title" className={styles.keysTitle}>
        {t('builder.inspector.keys')}
      </h3>
      {groups.length === 0 && <p className={styles.keysText}>{t('builder.inspector.keysNone')}</p>}
      {groups.map((group) => (
        <div key={group.step.id} className={styles.keyGroup}>
          <p className={styles.keysText}>
            {groupLabel(group, catalog, (service) => t('builder.inspector.fromTrigger', { service }))}
          </p>
          <ul className={styles.keyList}>
            {group.keys.map((key) => (
              <li key={key}>
                {onInsert ? (
                  <button
                    type="button"
                    className={styles.keyChip}
                    aria-label={`${t('builder.inspector.insert')} ${key}`}
                    onClick={() => onInsert(key)}
                  >
                    {keyLabel(group, key, catalog)}
                  </button>
                ) : (
                  <span className={styles.keyChip}>{keyLabel(group, key, catalog)}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}

interface StepInspectorProps {
  state: BuilderState
  step: StepNode
  catalog: CatalogService[]
  errors: Record<string, string> | undefined
  onParam: (field: string, value: string) => void
  onMissing: (value: OnMissing) => void
  onRemove: () => void
  onClose?: () => void
}

export function StepInspector({
  state,
  step,
  catalog,
  errors,
  onParam,
  onMissing,
  onRemove,
  onClose,
}: StepInspectorProps) {
  const { t } = useTranslation()
  const fieldRefs = useRef<Record<string, HTMLInputElement | HTMLTextAreaElement | null>>({})
  const [lastField, setLastField] = useState<string | null>(null)
  const item = catalogItem(catalog, step)
  const service = catalog.find((entry) => entry.name === step.service)
  const isTrigger = step.id === 'trigger'
  const groups = availableKeys(state, step.id, catalog)
  const fields = item?.fields ?? []
  const textFields = fields.filter((field) => field.type !== 'select')

  function insert(key: string) {
    const name = lastField ?? textFields[0]?.name
    if (!name) return
    const element = fieldRefs.current[name]
    const value = step.params[name] ?? ''
    const start = element?.selectionStart ?? value.length
    const end = element?.selectionEnd ?? value.length
    const token = `{{ ${key} }}`
    onParam(name, value.slice(0, start) + token + value.slice(end))
    requestAnimationFrame(() => {
      element?.focus()
      element?.setSelectionRange(start + token.length, start + token.length)
    })
  }

  return (
    <div className={styles.inspectorBody}>
      <InspectorHeader
        icon={serviceIcon(step.service)}
        meta={t(isTrigger ? 'builder.inspector.triggerOf' : 'builder.inspector.reactionOf', {
          service: service?.title ?? step.service,
        })}
        title={item?.description ?? step.name}
        onClose={onClose}
      />
      {fields.map((field) => {
        const common = {
          label: field.label,
          name: field.name,
          required: field.required,
          error: errors?.[field.name],
        }
        if (field.type === 'select')
          return (
            <Select
              key={field.name}
              {...common}
              value={step.params[field.name] ?? ''}
              placeholder=""
              options={field.options ?? []}
              onChange={(value) => onParam(field.name, value)}
            />
          )
        const textProps = {
          ...common,
          value: step.params[field.name] ?? '',
          placeholder:
            step.service === 'timer' && field.name === 'hour' ? t('builder.inspector.timerHour') : field.placeholder,
          onFocus: () => setLastField(field.name),
        }
        return field.type === 'textarea' ? (
          <TextArea
            key={field.name}
            {...textProps}
            ref={(element) => {
              fieldRefs.current[field.name] = element
            }}
            onChange={(event) => onParam(field.name, event.target.value)}
          />
        ) : (
          <TextField
            key={field.name}
            {...textProps}
            inputMode={field.type === 'number' ? 'numeric' : undefined}
            ref={(element) => {
              fieldRefs.current[field.name] = element
            }}
            onChange={(event) => onParam(field.name, event.target.value)}
          />
        )
      })}
      {groups.length > 0 && textFields.length > 0 && <KeysBox groups={groups} catalog={catalog} onInsert={insert} />}
      {!isTrigger && groups.length > 0 && (
        <Select
          label={t('builder.inspector.onMissing')}
          value={step.on_missing}
          options={ON_MISSING.map((value) => ({ value, label: t(`builder.inspector.onMissingOptions.${value}`) }))}
          onChange={(value) => onMissing(value as OnMissing)}
        />
      )}
      <div className={styles.inspectorFooter}>
        <Button variant="ghost" danger icon={isTrigger ? 'refresh' : 'trash'} onClick={onRemove}>
          {isTrigger ? t('builder.inspector.changeTrigger') : t('builder.inspector.delete')}
        </Button>
      </div>
    </div>
  )
}

interface ConditionInspectorProps {
  state: BuilderState
  catalog: CatalogService[]
  errors: Record<string, string> | undefined
  onField: (field: 'left' | 'operator' | 'right', value: string) => void
  onRemove: () => void
  onClose?: () => void
}

export function ConditionInspector({ state, catalog, errors, onField, onRemove, onClose }: ConditionInspectorProps) {
  const { t } = useTranslation()
  const [confirming, setConfirming] = useState(false)
  const condition = state.condition
  if (!condition) return null
  const groups = availableKeys(state, condition.id, catalog)
  const branchSteps = condition.if_true.length + condition.if_false.length
  return (
    <div className={styles.inspectorBody}>
      <InspectorHeader
        icon="arrows-split-2"
        meta={t('builder.chain.condition')}
        title={t('builder.inspector.conditionTitle')}
        onClose={onClose}
      />
      <Select
        label={t('builder.inspector.conditionLeft')}
        required
        value={condition.left}
        placeholder={t('builder.inspector.conditionLeftPlaceholder')}
        options={groups.flatMap((group) =>
          group.keys.map((key) => ({ value: key, label: keyLabel(group, key, catalog) })),
        )}
        error={errors?.left}
        onChange={(value) => onField('left', value)}
      />
      <Select
        label={t('builder.inspector.conditionOperator')}
        value={condition.operator}
        options={CONDITION_OPERATORS.map((value) => ({ value, label: t(`builder.operators.${value}`) }))}
        onChange={(value) => onField('operator', value)}
      />
      <TextField
        label={t('builder.inspector.conditionRight')}
        required
        value={condition.right}
        error={errors?.right}
        onChange={(event) => onField('right', event.target.value)}
      />
      <div className={styles.inspectorFooter}>
        <Button variant="ghost" danger icon="trash" onClick={() => (branchSteps ? setConfirming(true) : onRemove())}>
          {t('builder.inspector.deleteCondition')}
        </Button>
      </div>
      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        icon="trash"
        tone="danger"
        title={t('builder.inspector.deleteConditionTitle')}
        actions={
          <>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              danger
              onClick={() => {
                setConfirming(false)
                onRemove()
              }}
            >
              {t('builder.inspector.deleteCondition')}
            </Button>
          </>
        }
      >
        <p>{t('builder.inspector.deleteConditionText', { count: branchSteps })}</p>
      </Dialog>
    </div>
  )
}
