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
  /** Open the picker to add a reaction in this list. */
  onAdd: (target: Target) => void
  onAddCondition: () => void
  /** Open the picker to choose the trigger. */
  onChooseTrigger: () => void
}

type Kind = 'trigger' | 'reaction' | 'condition'

const summaryOf = (params: Record<string, string>) => Object.values(params).filter((value) => value.trim())

/** The word that opens a block: If, Then, or Condition. */
function Label({ kind, id }: { kind: Kind; id: string }) {
  const { t } = useTranslation()
  return (
    <span className={styles.kindRow}>
      <span className={styles.kindBadge} data-kind={kind}>
        {t(`builder.chain.kind.${kind}`)}
      </span>
      <code className={styles.stepId}>{id}</code>
    </span>
  )
}

function Summary({ values }: { values: string[] }) {
  if (values.length === 0) return null
  return (
    <span className={styles.stepSummary}>
      {values.slice(0, 3).map((value, index) => (
        <span key={`${index}-${value}`} className={styles.summaryChip}>
          {value}
        </span>
      ))}
      {values.length > 3 && <span className={styles.summaryMore}>+{values.length - 3}</span>}
    </span>
  )
}

export function StepChain({
  state,
  catalog,
  errors,
  onSelect,
  onAdd,
  onAddCondition,
  onChooseTrigger,
}: StepChainProps) {
  const { t } = useTranslation()

  const titleOf = (service: string) => catalog.find((entry) => entry.name === service)?.title ?? service

  const card = (step: StepNode) => {
    const item = catalogItem(catalog, step)
    const invalid = Boolean(errors[step.id])
    const isTrigger = step.id === 'trigger'
    return (
      <li key={step.id} className={styles.chainItem}>
        <button
          type="button"
          className={cx(styles.stepCard, state.selected === step.id && styles.selected, invalid && styles.invalidCard)}
          data-kind={isTrigger ? 'trigger' : 'reaction'}
          aria-pressed={state.selected === step.id}
          onClick={() => onSelect(step.id)}
        >
          <span className="visuallyHidden">{t('builder.chain.editPrefix')} </span>
          <Label kind={isTrigger ? 'trigger' : 'reaction'} id={step.id} />
          <span className={styles.stepHead}>
            <span className={styles.stepIcon} title={titleOf(step.service)}>
              <Icon name={serviceIcon(step.service)} size={22} />
            </span>
            <span className={styles.stepName}>
              <span className={styles.stepAction}>{item?.description ?? step.name}</span>
              <span className={styles.stepService}>{titleOf(step.service)}</span>
            </span>
            {invalid && <Icon name="alert-triangle" size={18} className={styles.stepAlert} />}
          </span>
          <Summary values={summaryOf(step.params)} />
          {invalid && <span className="visuallyHidden">, {t('builder.chain.errors')}</span>}
        </button>
      </li>
    )
  }

  const addButton = (target: Target) => (
    <li className={styles.chainItem} key={`add-${target}`}>
      <button type="button" className={styles.addHere} onClick={() => onAdd(target)}>
        <Icon name="plus" size={18} />
        {t('builder.chain.addReaction')}
      </button>
    </li>
  )

  const branch = (key: 'if_true' | 'if_false') => (
    <section className={styles.branch} aria-labelledby={`branch-${key}`}>
      <h3 id={`branch-${key}`} className={cx(styles.branchLabel, key === 'if_true' && styles.branchTrue)}>
        <span className={styles.branchDot} aria-hidden="true" />
        {key === 'if_true' ? t('builder.chain.ifTrue') : t('builder.chain.ifFalse')}
      </h3>
      <ol className={styles.chain}>
        {(state.condition?.[key] ?? []).map((step) => card(step))}
        {addButton(key)}
      </ol>
      <p className={styles.branchEnd}>{t('builder.chain.branchEnd')}</p>
    </section>
  )

  if (!state.trigger) {
    return (
      <div className={styles.chainColumn}>
        <button type="button" className={styles.emptyBlock} onClick={onChooseTrigger}>
          <span className={styles.kindBadge} data-kind="trigger">
            {t('builder.chain.kind.trigger')}
          </span>
          <span className={styles.emptyTile} aria-hidden="true">
            <Icon name="plus" size={26} />
          </span>
          <span className={styles.emptyTitle}>{t('builder.chain.chooseTrigger')}</span>
        </button>
      </div>
    )
  }

  const condition = state.condition
  const conditionInvalid = Boolean(errors[CONDITION_ID])

  return (
    <section className={styles.chainColumn} aria-labelledby="chain-title">
      <h2 id="chain-title" className="visuallyHidden">
        {t('builder.chain.label')}
      </h2>
      <ol className={styles.chain}>
        {card(state.trigger)}
        {state.reactions.map((step) => card(step))}
        {addButton('main')}
        {condition ? (
          <li className={styles.chainItem}>
            <button
              type="button"
              className={cx(
                styles.stepCard,
                state.selected === CONDITION_ID && styles.selected,
                conditionInvalid && styles.invalidCard,
              )}
              aria-pressed={state.selected === CONDITION_ID}
              onClick={() => onSelect(CONDITION_ID)}
              data-kind="condition"
            >
              <span className="visuallyHidden">{t('builder.chain.editPrefix')} </span>
              <Label kind="condition" id={condition.id} />
              <span className={styles.stepHead}>
                <span className={styles.stepIcon}>
                  <Icon name="arrows-split-2" size={22} />
                </span>
                <span className={styles.stepName}>
                  <span className={styles.stepAction}>{t('builder.catalog.condition')}</span>
                </span>
                {conditionInvalid && <Icon name="alert-triangle" size={18} className={styles.stepAlert} />}
              </span>
              {condition.left && (
                <span className={styles.stepSummary}>
                  <code className={styles.summaryChip}>{`{{ ${condition.left} }}`}</code>
                  <span className={styles.summaryMore}>{t(`builder.operators.${condition.operator}`)}</span>
                  {condition.right && <span className={styles.summaryChip}>{condition.right}</span>}
                </span>
              )}
              {conditionInvalid && <span className="visuallyHidden">, {t('builder.chain.errors')}</span>}
            </button>
          </li>
        ) : (
          <li className={styles.chainItem}>
            <button type="button" className={styles.addHere} onClick={onAddCondition}>
              <Icon name="arrows-split-2" size={18} />
              {t('builder.chain.addCondition')}
            </button>
          </li>
        )}
      </ol>
      {condition && (
        <div className={styles.branches}>
          {branch('if_true')}
          {branch('if_false')}
        </div>
      )}
    </section>
  )
}
