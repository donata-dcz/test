import { L } from './localize'

/**
 * Simulated catalogue, aligned on docs/project/Areas.md:
 * 6 services, 10 Actions and 7 REActions, with the same ids, parameters and
 * published keys. The real server (`/about.json`) must return the same shape.
 */

type Label = ReturnType<typeof L>

const text = (name: string, label: Label, required = true, placeholder?: Label) => ({
  name,
  label,
  type: 'text' as const,
  required,
  ...(placeholder ? { placeholder } : {}),
})
const area = (name: string, label: Label, required = true) => ({
  name,
  label,
  type: 'textarea' as const,
  required,
})
const number = (name: string, label: Label, placeholder?: Label) => ({
  name,
  label,
  type: 'number' as const,
  required: true,
  ...(placeholder ? { placeholder } : {}),
})
const yesNo = (name: string, label: Label, required = false) => ({
  name,
  label,
  type: 'select' as const,
  required,
  options: [
    { value: 'yes', label: L('Oui', 'Yes') },
    { value: 'no', label: L('Non', 'No') },
  ],
})
const out = (name: string, fr: string, en: string) => ({ name, description: L(fr, en) })

const repository = text('repository', L('Dépôt', 'Repository'), true, L('area-g500/area', 'area-g500/area'))
const rssFeed = text(
  'feed_url',
  L('Adresse du flux', 'Feed address'),
  true,
  L('https://exemple.fr/rss', 'https://example.com/rss'),
)
const rssOutputs = [
  out('item_id', "Identifiant de l'élément", 'Item id'),
  out('title', "Titre de l'article", 'Article title'),
  out('link', "Lien de l'article", 'Article link'),
  out('summary', 'Résumé, en texte brut', 'Summary, plain text'),
  out('published_at', 'Date de publication (ISO 8601, UTC)', 'Publication date (ISO 8601, UTC)'),
]
const firedAt = [out('fired_at', 'Date et heure du déclenchement (ISO 8601)', 'Date and time of the run (ISO 8601)')]

