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
    title: L('Flux RSS', 'RSS feed'),
    description: L(
      'Surveille un flux public et déclenche un workflow à chaque nouvel article.',
      'Watches a public feed and triggers a workflow for each new article.',
    ),
    auth: 'none',
    actions: [
      {
        name: 'new_item',
        description: L('Nouvel article publié', 'New article published'),
        fields: [
          text(
            'feed',
            L('Adresse du flux', 'Feed address'),
            true,
            L('https://exemple.fr/rss', 'https://example.com/rss'),
          ),
        ],
        outputs: ['title', 'link', 'published_at'].map(out),
      },
    ],
    reactions: [],
  },
  {
    name: 'timer',
    title: L('Minuteur', 'Timer'),
    description: L(
      'Déclenche un workflow à intervalle régulier ou à une date donnée.',
      'Triggers a workflow at a regular interval or on a given date.',
    ),
    auth: 'none',
    actions: [
      {
        name: 'weekly',
        description: L('Chaque semaine', 'Every week'),
        fields: [
          {
            name: 'day',
            label: L('Jour', 'Day'),
            type: 'select',
            required: true,
            options: [
              { value: 'monday', label: L('Lundi', 'Monday') },
              { value: 'friday', label: L('Vendredi', 'Friday') },
            ],
          },
          text('time', L('Heure', 'Time'), true, L('08:00', '08:00')),
        ],
        outputs: ['date'].map(out),
      },
    ],
    reactions: [],
  },
]
