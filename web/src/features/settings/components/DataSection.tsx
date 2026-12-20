import { useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Notice } from '@/components/ui/Notice'
import { downloadExport } from '../exportData'
import { DeleteAccountDialog } from './DeleteAccountDialog'
import { SettingRow, SettingsCard } from './SettingsCard'
import styles from './Settings.module.css'

export function DataSection() {
  const { t } = useTranslation()
  const [exporting, setExporting] = useState(false)
  const [exported, setExported] = useState<{ file: string } | 'failed' | null>(null)
  const [deleting, setDeleting] = useState(false)

  async function exportData() {
    if (exporting) return
    setExporting(true)
    setExported(null)
    try {
      setExported({ file: await downloadExport() })
    } catch {
      setExported('failed')
    } finally {
      setExporting(false)
    }
  }

  return (
    <SettingsCard section="data" title={t('settings.data.title')} text={t('settings.data.text')} icon="file-text">
      <SettingRow
        label={t('settings.data.kept')}
        help={
          <Trans
            i18nKey="settings.data.keptText"
            values={{ link: t('settings.data.register') }}
            components={{ privacy: <Link to="/legal/privacy" className={styles.link} /> }}
          />
        }
      />
      <SettingRow
        divided
        label={t('settings.data.export')}
        help={t('settings.data.exportText')}
        control={
          <Button variant="secondary" loading={exporting} onClick={() => void exportData()}>
            {t('settings.data.exportButton')}
          </Button>
        }
      />
      {exported && (
        <Notice
          tone={exported === 'failed' ? 'danger' : 'success'}
          live={exported === 'failed' ? 'assertive' : 'polite'}
        >
          {exported === 'failed'
            ? t('settings.data.exportError')
            : t('settings.data.exportDone', { file: exported.file })}
        </Notice>
      )}
      <div className={styles.dangerZone}>
        <div className={styles.rowText}>
          <p className={styles.dangerTitle}>
            <Icon name="alert-triangle" size={18} />
            {t('settings.data.delete')}
          </p>
          <p className={styles.rowHelp}>{t('settings.data.deleteText')}</p>
        </div>
        <Button danger icon="trash" onClick={() => setDeleting(true)}>
          {t('settings.data.delete')}
        </Button>
      </div>
      {deleting && (
        <DeleteAccountDialog
          onClose={() => setDeleting(false)}
          onExport={() => {
            setDeleting(false)
            void exportData()
          }}
        />
      )}
    </SettingsCard>
  )
}
