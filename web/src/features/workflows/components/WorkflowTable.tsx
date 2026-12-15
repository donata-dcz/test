import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable'
import { Icon } from '@/components/ui/Icon'
import { Menu } from '@/components/ui/Menu'
import { ServiceChain } from '@/components/ui/ServicePill'
import { Switch } from '@/components/ui/Switch'
import type { Workflow } from '../types'
import { LastRun } from './LastRun'
import styles from './WorkflowTable.module.css'

interface WorkflowTableProps {
  workflows: Workflow[]
  serviceTitles: (workflow: Workflow) => string[]
  pendingIds: Set<string>
  onToggle: (workflow: Workflow, enabled: boolean) => void
  onSettings: (workflow: Workflow) => void
}

export function WorkflowTable({ workflows, serviceTitles, pendingIds, onToggle, onSettings }: WorkflowTableProps) {
  const { t } = useTranslation()

  const toggle = (workflow: Workflow) => (
    <Switch
      checked={workflow.enabled}
      disabled={pendingIds.has(workflow.id)}
      onChange={(enabled) => onToggle(workflow, enabled)}
      label={t('workflows.enable', { name: workflow.name })}
    />
  )
  const menu = (workflow: Workflow) => (
    <Menu
      label={t('common.moreActions', { name: workflow.name })}
      items={[
        { label: t('workflows.menu.settings'), icon: 'settings', onSelect: () => onSettings(workflow) },
        { label: t('workflows.menu.edit'), icon: 'git-branch', to: `/workflows/${workflow.id}/edit` },
      ]}
    />
  )

  const history = (workflow: Workflow, compact = false) => (
    <Link className={styles.historyLink} to={`/history?workflow=${encodeURIComponent(workflow.id)}`}>
      <span className="visuallyHidden">{t('workflows.historyOf', { name: workflow.name })} </span>
      <LastRun workflow={workflow} compact={compact} />
      <Icon name="chevron-right" size={16} />
    </Link>
  )

  const columns: DataTableColumn<Workflow>[] = [
    {
      key: 'name',
      header: t('workflows.columns.name'),
      className: styles.nameColumn,
      render: (workflow) => (
        <span className={styles.name}>
          <Link to={`/workflows/${workflow.id}/edit`} className={styles.title}>
            {workflow.name}
          </Link>
          {workflow.description && <span className={styles.description}>{workflow.description}</span>}
          <span className={styles.chainUnderName}>{serviceTitles(workflow).join(', ')}</span>
        </span>
      ),
    },
    {
      key: 'services',
      header: t('workflows.columns.services'),
      hideOnTablet: true,
      render: (workflow) => <ServiceChain services={serviceTitles(workflow)} />,
    },
    { key: 'lastRun', header: t('workflows.columns.lastRun'), render: (workflow) => history(workflow) },
    { key: 'enabled', header: t('workflows.columns.enabled'), render: toggle },
    {
      key: 'menu',
      header: t('workflows.columns.actions'),
      hideHeader: true,
      className: styles.menuColumn,
      render: menu,
    },
  ]

  return (
    <DataTable
      caption={t('workflows.all')}
      columns={columns}
      rows={workflows}
      separateCards
      getRowKey={(workflow) => workflow.id}
      renderCard={(workflow) => (
        <div className={styles.card}>
          <div className={styles.cardTop}>
            <span className={styles.name}>
              <Link to={`/workflows/${workflow.id}/edit`} className={styles.title}>
                {workflow.name}
              </Link>
              <span className={styles.description}>{serviceTitles(workflow).join(', ')}</span>
            </span>
            {toggle(workflow)}
          </div>
          <div className={styles.cardBottom}>
            {history(workflow, true)}
            {menu(workflow)}
          </div>
        </div>
      )}
      footer={
        <>
          <span>{t('workflows.sortedBy')}</span>
          <Link to="/history" className={styles.fullHistory}>
            <Icon name="history" size={18} />
            {t('workflows.fullHistory')}
            <Icon name="arrow-right" size={16} />
          </Link>
        </>
      }
    />
  )
}
