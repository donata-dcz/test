import type { IconName } from './iconNames'

const iconUrls = import.meta.glob<string>('../../../assets/icons/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
})

export function iconUrl(name: IconName): string | undefined {
  return iconUrls[`../../../assets/icons/${name}.svg`]
}
