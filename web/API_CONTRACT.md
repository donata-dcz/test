# Contrat d'API utilisé par le client web

> **Disponibilité.** Le [schéma OpenAPI](http://localhost:8080/openapi.json) expose actuellement trois routes publiques. Les autres routes de ce document sont proposées et simulées par MSW en développement.

| Route publique    | Usage dans le client hybride                                                                 |
| ----------------- | -------------------------------------------------------------------------------------------- |
| `GET /about.json` | Catalogue localisé utilisé par le builder, les services et les workflows.                    |
| `GET /services`   | Même liste que `server.services` dans `/about.json`. Le client évite une requête redondante. |
| `GET /healthz`    | État du serveur et de PostgreSQL, indépendant de l’exécution des workflows.                  |

Le mode `VITE_ENABLE_MOCKS=hybrid` laisse ces trois routes joindre FastAPI. Les définitions réelles ont priorité sur les simulations de même nom. Le Minuteur n’a pas de remplacement simulé dans ce mode. Les requêtes de catalogue et de santé disposent d’un délai de dix secondes.

Les types TypeScript correspondants sont dans `src/features/*/types.ts` : ils font foi pour le détail des champs.

## Règles générales

- **Base** : `VITE_API_URL` (vide = même origine). Corps en JSON.
- **Session** : un cookie de session `HttpOnly`, `Secure`, `SameSite=Lax`, posé par le serveur. Le client envoie `credentials: 'include'`. Il ne lit, ne stocke et n'envoie aucun jeton.
- **CORS** : si l'API est sur une autre origine, le serveur doit autoriser l'origine du client web avec `Access-Control-Allow-Credentials: true`.
- **Langue** : le client envoie `Accept-Language: fr` ou `en`. Les libellés du catalogue, les évènements et les explications des runs sont renvoyés dans cette langue.
- **Erreurs** :
  - `401` : session absente ou expirée. Le client renvoie vers `/session-expired`.
  - `422` : format FastAPI `{ "detail": [{ "loc": [...], "msg": "..." }] }`. Le client associe `loc` au champ concerné, y compris dans le builder (`["body", "reactions", 0, "params", "channel"]`).
  - `429` : en-tête `Retry-After` (secondes ou date HTTP). Le client affiche le délai et bloque le bouton (SEC-AUTH).
  - `409` : conflit (nom d'utilisateur ou email déjà pris), corps `{ "field": "username" | "email" }`.
- **Dates** : ISO 8601 avec fuseau. Le client les affiche dans le fuseau de l'utilisateur.
- **Secrets** : aucun secret ni jeton dans une URL. Les liens envoyés par email portent le jeton après `#` (`/reset-password#token=...`, `/verify-email#token=...`). Le client le renvoie dans le corps d'un POST.

## Authentification

| Méthode | Route                        | Corps                                  | Réponse                                                                                                                                                                                                                                                                                                                                               |
| ------- | ---------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET     | `/auth/session`              |                                        | `200 { user: User \| null }`, toujours 200 pour ne pas journaliser de 401 au démarrage                                                                                                                                                                                                                                                                |
| POST    | `/auth/register`             | `{ username, email, password }`        | `202`, email de confirmation envoyé                                                                                                                                                                                                                                                                                                                   |
| POST    | `/auth/verify-email`         | `{ token }`                            | `200 User`, session ouverte                                                                                                                                                                                                                                                                                                                           |
| POST    | `/auth/verify-email/resend`  | `{ email }`                            | `202`, même réponse que le compte existe ou non                                                                                                                                                                                                                                                                                                       |
| POST    | `/auth/login`                | `{ email, password, remember }`        | `200 User` ; `401` identifiants faux ; `403` email non confirmé ; `429`                                                                                                                                                                                                                                                                               |
| POST    | `/auth/logout`               |                                        | `204`, cookie effacé                                                                                                                                                                                                                                                                                                                                  |
| POST    | `/auth/forgot-password`      | `{ email }`                            | `202`, même réponse que le compte existe ou non                                                                                                                                                                                                                                                                                                       |
| POST    | `/auth/reset-password/check` | `{ token }`                            | `200 { email, expires_at }` ; `400` lien invalide, expiré ou déjà utilisé                                                                                                                                                                                                                                                                             |
| POST    | `/auth/reset-password`       | `{ token, password }`                  | `200 User` ; les autres sessions sont fermées                                                                                                                                                                                                                                                                                                         |
| GET     | `/auth/oidc/google/login`    | `?link=1` pour lier un compte connecté | navigation complète : redirection vers Google (state et PKCE gardés par le serveur), puis retour vers le client : `/workflows` (connexion), `/settings?linked=google` (liaison) ou `/login` / `/settings` avec `?error=oidc&reason=` (`email_in_use`, `email_not_verified`, `denied`, `expired`, `already_linked`, `not_signed_in`, `not_configured`) |
| DELETE  | `/auth/oidc/google`          | `{ password }`                         | `200 User`, compte Google dissocié ; `403` mot de passe faux, `409` Google est la seule méthode de connexion (pas de mot de passe)                                                                                                                                                                                                                    |

`User` : `id`, `username`, `email`, `email_confirmed_at`, `password_changed_at` (null pour un compte Google seul), `oidc` (`{ provider: 'google', email }` ou null), `preferences` (`{ language: 'fr' | 'en', theme: 'light' | 'dark' | 'system' }`), `session` (`{ user_agent, started_at }`, pour la section Session des paramètres).

Mot de passe : 12 caractères minimum, dont un chiffre et un caractère spécial (ni lettre, ni chiffre, ni espace). Le client le vérifie pour aider, le serveur doit le vérifier aussi.

## Compte et RGPD

| Méthode | Route                | Corps                                       | Réponse                                                                                                                                          |
| ------- | -------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| POST    | `/users/me/password` | `{ current_password, new_password }`        | `200 User` ; `422` sur `current_password` (faux) ou `new_password` (faible, ou identique avec `type: same_password`) ; ferme les autres sessions |
| PATCH   | `/users/me`          | `{ username?, email?, preferences? }`       | `200 User` ; un changement d'email remet `email_confirmed_at` à null et envoie un lien à la nouvelle adresse                                     |
| GET     | `/users/me/summary`  |                                             | `200 { workflows, runs, services: string[] }`, affiché avant la suppression                                                                      |
| GET     | `/users/me/export`   |                                             | `200`, tout le compte en JSON (portabilité, article 20)                                                                                          |
| DELETE  | `/users/me`          | `{ confirmation: 'SUPPRIMER' \| 'DELETE' }` | `204` ; efface tout, révoque chaque accès OAuth auprès du fournisseur, ferme la session                                                          |

Le texte des écrans RGPD n'est vrai que si le serveur fait ce qui suit :

- conserver l'historique des exécutions 30 jours, puis l'effacer ;
- chiffrer les jetons d'accès des services au repos ;
- révoquer les accès auprès de chaque fournisseur à la suppression du compte.

S'il ne le fait pas, le texte doit être retiré du client.

## Catalogue et services

| Méthode | Route                            | Corps             | Réponse                                                               |
| ------- | -------------------------------- | ----------------- | --------------------------------------------------------------------- |
| GET     | `/about.json`                    |                   | format du sujet, enrichi : voir ci-dessous                            |
| GET     | `/services/connections`          |                   | `200 Connection[]`                                                    |
| POST    | `/services/{service}/connect`    |                   | `200 { authorization_url }` ; le client y navigue                     |
| POST    | `/services/{service}/callback`   | `{ code, state }` | `200 Connection` ; `400` state invalide                               |
| DELETE  | `/services/{service}/connection` |                   | `204` ; révoque l'accès et met en pause les workflows qui l'utilisent |

Le catalogue réel inclut les champs suivants en complément de `name` et `description`.

- par service : `title`, `auth` (`oauth2` ou `none`), `provider` ;
- par action ou réaction :
  - `fields` : `name`, `label`, `type` (`text`, `textarea`, `number` ou `select`), `required`, `placeholder`, `options` ;
  - `outputs` : les clés publiées, par exemple `title`, référencée par `{{ trigger.title }}`.

Le builder génère ses formulaires à partir de ces champs. Le service `timer` propose `daily` et `weekly`. Le champ numérique `hour` représente une heure entière UTC de 0 à 23. Le champ `day` de `weekly` accepte les sept jours, de `monday` à `sunday`. Les valeurs des paramètres restent sérialisées comme chaînes. Les sorties sont `date`, `time` et `weekday`.

La redirection OAuth du fournisseur revient sur `/oauth/{service}/callback?code=...&state=...` du client web. Le client retire `code` et `state` de l'adresse dès leur lecture.

## Workflows

| Méthode | Route             | Corps                | Réponse                                                                  |
| ------- | ----------------- | -------------------- | ------------------------------------------------------------------------ |
| GET     | `/workflows`      |                      | `200 { items: Workflow[], stats: { runs_this_week, failures_24h } }`     |
| GET     | `/workflows/{id}` |                      | `200 Workflow` ; `404`                                                   |
| POST    | `/workflows`      | `WorkflowDefinition` | `201 Workflow` ; `422`                                                   |
| PUT     | `/workflows/{id}` | `WorkflowDefinition` | `200 Workflow` ; `422`                                                   |
| PATCH   | `/workflows/{id}` | `{ enabled }`        | `200 Workflow`                                                           |
| DELETE  | `/workflows/{id}` |                      | `204`                                                                    |
| GET     | `/healthz`        |                      | `200 { status: "ok", checks: { database: "ok" } }` ou `503` avec `down`. |

`WorkflowDefinition` : `name`, `description`, `trigger`, `reactions` (nombre libre, exécutées dans l'ordre) et `condition` (au plus une, avec les branches `if_true` et `if_false`).

Chaque étape (`StepNode`) a :

- `id` : `trigger`, puis `node_2`, `node_3`, etc. ;
- `service`, `name` ;
- `params` : chaînes pouvant contenir `{{ trigger.cle }}` ou `{{ node_N.cle }}` ;
- `on_missing` : `fail`, `skip` ou `empty`.

Le serveur doit refuser en 422 une clé inconnue ou une clé d'une étape qui n'est pas exécutée avant. Le client le vérifie aussi, à titre d'aide.

## Historique

| Méthode | Route        | Paramètres                                                                                                 | Réponse                                                                              |
| ------- | ------------ | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| GET     | `/runs`      | `status` (`all`, `failed`, `success`), `period` (`24h`, `7d`, `30d`), `page`, `page_size`, `q`, `workflow` | `200 { items: RunSummary[], total, page, page_size }`, du plus récent au plus ancien |
| GET     | `/runs/{id}` |                                                                                                            | `200 RunDetail` ; `404` si absent ou plus conservé                                   |

`RunDetail` ajoute à `RunSummary` les champs `finished_at`, `steps`, `steps_total`, `steps_executed`, `explanation` et `origin`.

- `steps` : pour chaque étape, ce qu'elle a reçu ou publié, son statut et son erreur.
- `explanation` : des paragraphes rédigés par le serveur.
- `origin` : `{ source, identifier, received_at }`.
- Le numéro de run (`number`) croît dans le temps.
