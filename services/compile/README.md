# Compile service

The pinned DartPad `dart_services` (ADR-003), with Caddy in front of it. Caddy exposes only the public `/artifacts/*`, `/healthz`, and the allowlisted `/api/v3/*` endpoints, and those endpoints need the `X-Compile-Token` header.

| File                 | What                                                                              |
| -------------------- | --------------------------------------------------------------------------------- |
| `pin.json`           | The pin: dart-pad commit, Flutter/Dart/engine versions. One source of truth       |
| `flutter.Dockerfile` | Flutter base image at the exact tag (from the R0 spike)                           |
| `Dockerfile`         | Our layer: upstream image + Caddy + `entrypoint.sh`                               |
| `Caddyfile`          | What's exposed                                                                    |
| `cloudrun.yaml`      | Cloud Run service (rendered and applied by `.github/workflows/compile-image.yml`) |

## Local

```sh
docker compose -f services/compile/docker-compose.yml up --build -d   # http://localhost:8085, ready in ~20 s
COMPILE_SERVICE_TOKEN=local-dev-compile-token node scripts/check-compile-health.mjs
```

This needs the pinned base image `4rge/dart-services:8f0ff6e-3.47.5`. Build it as described in `spikes/r0-compile/RESULTS.md` → Reproduce, with `services/compile/flutter.Dockerfile` as the base.

## 👤 One-time Google Cloud setup (staging)

Replace `PROJECT`, `REGION` (e.g. `europe-west1`) and `REPO` (e.g. `4rge`).

```sh
gcloud services enable run.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com iamcredentials.googleapis.com --project PROJECT
gcloud artifacts repositories create REPO --repository-format=docker --location=REGION --project PROJECT

# The shared token. Put the same value in Vercel as COMPILE_SERVICE_TOKEN.
openssl rand -hex 32 | tr -d '\n' | gcloud secrets create compile-service-token --data-file=- --project PROJECT

# The deploy identity GitHub Actions uses
gcloud iam service-accounts create gha-deploy --project PROJECT
SA=gha-deploy@PROJECT.iam.gserviceaccount.com
for role in roles/run.admin roles/artifactregistry.writer roles/iam.serviceAccountUser roles/secretmanager.secretAccessor; do
  gcloud projects add-iam-policy-binding PROJECT --member="serviceAccount:$SA" --role="$role"
done
# Cloud Run's runtime identity (default compute SA) must read the secret too
PROJECT_NUMBER=$(gcloud projects describe PROJECT --format='value(projectNumber)')
gcloud secrets add-iam-policy-binding compile-service-token --project PROJECT \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" --role=roles/secretmanager.secretAccessor
```

Then pick **one** way for GitHub Actions to authenticate:

- **Workload Identity Federation (no key file).** Follow [google-github-actions/auth → "Workload Identity Federation through a Service Account"](https://github.com/google-github-actions/auth#workload-identity-federation-through-a-service-account) for repo `cockedBucks/4rge`. Then set the repo **variables** `GCP_WORKLOAD_IDENTITY_PROVIDER` and `GCP_SERVICE_ACCOUNT`.
- **Key file.** Run `gcloud iam service-accounts keys create key.json --iam-account=$SA`, store the contents as the repo **secret** `GCP_SA_KEY`, and delete `key.json`.

Repo **variables** (GitHub → Settings → Secrets and variables → Actions → Variables):

- `GCP_PROJECT_ID`
- `GCP_REGION`
- `GCP_AR_REPO`
- optionally `COMPILE_SERVICE_NAME` (default `compile-staging`)

Then run the `compile-image` workflow (Actions → compile-image → Run workflow). It prints the service URL. That URL is `COMPILE_SERVICE_URL`, and `<url>/artifacts` is `NEXT_PUBLIC_COMPILE_ARTIFACTS_URL`.

## Warm before class

The service needs about 21 s to become ready, and it scales to zero when idle. Before class, run:

```sh
gcloud run services update compile-staging --min-instances=1 --region REGION --project PROJECT
```

Afterwards, run the same command with `--min-instances=0`. R8's "Go live" will automate this (doc 09).
