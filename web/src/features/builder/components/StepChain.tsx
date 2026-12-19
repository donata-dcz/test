import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Switch } from '@/components/ui/Switch'
import { serviceIcon } from '@/features/services'
import type { CatalogService } from '@/features/services/types'
import type { StepNode } from '@/features/workflows/types'
import { cx } from '@/utils/cx'
import { CONDITION_ID, catalogItem, type BuilderErrors, type BuilderState, type Target } from '../builderState'
import styles from './Builder.module.css'

interface StepChainProps {
  state: BuilderState
  catalog: CatalogService[]
  errors: BuilderErrors
  onSelect: (id: string) => void
  onAdd: (target: Target) => void
  onMove: (id: string, direction: -1 | 1) => void
  onRemove: (id: string) => void
  onCondition: (on: boolean) => void
}

const filled = (params: Record<string, string>) => Object.values(params).filter((value) => value.trim())

export function StepChain({ state, catalog, errors, onSelect, onAdd, onMove, onRemove, onCondition }: StepChainProps) {
  const { t } = useTranslation()
  const titleOf = (service: string) => catalog.find((entry) => entry.name === service)?.title ?? service

  const prefix = <span className="visuallyHidden">{t('builder.chain.editPrefix')} </span>
  const alert = (invalid: boolean) =>
    invalid && (
      <>
        <Icon name="alert-triangle" size={20} className={styles.cardAlert} />
        <span className="visuallyHidden">, {t('builder.chain.errors')}</span>
      </>
    )

  const card = (step: StepNode, list: StepNode[] = [], index = 0) => {
    const item = catalogItem(catalog, step)
    const invalid = Boolean(errors[step.id])
    const values = filled(step.params)
    const name = item?.description ?? step.name
    const movable = step.id !== 'trigger'
    return (
      <li key={step.id} className={styles.step}>
        <div className={styles.cardRow}>
          <button
            type="button"
            className={cx(styles.card, invalid && styles.cardInvalid)}
            aria-pressed={state.selected === step.id}
            onClick={() => onSelect(step.id)}
          >
            <span className={styles.tile} aria-hidden="true">
              <Icon name={serviceIcon(step.service)} size={24} />
            </span>
            <span className={styles.cardText}>
              <span className={styles.cardLabel}>
                {prefix}
                {item?.description ?? step.name}
              </span>
              <span className={styles.cardService}>{titleOf(step.service)}</span>
              {values.length > 0 && <span className={styles.cardValues}>{values.join(' · ')}</span>}
            </span>
            {alert(invalid)}
          </button>
          {movable && (
            <span className={styles.cardActions}>
              <Button
                variant="ghost"
                iconOnly
                icon="chevron-up"
                title={t('builder.flow.up')}
                aria-label={`${t('builder.flow.up')} : ${name}`}
                disabled={index === 0}
                onClick={() => onMove(step.id, -1)}
              />
              <Button
                variant="ghost"
                iconOnly
                icon="chevron-down"
                title={t('builder.flow.down')}
                aria-label={`${t('builder.flow.down')} : ${name}`}
                disabled={index === list.length - 1}
                onClick={() => onMove(step.id, 1)}
              />
              <Button
                variant="ghost"
                danger
                iconOnly
                icon="trash"
                title={t('builder.inspector.delete')}
                aria-label={`${t('builder.inspector.delete')} : ${name}`}
                onClick={() => onRemove(step.id)}
              />
            </span>
          )}
        </div>
        <span className={styles.link} aria-hidden="true" />
      </li>
    )
  }

  const addButton = (target: Target) => (
    <li className={styles.step} key={`add-${target}`}>
      <button type="button" className={styles.add} onClick={() => onAdd(target)}>
        <Icon name="plus" size={18} />
        {t(`builder.chain.add.${target}`)}
      </button>
    </li>
  )

  const branch = (key: 'if_true' | 'if_false') => {
    const yes = key === 'if_true'
    return (
      <section className={styles.branch} aria-label={t(yes ? 'builder.chain.ifTrue' : 'builder.chain.ifFalse')}>
        <h3 className={cx(styles.branchHead, yes ? styles.branchYes : styles.branchNo)}>
          <Icon name={yes ? 'circle-check' : 'circle-x'} size={20} />
          {t(yes ? 'builder.chain.yes' : 'builder.chain.no')}
        </h3>
        <ol className={styles.group}>
          {(state.condition?.[key] ?? []).map((step, index, list) => card(step, list, index))}
          {addButton(key)}
        </ol>
      </section>
    )
  }

  const condition = state.condition
  const conditionInvalid = Boolean(errors[CONDITION_ID])

  return (
    <section className={styles.flow} aria-label={t('builder.chain.label')}>
      <h2 className={styles.groupWord}>{t('builder.chain.if')}</h2>
      <ol className={styles.group}>
        {state.trigger ? (
          card(state.trigger)
        ) : (
          <li className={styles.step}>
            <button type="button" className={cx(styles.card, styles.empty)} onClick={() => onAdd('main')}>
              <span className={styles.tile} aria-hidden="true">
                <Icon name="plus" size={24} />
              </span>
              <span className={styles.cardLabel}>{t('builder.catalog.chooseTrigger')}</span>
            </button>
          </li>
        )}
      </ol>
      {state.trigger && (
        <>
          <h2 className={styles.groupWord}>{t('builder.chain.then')}</h2>
          <ol className={styles.group}>
            {state.reactions.map((step, index, list) => card(step, list, index))}
            {addButton('main')}
            {condition && (
              <li className={styles.step}>
                <button
                  type="button"
                  className={cx(styles.card, conditionInvalid && styles.cardInvalid)}
                  aria-pressed={state.selected === CONDITION_ID}
                  onClick={() => onSelect(CONDITION_ID)}
                >
                  <span className={styles.tile} aria-hidden="true">
                    <Icon name="arrows-split-2" size={24} />
                  </span>
                  <span className={styles.cardText}>
                    <span className={styles.cardLabel}>
                      {prefix}
                      {t('builder.chain.condition')}
                    </span>
                    {condition.left && (
                      <span className={styles.cardValues}>
                        {`{{ ${condition.left} }} ${t(`builder.operators.${condition.operator}`)} ${condition.right}`}
                      </span>
                    )}
                  </span>
                  {alert(conditionInvalid)}
                </button>
              </li>
            )}
          </ol>
          <div className={styles.conditionToggle}>
            <Switch checked={Boolean(condition)} onChange={onCondition} label={t('builder.flow.conditionSwitch')} />
            <Icon name="arrows-split-2" size={18} />
            <span>{t('builder.flow.conditionLabel')}</span>
          </div>
          {condition && (
            <div className={styles.forkWrap}>
              <span className={styles.link} aria-hidden="true" />
              <div className={styles.fork}>
                {branch('if_true')}
                {branch('if_false')}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  )
}
