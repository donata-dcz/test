import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { serviceIcon } from '../serviceIcons'
import type { CatalogService } from '../types'

interface ConnectButtonProps {
  service: CatalogService
  pending: boolean
  onConnect: () => void
  short?: boolean
  fullWidth?: boolean
  disabled?: boolean
}

export function ConnectButton({ service, pending, onConnect, short, fullWidth, disabled }: ConnectButtonProps) {
  const { t } = useTranslation()
  const viaProvider = service.provider && service.provider !== service.title
  const label = viaProvider
    ? t('services.connectWith', { provider: service.provider })
    : t('services.connect', { service: service.title })
  return (
    <Button
      variant="secondary"
      icon={viaProvider && !short ? serviceIcon(service.provider!.toLowerCase()) : undefined}
      loading={pending}
      disabled={disabled}
      fullWidth={fullWidth}
      aria-label={short ? t('services.connect', { service: service.title }) : undefined}
      onClick={onConnect}
    >
      {short ? t('services.connectShort') : label}
    </Button>
  )
}
