# Secrets: source, images and logs

- **Scope:** application server, web client, Docker images, CI
- **Feature:** SYS-SECRETS

No secret is written in the code, shipped in an image or printed in the logs.
Each rule below says where it is enforced and how it is checked.

## Source code

| Rule | Where | Checked by |
|------|-------|------------|
| No secret in the repository, in any commit | Whole history | `gitleaks` job of `.github/workflows/protect_secrets.yml`, on every pull request and push to `dev` and `main` |
| Local settings stay out of git | `.env` in `.gitignore`; only `.env.example` files are committed, without values | `gitleaks` job |
| The session key has no default value | `server/app/config.py`: not set, the server draws a random key at each start | `tests/test_secrets.py` |
| A weak session key stops the server | Shorter than 32 characters, or a key once published in this repository | `tests/test_secrets.py` |
| A wrong key is never echoed | The start-up error names the problem, never the value | `tests/test_secrets.py` |
| Secret settings are hidden when printed | `SECRET_KEY` and `SMTP_PASSWORD` are `SecretStr` | `tests/test_secrets.py` |
| The web client holds no secret | Every `VITE_*` variable ends up in the delivered JavaScript; the only one set in the image is `VITE_API_URL`, a public address | Review rule in `HOWTOCONTRIBUTE.md`, and the image scan below |

Without `SECRET_KEY`, a restart signs everyone out. Outside of local use, set
it in `.env`: `openssl rand -hex 32`.

## Images

- `.env` files are excluded from every build context (`server/.dockerignore`,
  `web/.dockerignore`, `mobile/.dockerignore`).
- No secret is passed as a build argument or an image variable: secrets are
  given to the running container by Compose, from `.env`.
- The `images` job of `protect_secrets.yml` builds the server and web images,
  then checks that:
  - no `.env` file is inside;
  - no variable whose name contains `SECRET`, `PASSWORD`, `TOKEN` or `KEY` has
    a value in their environment, except `GPG_KEY` of the Python base image;
  - `gitleaks` finds nothing in the files they ship (`/app` for the server,
    the built site and the nginx settings for the web), in their environment
    and in their build history.
- That scan uses `.github/gitleaks-images.toml`: the default rules, minus
  three public values matched in full (the Python signing key fingerprint, the
  nginx signing key checksum, CSS class names). A secret planted in the
  bundle or in the image environment is still reported.

## Logs

| Value | What the logs show instead |
|-------|----------------------------|
| Passwords, session tokens, confirmation tokens | Nothing: they are never logged (`tests/test_secrets.py` signs up, confirms and signs in, then searches the logs) |
| URLs called by connectors (a Discord webhook URL is a secret) | `httpx` logs only warnings, never the URLs |
| Unexpected errors | Their type and place in the code, never their message, which may hold a user's data |
| SMTP failures | The type of the error, never the address or the password |
| Secret fields of a step (`secret: true` in the catalogue) | `(hidden)` in the run history |

**Accepted exception.** Without `SMTP_USER` and `SMTP_PASSWORD`, the server
cannot send the confirmation email, so it prints the link in its logs. This
only happens on a local stack with no email account. With an SMTP account set,
the link is only sent by email.

## Known limits

- A Discord webhook URL is stored as written in the workflow definition, and
  the API returns it to the workflow's owner. It is never logged.
- The encryption of OAuth tokens at rest belongs to delegated OAuth2, which is
  not built yet.
- The old public session key is still in the git history. The server refuses
  it, so it cannot sign anything.

## Evidence

| Item | Where |
|------|-------|
| History scan | `gitleaks` job, green on every pull request |
| Image scan | `images` job, green on every pull request |
| Session key and logs | `server/tests/test_secrets.py`, run by the `Server` workflow on PostgreSQL |
