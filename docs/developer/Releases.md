# Releases and versions

- **Scope:** CI, Docker images, Android application
- **Feature:** SYS-RELEASE (images per commit and tag-driven release)

## Versioning convention

The project follows [Semantic Versioning](https://semver.org): `vMAJOR.MINOR.PATCH`.

| Part | Raised when |
|------|-------------|
| `MAJOR` | A change breaks what a user or a client relies on (API contract, stored data without a migration) |
| `MINOR` | A feature is added and nothing breaks |
| `PATCH` | A fix, nothing else changes |

A pre-release carries a suffix (`v1.2.0-rc.1`). The release is then published as a pre-release.

Only a tag of the form `vX.Y.Z` or `vX.Y.Z-suffix` makes a release. Tag a commit of `main`.

## Every merge to main: images

`.github/workflows/images.yml` runs on each push to `main`. It builds the server and the web
image **once**, tags them with the full commit SHA and pushes them to the GitHub container registry:

```
ghcr.io/<owner>/area-server:<commit sha>
ghcr.io/<owner>/area-web:<commit sha>
```

The registry is private like the repository: `docker login ghcr.io` with a token that can read
packages, then `docker pull ghcr.io/<owner>/area-server:<commit sha>`. The summary of each run
prints the exact command.

## A version tag: release

```
git tag v1.0.0 <commit of main>
git push origin v1.0.0
```

`.github/workflows/release.yml` then:

1. builds the Android application (`mobile.yml`);
2. **re-tags** (no rebuild) the images of that commit as `:1.0.0`, and fails with a clear
   message if there are none (the commit was not on `main`, or its Images run failed);
3. publishes a GitHub release that references both images, carries `area-mobile-android.apk`
   and lists the changes since the previous release (generated from the history).

## What is running?

The server tells which build it is:

```
GET /version
{ "version": "1.0.0", "commit": "1a2b3c4d5e6f..." }
```

- `commit` is the full SHA the image was built from. Each release names its commit, so the
  two are matched by comparing them.
- `version` is the release that was deployed (`1.0.0`): `deploy.sh` hands it to the server, and
  its check refuses a deployment that reports anything else. An image started on its own, without
  that, reports `git describe` of its build: the last tag, the commits since, the commit.
  The image also carries it in its labels (`org.opencontainers.image.version`,
  `org.opencontainers.image.revision`), readable with `docker inspect`.
- Outside CI (`docker compose up --build`), the version is `0.1.0` and the commit `unknown`.

## Limits

- The images are built on `main` only: a tag on another branch cannot be released.
- The release does not deploy anything: see [Deployment](Deployment.md).
- The web image has the public address of the API built in (repository variable `VITE_API_URL`).
  One image serves one address.
- The Android application is not versioned by the tag yet: the version in `pubspec.yaml` is
  edited by hand.
