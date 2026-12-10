import { useTranslation } from 'react-i18next'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Icon } from '@/components/ui/Icon'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { cx } from '@/utils/cx'
import styles from './WorkflowsView.module.css'

export function WorkflowsEmpty({ hasConnection }: { hasConnection: boolean }) {
  const { t } = useTranslation()
  const steps = [
    { title: t('workflows.empty.step1'), text: t('workflows.empty.step1Text'), done: hasConnection },
    { title: t('workflows.empty.step2'), text: t('workflows.empty.step2Text'), done: false },
    { title: t('workflows.empty.step3'), text: t('workflows.empty.step3Text'), done: false },
  ]
  return (
    <>
      <EmptyState
        icon="git-branch"
        title={t('workflows.empty.title')}
        description={t('workflows.empty.text')}
        actions={
          <>
            <ButtonLink to="/workflows/new" icon="plus">
              {t('nav.createWorkflow')}
            </ButtonLink>
            <ButtonLink to="/services" variant="secondary" icon="plug-connected">
              {t('workflows.empty.connect')}
            </ButtonLink>
          </>
        }
      />
      <section aria-labelledby="first-steps">
        <h2 id="first-steps" className="visuallyHidden">
          {t('workflows.empty.steps')}
        </h2>
        <ol className={styles.steps}>
          {steps.map((step, index) => (
            <li key={step.title} className={styles.step}>
              <h3 className={styles.stepTitle}>
                <span className={cx(styles.stepNumber, step.done && styles.stepDone)} aria-hidden="true">
                  {step.done ? <Icon name="check" size={14} /> : index + 1}
                </span>
                {step.title}
              </h3>
              <p className={styles.stepText}>{step.text}</p>
              {step.done && <StatusBadge tone="success" label={t('workflows.empty.done')} />}
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
