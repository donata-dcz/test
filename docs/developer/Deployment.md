# Deployment, rollback and redeploy

- **Scope:** target machine, CI
- **Feature:** SYS-RELEASE (deploy, automatic rollback, redeploy, badge)

## What is deployed

Only the images published by the [Images workflow](Releases.md): `area-server` and `area-web`.
`deploy/compose.yaml` has no `build:` key, so the target machine never builds anything.
The database is the official PostgreSQL image.

## One command

```
./deploy.sh <version> <owner>
```

On the target machine, in the folder that holds `compose.yaml`, `deploy.sh` and `.env`
(copy `deploy/.env.example`). `<version>` is a release (`1.2.0`) or a commit sha.

**The same command redeploys any earlier release**: `./deploy.sh 1.0.0 <owner>`.
From GitHub: *Actions > Deploy > Run workflow*, with the version. A published release
deploys by itself.

## The Android application

The release carries `area-mobile-android.apk`. The Deploy workflow downloads it and puts it in
`apk/` next to `compose.yaml`; the web client serves that folder, so the application can be
installed from the running product: `http://<host>:8081/download/area.apk`.
Deployed by hand, copy the file to `apk/area.apk` yourself. A commit sha has no release, so the
folder stays empty.

## What the script does

1. Remembers the running release (file `.release`).
2. Pulls the images of the requested release and starts them.
3. Runs its own check (it does not use `/healthz`):
    - the running server answers `GET /version` with the version that was requested and the
      same commit as the image that was just pulled (so the new image is really the one
      running, not the old one);
    - the API answers a real request, `GET /about.json`, which reads the registry;
    - the web client serves the application page.
4. Check passed: the release becomes the running one.
5. Check failed (90 s): the previous release is started and checked again, with no human
   action. The script exits with status 1 and says `rolled back to <version>`.
   With no previous release, the stack is stopped.

## Proof

`deploy/test_deploy.sh` runs the script against a stand-in for docker and curl, and checks:
a first deployment, an update, **a broken release that is rolled back**, the redeployment of an
earlier release, and a broken first release. It runs in CI on each change of `deploy/`.

To show it live: deploy a release, then deploy a deliberately broken one (for example an image
whose server crashes at start: build one on a demo branch and tag it as a pre-release). The log
shows `failed its check`, then `rolled back to <previous>`, and `curl /version` still reports the
previous commit.

## Setup of the target machine

- Docker with the compose plugin, an SSH user allowed to run docker.
- Repository secrets for the Deploy workflow: `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`,
  `DEPLOY_KNOWN_HOSTS` (output of `ssh-keyscan <host>`, so the host is verified).
- `deploy/.env` on the machine, with at least `POSTGRES_PASSWORD` and `SECRET_KEY`.

## Limits

- One machine, no zero-downtime switch: the stack restarts during an update.
- A database migration runs at server start and is not undone by a rollback: a release must
  keep the schema readable by the previous one.
- The deployment never prints the content of `.env`.

## Badge

The badge at the top of the README is the state of the last run of the Images workflow on
`main`, and links to the list of its runs. Change the address in the README if the repository
is renamed.
