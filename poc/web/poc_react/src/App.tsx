import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

interface Catalogue {
  actions: string[]
  reactions: string[]
}

export default function App() {
  const { t, i18n } = useTranslation()
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null)
  const [action, setAction] = useState('')
  const [reaction, setReaction] = useState('')

  // The list of Actions and REActions comes from the "server", not from the code.
  useEffect(() => {
    fetch('/about.json').then((r) => r.json()).then(setCatalogue)
  }, [])

  const changeLanguage = (lng: string) => {
    void i18n.changeLanguage(lng)
    document.documentElement.lang = lng
  }

  return (
    <main>
      <h1>{t('title')}</h1>

      <label htmlFor="lang">{t('language')}</label>
      <select id="lang" value={i18n.language} onChange={(e) => changeLanguage(e.target.value)}>
        <option value="en">English</option>
        <option value="fr">Français</option>
      </select>

      {!catalogue ? (
        <p>{t('loading')}</p>
      ) : (
        <>
          <label htmlFor="action">{t('when')}</label>
          <select id="action" value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">{t('choose')}</option>
            {catalogue.actions.map((id) => (
              <option key={id} value={id}>{t(`names.${id}`)}</option>
            ))}
          </select>

          <label htmlFor="reaction">{t('then')}</label>
          <select id="reaction" value={reaction} onChange={(e) => setReaction(e.target.value)}>
            <option value="">{t('choose')}</option>
            {catalogue.reactions.map((id) => (
              <option key={id} value={id}>{t(`names.${id}`)}</option>
            ))}
          </select>

          {action && reaction && (
            <p role="status">{t('result', { action: t(`names.${action}`), reaction: t(`names.${reaction}`) })}</p>
          )}
        </>
      )}
    </main>
  )
}