export const catalog = [
  {
    name: 'github',
    title: L('GitHub', 'GitHub'),
    description: L('Issues et étoiles de vos dépôts', 'Issues and stars of your repositories'),
    auth: 'oauth2',
    provider: 'GitHub',
    actions: [
      {
        name: 'issue_assigned',
        description: L('Une issue est assignée', 'An issue is assigned'),
        fields: [repository, text('assignee', L('Assignée à', 'Assigned to'), false)],
        outputs: [
          out('number', "Numéro de l'issue", 'Issue number'),
          out('title', 'Titre', 'Title'),
          out('url', 'Lien', 'Link'),
          out('assignee', 'Personne assignée', 'Assignee'),
          out('repository', 'Dépôt', 'Repository'),
          out('labels', 'Labels', 'Labels'),
        ],
      },
      {
        name: 'issue_labeled',
        description: L('Une issue reçoit un label', 'An issue gets a label'),
        fields: [repository, text('label', L('Label', 'Label'), true, L('critical', 'critical'))],
        outputs: [
          out('number', "Numéro de l'issue", 'Issue number'),
          out('title', 'Titre', 'Title'),
          out('url', 'Lien', 'Link'),
          out('label', 'Label', 'Label'),
          out('repository', 'Dépôt', 'Repository'),
        ],
      },
      {
        name: 'repo_starred',
        description: L('Un dépôt reçoit une étoile', 'A repository gets a star'),
        fields: [repository],
        outputs: [
          out('stargazer', "Auteur de l'étoile", 'Stargazer'),
          out('repository', 'Dépôt', 'Repository'),
          out('stars_count', "Nombre d'étoiles", 'Number of stars'),
        ],
      },
    ],
    reactions: [
      {
        name: 'create_issue',
        description: L('Créer une issue', 'Create an issue'),
        fields: [repository, text('title', L('Titre', 'Title')), area('body', L('Description', 'Description'), false)],
        outputs: [out('number', "Numéro de l'issue", 'Issue number'), out('url', 'Lien', 'Link')],
      },
    ],
  },
  {
    name: 'google',
    title: L('Google', 'Google'),
    description: L('Gmail, Drive et Agenda', 'Gmail, Drive and Calendar'),
    auth: 'oauth2',
    provider: 'Google',
    actions: [
      {
        name: 'email_received',
        description: L('Un email est reçu', 'An email is received'),
        fields: [
          text('label', L('Libellé Gmail', 'Gmail label'), true, L('Factures', 'Invoices')),
          yesNo('has_attachment', L('Avec pièce jointe', 'With an attachment')),
        ],
        outputs: [
          out('message_id', "Identifiant de l'email", 'Email id'),
          out('from', 'Expéditeur', 'Sender'),
          out('subject', 'Objet', 'Subject'),
          out('snippet', 'Extrait', 'Snippet'),
          out('attachment_names', 'Noms des pièces jointes', 'Attachment names'),
        ],
      },
      {
        name: 'calendar_event_upcoming',
        description: L('Un évènement approche', 'An event is coming up'),
        fields: [
          text('calendar', L('Agenda', 'Calendar'), true, L('Principal', 'Primary')),
          number('lead_hours', L("Heures avant l'évènement", 'Hours before the event'), L('24', '24')),
        ],
        outputs: [
          out('event_id', "Identifiant de l'évènement", 'Event id'),
          out('title', 'Titre', 'Title'),
          out('start', 'Début', 'Start'),
          out('location', 'Lieu', 'Location'),
        ],
      },
    ],
    reactions: [
      {
        name: 'drive_save_file',
        description: L('Enregistrer un fichier dans Drive', 'Save a file in Drive'),
        fields: [
          text('folder', L('Dossier Drive', 'Drive folder')),
          text('name', L('Nom du fichier', 'File name')),
          text('source_message_id', L('Email source', 'Source email'), false),
        ],
        outputs: [out('file_id', 'Identifiant du fichier', 'File id'), out('url', 'Lien', 'Link')],
      },
      {
        name: 'send_email',
        description: L('Envoyer un email', 'Send an email'),
        fields: [
          text('to', L('Destinataire', 'Recipient')),
          text('subject', L('Objet', 'Subject')),
          area('body', L('Message', 'Message')),
        ],
        outputs: [out('message_id', "Identifiant de l'email", 'Email id')],
      },
    ],
  },
  {
    name: 'discord',
    title: L('Discord', 'Discord'),
    description: L('Messages dans vos serveurs', 'Messages in your servers'),
    auth: 'oauth2',
    provider: 'Discord',
    actions: [],
    reactions: [
      {
        name: 'send_channel_message',
        description: L('Envoyer un message dans un salon', 'Send a message in a channel'),
        fields: [
          text('channel', L('Salon', 'Channel'), true, L('#general', '#general')),
          area('content', L('Message', 'Message')),
        ],
        outputs: [out('message_id', 'Identifiant du message', 'Message id'), out('url', 'Lien', 'Link')],
      },
      {
        name: 'send_direct_message',
        description: L('Envoyer un message privé', 'Send a direct message'),
        fields: [text('user', L('Utilisateur', 'User')), area('content', L('Message', 'Message'))],
        outputs: [out('message_id', 'Identifiant du message', 'Message id')],
      },
    ],
  },
  {
    name: 'notion',
    title: L('Notion', 'Notion'),
    description: L('Pages et bases de données', 'Pages and databases'),
    auth: 'oauth2',
    provider: 'Notion',
    actions: [],
    reactions: [
      {
        name: 'create_page',
        description: L('Créer une page', 'Create a page'),
        fields: [
          text('database', L('Base', 'Database')),
          text('title', L('Titre de la page', 'Page title')),
          area('properties', L('Propriétés', 'Properties'), false),
        ],
        outputs: [out('page_id', 'Identifiant de la page', 'Page id'), out('url', 'Lien', 'Link')],
      },
      {
        name: 'append_to_page',
        description: L('Ajouter du contenu à une page', 'Append content to a page'),
        fields: [text('page_id', L('Page', 'Page')), area('content', L('Contenu', 'Content'))],
        outputs: [out('block_id', 'Identifiant du bloc', 'Block id')],
      },
    ],
  },
  {
    name: 'rss',
    title: L('RSS et HTTP', 'RSS and HTTP'),
    description: L(
      'Surveille un flux RSS ou une API JSON publique et déclenche un workflow à chaque nouvel élément.',
      'Watches a public RSS feed or JSON API and triggers a workflow for each new item.',
    ),
    auth: 'none',
    actions: [
      {
        name: 'new_item',
        description: L('Nouvel article publié', 'New article published'),
        fields: [rssFeed],
        outputs: rssOutputs,
      },
      {
        name: 'new_item_matching',
        description: L('Nouvel article contenant un mot-clé', 'New article containing a keyword'),
        fields: [rssFeed, text('keyword', L('Mot-clé', 'Keyword'), true, L('sécurité', 'security'))],
        outputs: rssOutputs,
      },
      {
        name: 'new_json_item',
        description: L('Nouvel élément dans une API JSON', 'New item in a JSON API'),
        fields: [
          text(
            'url',
            L("Adresse de l'API", 'API address'),
            true,
            L('https://api.exemple.fr/articles', 'https://api.example.com/articles'),
          ),
          text(
            'items_path',
            L('Chemin de la liste (vide : la réponse entière)', 'List path (empty: the whole response)'),
            false,
            L('data.items', 'data.items'),
          ),
          text('id_field', L('Champ identifiant', 'Id field'), true, L('id', 'id')),
        ],
        outputs: [
          out('item_id', "Identifiant de l'élément", 'Item id'),
          out('item', "L'élément, en JSON", 'The item, as JSON'),
        ],
      },
    ],
    reactions: [],
  },
  {
    name: 'timer',
    title: L('Minuteur', 'Timer'),
    description: L(
      'Déclenche un workflow à intervalle régulier ou à une date',
      'Starts a workflow at an interval or on a date',
    ),
    auth: 'none',
    actions: [
      {
        name: 'interval_elapsed',
        description: L('Toutes les N minutes', 'Every N minutes'),
        fields: [number('every_minutes', L('Toutes les (minutes)', 'Every (minutes)'), L('15', '15'))],
        outputs: firedAt,
      },
      {
        name: 'date_reached',
        description: L('À une date et une heure précises', 'On an exact date and time'),
        fields: [
          text('datetime', L('Date et heure', 'Date and time'), true, L('2026-12-24T09:30', '2026-12-24T09:30')),
          text('timezone', L('Fuseau horaire', 'Time zone'), true, L('Europe/Paris', 'Europe/Paris')),
        ],
        outputs: firedAt,
      },
    ],
    reactions: [],
  },
]
