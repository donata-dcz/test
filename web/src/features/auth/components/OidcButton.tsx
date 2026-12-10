import { ButtonLink } from '@/components/ui/Button'
import { OIDC_GOOGLE_URL } from '../api'

export function OidcButton({ label }: { label: string }) {
  return (
    <ButtonLink to={OIDC_GOOGLE_URL} reloadDocument variant="secondary" icon="brand-google" fullWidth>
      {label}
    </ButtonLink>
  )
}
