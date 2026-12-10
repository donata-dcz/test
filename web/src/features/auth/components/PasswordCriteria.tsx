import { useTranslation } from 'react-i18next'
import { Icon, type IconName } from '@/components/ui/Icon'
import { cx } from '@/utils/cx'
import { passwordCriteria } from '../validation'
import styles from './AuthForm.module.css'

type State = 'met' | 'unmet' | 'pending'

const ICONS: Record<State, IconName> = { met: 'circle-check', unmet: 'circle-x', pending: 'clock' }

interface PasswordCriteriaProps {
  id: string
  password: string
  differentFromOld?: boolean
}

export function PasswordCriteria({ id, password, differentFromOld = false }: PasswordCriteriaProps) {
  const { t } = useTranslation()
  const criteria = passwordCriteria(password)
  const items: { key: string; state: State }[] = [
    { key: 'length', state: criteria.length ? 'met' : 'unmet' },
    { key: 'digit', state: criteria.digit ? 'met' : 'unmet' },
    { key: 'special', state: criteria.special ? 'met' : 'unmet' },
    ...(differentFromOld ? [{ key: 'different', state: 'pending' as const }] : []),
  ]
  const met = items.filter((item) => item.state === 'met').length
  const checkable = items.filter((item) => item.state !== 'pending').length
  const level = password ? Math.round((met / checkable) * 3) : 0
  return (
    <div className={styles.criteriaBox}>
      <div className={styles.meter} data-level={level} aria-hidden="true">
        {[1, 2, 3].map((bar) => (
          <span key={bar} className={cx(styles.bar, bar <= level && styles.barFilled)} />
        ))}
      </div>
      <ul id={id} className={styles.criteria} aria-label={t('auth.criteria.label')}>
        {items.map((item) => (
          <li key={item.key} className={cx(styles.criterion, item.state === 'met' && styles.met)}>
            <Icon name={ICONS[item.state]} size={16} />
            {t(`auth.criteria.${item.key}`)}
            <span className="visuallyHidden">, {t(`auth.criteria.${item.state}`)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
