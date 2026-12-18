import { useTranslation } from 'react-i18next'
import { Icon } from '@/components/ui/Icon'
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
}

const filled = (params: Record<string, string>) => Object.values(params).filter((value) => value.trim())

export function StepChain({ state, catalog, errors, onSelect, onAdd }: StepChainProps) {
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

  const card = (step: StepNode) => {
    const item = catalogItem(catalog, step)
    const invalid = Boolean(errors[step.id])
    const values = filled(step.params)
    return (
      <li key={step.id} className={styles.step}>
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
          {(state.condition?.[key] ?? []).map(card)}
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
            {state.reactions.map(card)}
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
