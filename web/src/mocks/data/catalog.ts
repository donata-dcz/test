import { L } from './localize'

const text = (name: string, label: ReturnType<typeof L>, required = true, placeholder?: ReturnType<typeof L>) => ({
  name,
  label,
  type: 'text' as const,
  required,
  ...(placeholder ? { placeholder } : {}),
})
const area = (name: string, label: ReturnType<typeof L>, required = true) => ({
  name,
  label,
  type: 'textarea' as const,
  required,
})
const out = (name: string) => ({ name })
const rssFeed = text(
  'feed_url',
  L('Adresse du flux', 'Feed address'),
  true,
  L('https://exemple.fr/rss', 'https://example.com/rss'),
)
const itemId = { name: 'item_id', description: L("Identifiant de l'élément", 'Item id') }
const rssOutputs = [
  itemId,
  { name: 'title', description: L("Titre de l'article", 'Article title') },
  { name: 'link', description: L("Lien de l'article", 'Article link') },
  { name: 'summary', description: L('Résumé, en texte brut', 'Summary, plain text') },
  { name: 'published_at', description: L('Date de publication (ISO 8601, UTC)', 'Publication date (ISO 8601, UTC)') },
]
const timerHour = {
  name: 'hour',
  label: L('Heure (UTC, 0 à 23)', 'Hour (UTC, 0 to 23)'),
  type: 'number' as const,
  required: true,
  placeholder: L('9', '9'),
}
const timerOutputs = [
  { name: 'date', description: L('Date du déclenchement (AAAA-MM-JJ)', 'Date of the run (YYYY-MM-DD)') },
  { name: 'time', description: L('Heure du déclenchement (HH:MM, UTC)', 'Time of the run (HH:MM, UTC)') },
  { name: 'weekday', description: L('Jour de la semaine, en anglais', 'Day of the week') },
]

export const catalog = [
  {
    name: 'github',
    title: L('GitHub', 'GitHub'),
    description: L('Issues, étoiles, commentaires', 'Issues, stars, comments'),
    auth: 'oauth2',
    provider: 'GitHub',
    actions: [
      {
        name: 'issue_labeled',
        description: L('Issue étiquetée', 'Issue labeled'),
        fields: [
          text('repository', L('Dépôt', 'Repository'), true, L('area-g500/area', 'area-g500/area')),
          text('label', L('Label', 'Label')),
        ],
        outputs: ['title', 'url', 'author', 'labels'].map(out),
      },
      {
        name: 'new_star',
        description: L('Nouvelle étoile sur un dépôt', 'New star on a repository'),
        fields: [text('repository', L('Dépôt', 'Repository'))],
        outputs: ['stargazer', 'repository', 'stars'].map(out),
      },
    ],
    reactions: [
      {
        name: 'comment_issue',
        description: L('Commenter une issue', 'Comment on an issue'),
        fields: [
          text('repository', L('Dépôt', 'Repository')),
          text('issue', L("Numéro de l'issue", 'Issue number')),
          area('body', L('Commentaire', 'Comment')),
        ],
        outputs: ['comment_url'].map(out),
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
        description: L('Nouvel email reçu', 'New email received'),
        fields: [text('label', L('Libellé Gmail', 'Gmail label'), false, L('Factures', 'Invoices'))],
        outputs: ['subject', 'sender', 'attachment', 'received_at'].map(out),
      },
      {
        name: 'event_soon',
        description: L('Évènement à venir', 'Upcoming event'),
        fields: [
          {
            name: 'hours',
            label: L('Heures avant le début', 'Hours before the start'),
            type: 'number',
            required: true,
          },
        ],
        outputs: ['title', 'starts_at'].map(out),
      },
    ],
    reactions: [
      {
        name: 'send_email',
        description: L('Envoyer un email', 'Send an email'),
        fields: [
          text('to', L('Destinataire', 'Recipient')),
          text('subject', L('Objet', 'Subject')),
          area('body', L('Message', 'Message')),
        ],
        outputs: ['message_id'].map(out),
      },
      {
        name: 'save_file',
        description: L('Enregistrer un fichier', 'Save a file'),
        fields: [text('folder', L('Dossier Drive', 'Drive folder')), text('file', L('Fichier', 'File'))],
        outputs: ['file_id', 'file_url'].map(out),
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
        name: 'post_message',
        description: L('Publier dans un salon', 'Post in a channel'),
        fields: [
          text('channel', L('Salon', 'Channel'), true, L('#general', '#general')),
          area('message', L('Message', 'Message')),
        ],
        outputs: ['message_url'].map(out),
      },
    ],
  },
  {
    name: 'notion',
    title: L('Notion', 'Notion'),
    description: L('Pages et bases de données', 'Pages and databases'),
    auth: 'oauth2',
    provider: 'Notion',
    actions: [
      {
        name: 'page_added',
        description: L('Page ajoutée à une base', 'Page added to a database'),
        fields: [text('database', L('Base', 'Database'))],
        outputs: ['title', 'url'].map(out),
      },
    ],
    reactions: [
      {
        name: 'create_page',
        description: L('Créer une page', 'Create a page'),
        fields: [text('database', L('Base', 'Database')), text('title', L('Titre de la page', 'Page title'))],
        outputs: ['page_url'].map(out),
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
        outputs: [itemId, { name: 'item', description: L("L'élément, en JSON", 'The item, as JSON') }],
      },
    ],
    reactions: [],
  },
  {
    name: 'timer',
    title: L('Minuteur', 'Timer'),
    description: L('Déclenche un workflow à heure fixe', 'Starts a workflow at a fixed time'),
    auth: 'none',
    actions: [
      {
        name: 'daily',
        description: L('Chaque jour à une heure donnée', 'Every day at a given hour'),
        fields: [timerHour],
        outputs: timerOutputs,
      },
      {
        name: 'weekly',
        description: L('Chaque semaine, un jour et une heure donnés', 'Every week on a given day and hour'),
        fields: [
          {
            name: 'day',
            label: L('Jour', 'Day'),
            type: 'select',
            required: true,
            options: [
              ['monday', 'Lundi', 'Monday'],
              ['tuesday', 'Mardi', 'Tuesday'],
              ['wednesday', 'Mercredi', 'Wednesday'],
              ['thursday', 'Jeudi', 'Thursday'],
              ['friday', 'Vendredi', 'Friday'],
              ['saturday', 'Samedi', 'Saturday'],
              ['sunday', 'Dimanche', 'Sunday'],
            ].map(([value, fr, en]) => ({ value, label: L(fr, en) })),
          },
          timerHour,
        ],
        outputs: timerOutputs,
      },
    ],
    reactions: [],
  },
]
