# Client web AREA

Client web du projet AREA : compte, abonnements aux services et builder de workflows (le builder n'existe que sur le web). React 19, TypeScript, Vite, react-router, i18next (FR/EN). Les choix sont expliqués dans `docs/developer/TechnicalChoices.md`.

> **État actuel.** L'OpenAPI du serveur n'existe pas encore. Tous les écrans fonctionnent sur des **données simulées** (MSW, `src/mocks/`), conformes au contrat proposé dans [`API_CONTRACT.md`](./API_CONTRACT.md). Chaque parcours reste « partiel, en attente de l'API ».

## Aperçu

Captures prises sur le serveur de dev avec les données simulées (`docs/screenshots/`).

| Connexion                                                                                             | Mes workflows                                                                           |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| ![Écran de connexion](docs/screenshots/login.png)                                                     | ![Liste des workflows avec leur dernière exécution](docs/screenshots/workflows.png)     |
| **Builder**                                                                                           | **Services**                                                                            |
| ![Builder : déclencheur, deux réactions et réglages de l'étape choisie](docs/screenshots/builder.png) | ![Services connectés et état de leur accès OAuth2](docs/screenshots/services.png)       |
| **Historique, thème sombre**                                                                          | **Mobile, thème sombre**                                                                |
| ![Historique des exécutions en thème sombre](docs/screenshots/history-dark.png)                       | ![Mes workflows sur mobile en thème sombre](docs/screenshots/workflows-mobile-dark.png) |

## Démarrer

```sh
cd web
npm ci
cp .env.example .env.local   # puis VITE_ENABLE_MOCKS=true pour travailler sans serveur
npm run dev                  # http://localhost:5173
```

Avec les mocks :

- compte de démonstration : `deniz.test@epitech.eu` / `motdepasse2026` ;
- un compte créé sur `/register` est confirmé d'office : on peut s'y connecter tout de suite (la vraie API exige la confirmation par email) ;
- le lien de réinitialisation du mot de passe est écrit dans la console du navigateur, préfixé par `[mock]` ;
- la base simulée vit dans le `sessionStorage` de l'onglet (`area.mock.db`) : fermer l'onglet la remet à zéro ;
- la connexion se bloque 60 s après 5 échecs (affichage du 429 et de `Retry-After`).

## Scripts

| Commande               | Rôle                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run dev`          | Serveur de développement                                                                         |
| `npm run build`        | Vérification des types puis build de production (`dist/`)                                        |
| `npm test`             | Tests Vitest, Testing Library et axe-core (composants et parcours complets dans `src/journeys/`) |
| `npm run lint`         | oxlint (avec jsx-a11y) et Stylelint                                                              |
| `npm run format:check` | Prettier, en lecture seule (`npm run format` corrige)                                            |

La CI (`.github/workflows/web.yml`) lance lint, Prettier, tests, build et `npm audit --audit-level=high`, puis construit l'image Docker étiquetée avec le commit (`area-web:<sha court>`) et vérifie qu'elle répond. Elle tourne sur chaque pull request vers `dev` ou `main` et sur chaque push sur ces branches.

## Configuration

| Variable            | Rôle                                                                                      |
| ------------------- | ----------------------------------------------------------------------------------------- |
| `VITE_API_URL`      | URL publique du serveur, sans `/` final. Vide : même origine que le client.               |
| `VITE_ENABLE_MOCKS` | `true` pour simuler l'API, en développement seulement. Ignorée par le build.              |
| `APP_VERSION`       | Version affichée dans Paramètres > Session (commit en CI). Lue au build, pas une `VITE_`. |

Toute variable `VITE_*` finit en clair dans le JavaScript livré : jamais de secret, de clé ni de jeton. La session est un cookie `HttpOnly` posé par le serveur ; le client ne stocke aucun jeton.

## Docker

```sh
docker build -t area-web --build-arg VITE_API_URL=https://api.exemple.fr --build-arg APP_VERSION=$(git rev-parse --short HEAD) .
docker run -p 8080:8080 area-web
```

Build statique servi par nginx non privilégié sur le port 8080, avec un `HEALTHCHECK` sur `/healthz`. Les mocks ne sont jamais dans l'image. La place dans le Compose racine reste à ajouter.

Les en-têtes de sécurité sont dans `docker/security-headers.conf`, inclus dans chaque `location`. La `Content-Security-Policy` n'autorise que les fichiers du site, plus l'origine de `VITE_API_URL` pour les appels (calculée au build). Aucun script inline : le script qui applique le thème avant l'affichage est `public/theme-init.js`. La CSP exige aussi Trusted Types (`require-trusted-types-for 'script'`) : le code ne doit jamais écrire de HTML brut (`innerHTML`, `dangerouslySetInnerHTML`). `Cross-Origin-Opener-Policy: same-origin` isole la fenêtre, les flux OAuth passant par une redirection de page entière. L'en-tête HSTS revient au proxy HTTPS placé devant.

Les pages privées portent `noindex` et `public/robots.txt` les exclut. Ni l'un ni l'autre ne protège rien : le serveur vérifie chaque requête. Le sitemap et l'URL canonique attendent le domaine de production.

## Organisation

```
src/
  api/          client HTTP unique (erreurs 401, 422, 429) : aucun composant n'appelle fetch
  components/   briques partagées : layout/ (cadres, barre, bulle langue + thème) et ui/ (boutons, champs, listes, tableaux...)
  features/     un dossier par domaine : auth, services, workflows, builder, history, settings, errors
  pages/        une page par route, chargée à la demande
  i18n/         i18next, textes FR et EN (mêmes clés, vérifié par un test)
  styles/       jetons (couleurs, tailles, durées), styles globaux, animations partagées
  mocks/        MSW et données simulées (développement et tests uniquement)
  theme/        thème clair, sombre ou système
```

## Conventions

- **Styles** : CSS Modules, classes en camelCase, aucune couleur ni taille en dur hors de `src/styles/tokens.css` (Stylelint le vérifie). Pas d'attribut `style` dans le JSX.
- **Animations** : les `@keyframes` partagés (`rise`, `pop`) sont dans `src/styles/global.css`. Les noms d'animation ne sont pas renommés par les CSS Modules (`cssModules.animation: false`), donc un `@keyframes` de module doit porter un nom unique. Tout est coupé si l'utilisateur demande moins d'animations.
- **Listes déroulantes** : `<select>` natifs. Là où le navigateur le permet (`appearance: base-select`, Chromium récent), la liste est stylée et animée ; ailleurs, c'est la liste du système.
- **Textes** : jamais en dur ; en français, espace insécable avant `? ! : ;`. Pas de tiret cadratin.
- **Accessibilité** (RGAA, WCAG 2.2 AA) : chaque champ a un libellé, les obligatoires ont un astérisque et la légende, les erreurs sont liées au champ, le focus est géré dans les boîtes de dialogue, aucune information portée par la couleur seule. Les tests lancent axe-core.
- **Builder** : une modification non enregistrée est protégée. Une navigation dans l'application ouvre « Quitter sans enregistrer ? » (`useBlocker`, d'où le routeur `createBrowserRouter` dans `main.tsx`), une sortie du site déclenche l'alerte du navigateur.
- **Adresses du serveur** : une URL reçue de l'API (consentement OAuth, gestion des accès) passe par `safeUrl` (`src/utils/safeUrl.ts`), qui n'accepte que HTTPS ou le site lui-même.
- **Réseau** : les appels passent par `src/features/*/api.ts`, puis `src/api/client.ts`. Une route absente du contrat est proposée dans `API_CONTRACT.md` avec la mention « proposé par le frontend », jamais présentée comme disponible.
