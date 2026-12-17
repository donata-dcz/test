import { useTranslation } from 'react-i18next'
import { Icon } from '@/components/ui/Icon'
import { serviceIcon } from '@/features/services'
import type { CatalogService } from '@/features/services/types'
import type { StepNode } from '@/features/workflows/types'
import { cx } from '@/utils/cx'
import {
  CONDITION_ID,
  catalogItem,
  type BuilderErrors,
  type BuilderState,
  type Target,
} from '../builderState'
import styles from './Builder.module.css'

interface StepChainProps {
  state: BuilderState
  catalog: CatalogService[]
  errors: BuilderErrors
  onSelect: (id: string) => void
  onTarget: (target: Target) => void
}

const summaryOf = (params: Record<string, string>) =>
  Object.values(params).filter((value) => value.trim())

type Kind = 'trigger' | 'reaction' | 'condition'

function KindBadge({
  kind,
  id,
  number,
  service,
}: {
  kind: Kind
  id: string
  number: number
  service?: string
}) {
  const { t } = useTranslation()

  return (
    <span className={styles.kindRow}>
      <span className={styles.kindBadge} data-kind={kind}>
        <span className={styles.kindNumber}>{number}</span>
        {t(`builder.chain.kind.${kind}`)}
      </span>
      {service && <span className={styles.stepService}>{service}</span>}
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
      {values.length > 3 && (
        <span className={styles.summaryMore}>+{values.length - 3}</span>
      )}
    </span>
  )
}

export function StepChain({
  state,
  catalog,
  errors,
  onSelect,
  onTarget,
}: StepChainProps) {
  const { t } = useTranslation()

  const titleOf = (service: string) =>
    catalog.find((entry) => entry.name === service)?.title ?? service

  const conditionNumber = state.reactions.length + 2

  const card = (step: StepNode, number: number) => {
    const item = catalogItem(catalog, step)
    const name = item?.description ?? step.name
    const invalid = Boolean(errors[step.id])
    const summary = summaryOf(step.params)
    const isTrigger = step.id === 'trigger'

    return (
      <li key={step.id} className={styles.chainItem}>
        <button
          type="button"
          className={cx(
            styles.stepCard,
            state.selected === step.id && styles.selected,
            invalid && styles.invalidCard,
          )}
          data-kind={isTrigger ? 'trigger' : 'reaction'}
          aria-pressed={state.selected === step.id}
          onClick={() => onSelect(step.id)}
        >
          <span className="visuallyHidden">
            {t('builder.chain.editPrefix')}{' '}
          </span>

          <KindBadge
            kind={isTrigger ? 'trigger' : 'reaction'}
            id={step.id}
            number={number}
            service={titleOf(step.service)}
          />

          <span className={styles.stepHead}>
            <span className={styles.stepIcon}>
              <Icon name={serviceIcon(step.service)} size={20} />
            </span>
            <span className={styles.stepName}>{name}</span>
            {invalid && (
              <Icon
                name="alert-triangle"
                size={18}
                className={styles.stepAlert}
              />
            )}
          </span>

          <Summary values={summary} />

          {invalid && (
            <span className="visuallyHidden">
              , {t('builder.chain.errors')}
            </span>
          )}
        </button>
      </li>
    )
  }

  const addHere = (target: Target) => (
    <li className={styles.chainItem} key={`add-${target}`}>
      <button
        type="button"
        className={cx(
          styles.addHere,
          state.target === target && styles.addHereActive,
        )}
        aria-pressed={state.target === target}
        onClick={() => onTarget(target)}
      >
        <Icon name="plus" size={17} />
        {state.target === target
          ? t('builder.chain.addHereSelected')
          : t('builder.chain.addHere')}
      </button>
    </li>
  )

  const branch = (key: 'if_true' | 'if_false') => {
    const steps = state.condition?.[key] ?? []

    return (
      <section
        className={styles.branch}
        aria-labelledby={`branch-${key}`}
      >
        <h3
          id={`branch-${key}`}
          className={cx(
            styles.branchLabel,
            key === 'if_true' && styles.branchTrue,
          )}
        >
          <span className={styles.branchDot} aria-hidden="true" />
          {key === 'if_true'
            ? t('builder.chain.ifTrue')
            : t('builder.chain.ifFalse')}
        </h3>

        <ol className={styles.chain}>
          {steps.map((step, index) =>
            card(step, conditionNumber + 1 + index),
          )}
          {addHere(key)}
        </ol>

        <p className={styles.branchEnd}>
          {t('builder.chain.branchEnd')}
        </p>
      </section>
    )
  }

  if (!state.trigger) {
    return (
      <div className={styles.chainColumn}>
        <div className={styles.placeholder}>
          <span className={styles.placeholderIcon} aria-hidden="true">
            <Icon name="bolt" size={22} />
          </span>
          <h2 className={styles.placeholderTitle}>
            {t('builder.chain.chooseTitle')}
          </h2>
          <p>{t('builder.chain.chooseText')}</p>
        </div>
      </div>
    )
  }

  const condition = state.condition
  const conditionInvalid = Boolean(errors[CONDITION_ID])

  return (
    <section
      className={styles.chainColumn}
      aria-labelledby="chain-title"
    >
      <h2 id="chain-title" className="visuallyHidden">
        {t('builder.chain.label')}
      </h2>

      <ol className={styles.chain}>
        {card(state.trigger, 1)}

        {state.reactions.map((step, index) =>
          card(step, index + 2),
        )}

        {addHere('main')}

        {condition && (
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
              <span className="visuallyHidden">
                {t('builder.chain.editPrefix')}{' '}
              </span>

              <KindBadge
                kind="condition"
                id={condition.id}
                number={conditionNumber}
              />

              <span className={styles.stepHead}>
                <span className={styles.stepIcon}>
                  <Icon name="arrows-split-2" size={20} />
                </span>
                <span className={styles.stepName}>
                  {t('builder.catalog.condition')}
                </span>
                {conditionInvalid && (
                  <Icon
                    name="alert-triangle"
                    size={18}
                    className={styles.stepAlert}
                  />
                )}
              </span>

              {condition.left && (
                <span className={styles.stepSummary}>
                  <code className={styles.summaryChip}>
                    {`{{ ${condition.left} }}`}
                  </code>
                  <span className={styles.summaryMore}>
                    {t(`builder.operators.${condition.operator}`)}
                  </span>
                  {condition.right && (
                    <span className={styles.summaryChip}>
                      {condition.right}
                    </span>
                  )}
                </span>
              )}

              {conditionInvalid && (
                <span className="visuallyHidden">
                  , {t('builder.chain.errors')}
                </span>
              )}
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
