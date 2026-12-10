import { useId, useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cx } from '@/utils/cx'
import { Icon, type IconName } from '../Icon'
import styles from './TextField.module.css'

interface FieldOwnProps {
  label: string
  icon?: IconName
  help?: string
  error?: string
  id?: string
  className?: string
}

function useFieldIds(id: string | undefined, help: string | undefined, error: string | undefined, extra?: string) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const describedBy = [error ? `${inputId}-error` : help ? `${inputId}-help` : null, extra].filter(Boolean)
  return { inputId, describedBy: describedBy.length ? describedBy.join(' ') : undefined }
}

function FieldFrame({
  label,
  help,
  error,
  icon,
  required,
  inputId,
  className,
  children,
}: FieldOwnProps & { inputId: string; required?: boolean; children: ReactNode }) {
  return (
    <div className={cx(styles.field, className)}>
      <label className={styles.label} htmlFor={inputId}>
        {label}
        {required && (
          <span className={styles.required} aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {icon ? (
        <div className={styles.iconWrap}>
          <Icon name={icon} size={18} className={styles.leadingIcon} />
          {children}
        </div>
      ) : (
        children
      )}
      {help && !error && (
        <p id={`${inputId}-help`} className={styles.help}>
          {help}
        </p>
      )}
      <div className={styles.live} aria-live="polite">
        {error && (
          <p id={`${inputId}-error`} className={styles.error}>
            <Icon name="alert-triangle" size={16} />
            {error}
          </p>
        )}
      </div>
    </div>
  )
}

export type TextFieldProps = FieldOwnProps & Omit<ComponentPropsWithRef<'input'>, 'id' | 'className'>

export function TextField({ label, help, error, icon, id, className, ...inputProps }: TextFieldProps) {
  const { inputId, describedBy } = useFieldIds(id, help, error, inputProps['aria-describedby'])
  return (
    <FieldFrame
      label={label}
      help={help}
      error={error}
      icon={icon}
      required={inputProps.required}
      inputId={inputId}
      className={className}
    >
      <input
        {...inputProps}
        id={inputId}
        className={cx(styles.input, icon && styles.hasIcon, error && styles.invalid)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />
    </FieldFrame>
  )
}

export type PasswordFieldProps = Omit<TextFieldProps, 'type'>

export function PasswordField({ label, help, error, icon, id, className, ...inputProps }: PasswordFieldProps) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)
  const { inputId, describedBy } = useFieldIds(id, help, error, inputProps['aria-describedby'])
  return (
    <FieldFrame
      label={label}
      help={help}
      error={error}
      required={inputProps.required}
      inputId={inputId}
      className={className}
    >
      <div className={styles.passwordWrap}>
        {icon && <Icon name={icon} size={18} className={styles.leadingIcon} />}
        <input
          {...inputProps}
          id={inputId}
          type={visible ? 'text' : 'password'}
          autoCapitalize="none"
          spellCheck={false}
          className={cx(styles.input, styles.password, icon && styles.hasIcon, error && styles.invalid)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          className={styles.reveal}
          aria-controls={inputId}
          aria-pressed={visible}
          aria-label={t('common.showPassword')}
          onClick={() => setVisible((current) => !current)}
        >
          <Icon name={visible ? 'eye-off' : 'eye'} size={20} />
        </button>
      </div>
    </FieldFrame>
  )
}

export type TextAreaProps = FieldOwnProps & Omit<ComponentPropsWithRef<'textarea'>, 'id' | 'className'>

export function TextArea({ label, help, error, id, className, rows = 4, ...inputProps }: TextAreaProps) {
  const { inputId, describedBy } = useFieldIds(id, help, error, inputProps['aria-describedby'])
  return (
    <FieldFrame
      label={label}
      help={help}
      error={error}
      required={inputProps.required}
      inputId={inputId}
      className={className}
    >
      <textarea
        {...inputProps}
        rows={rows}
        id={inputId}
        className={cx(styles.input, styles.textarea, error && styles.invalid)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />
    </FieldFrame>
  )
}

export interface SelectOption {
  value: string
  label: string
}

export interface SelectProps
  extends
    Omit<FieldOwnProps, 'icon'>,
    Omit<ComponentPropsWithRef<'select'>, 'id' | 'className' | 'children' | 'value' | 'onChange'> {
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  placeholder?: string
  hideLabel?: boolean
  variant?: 'field' | 'pill'
}

export function Select({
  label,
  help,
  error,
  id,
  className,
  options,
  placeholder,
  value,
  onChange,
  hideLabel = false,
  variant = 'field',
  ...selectProps
}: SelectProps) {
  const { inputId, describedBy } = useFieldIds(id, help, error, selectProps['aria-describedby'])
  return (
    <div className={cx(styles.field, variant === 'pill' && styles.pillField, className)}>
      <label className={cx(styles.label, hideLabel && 'visuallyHidden')} htmlFor={inputId}>
        {label}
        {selectProps.required && (
          <span className={styles.required} aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      <span className={styles.selectWrap}>
        <select
          {...selectProps}
          id={inputId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={cx(styles.input, styles.select, variant === 'pill' && styles.pill, error && styles.invalid)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Icon name="chevron-down" size={16} className={styles.selectIcon} />
      </span>
      {help && !error && (
        <p id={`${inputId}-help`} className={styles.help}>
          {help}
        </p>
      )}
      <div className={styles.live} aria-live="polite">
        {error && (
          <p id={`${inputId}-error`} className={styles.error}>
            <Icon name="alert-triangle" size={16} />
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
