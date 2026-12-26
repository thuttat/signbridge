# SignBridge Backend

REST API for [SignBridge](../README.md), an app for learning and practising Vietnamese Sign Language. Built with FastAPI, SQLAlchemy, Alembic and PostgreSQL, with S3-compatible object storage for video and motion files.

## Features

| Area | What it does |
| --- | --- |
| Auth | Email/password and Google sign-in, rotating refresh tokens, password reset |
| Dictionary and learning | Sign categories and catalog, motion metadata, flashcard deck and progress |
| Text to sign | Rule-based Vietnamese text to sign sequence, community translation review |
| Contributions | Consent per purpose, direct-to-storage upload, QA review, points and Reward Pro |
| Motion jobs | A separate worker turns approved videos into pose data for admin review |
| Organizations (B2B) | Roles, seat limits, classes, assignments and results |
| Payments | VNPay checkout and IPN callback |

Sign recognition runs on the client. The backend only stores the feedback that users send.

## Architecture

```mermaid
flowchart LR
    Client["Web / PWA / Android app<br/>React, Capacitor, MediaPipe"]
    Proxy["Reverse proxy<br/>api.signbridge.id.vn"]
    API["FastAPI application<br/>/api/v1"]
    DB[("PostgreSQL<br/>metadata and business data")]
    S3[("S3-compatible storage<br/>video, motion, avatar")]
    Worker["Motion worker<br/>MediaPipe on CPU"]
    VNPay["VNPay"]
    Google["Google public keys"]
    SMTP["SMTP server"]

    Client -->|HTTPS, JSON| Proxy --> API
    Client -->|"presigned PUT / GET"| S3
    API --> DB
    API -->|"sign URLs, check objects"| S3
    API -->|verify ID token| Google
    API -->|password reset mail| SMTP
    Client -->|redirect to pay| VNPay
    VNPay -->|IPN callback| Proxy
    Worker -->|claim jobs| DB
    Worker -->|"read video, write pose"| S3
```

### Video upload flow

Video bytes never pass through the API.

```mermaid
sequenceDiagram
    participant C as Client
    participant A as API
    participant S as Object storage
    C->>A: POST /contributions
    A-->>C: id, status = draft
    C->>A: POST /contributions/{id}/consents
    C->>A: POST /contributions/{id}/media/presign
    A-->>C: uploadUrl, mediaId
    C->>S: PUT file to uploadUrl
    C->>A: POST /contributions/{id}/media/complete
    A->>S: HEAD object
    S-->>A: size, ETag
    A-->>C: status = uploaded
```

See the [object storage contract](../docs/OBJECT_STORAGE_CONTRACT.md) for limits, key layout and error codes.

## Design decisions

| Decision | Reason | Trade-off |
| --- | --- | --- |
| Presigned uploads to private storage | Keeps large files off the API server | The API must verify the object after upload |
| Short-lived JWT access token and opaque refresh token, stored hashed and rotated | Sessions can be revoked, and reuse of an old refresh token revokes all sessions of the user | A client must not send the same refresh token twice |
| Client request IDs backed by unique constraints | A retried request does not create a second record | Clients have to generate and keep the key |
| Points stored as a ledger; balance is the sum of entries | Every change can be traced | The balance is computed on read |
| Motion extraction in a separate worker, with job leases | Video processing does not block web requests | The worker has to be deployed and supervised on its own |
| Composite foreign keys with `organization_id` | The database rejects links across organizations | More verbose models |

## Code layout

```
app/
  api/v1/     HTTP routes
  services/   business rules
  models/     SQLAlchemy models
  schemas/    request and response models
  core/       config, security, errors, logging, rate limit
alembic/      migrations
ops/          worker, backup, smoke test and other operational scripts
tests/        pytest suite
loadtest/     Locust scenario
```

Database diagrams are in [docs/erd.md](../docs/erd.md).

## Run locally

You need Python 3.12 and PostgreSQL 16. Run these from `backend/`.

```sh
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # then set DATABASE_URL and JWT_SECRET
alembic upgrade head
python -m app.db.seed_catalog      # small sample catalog
uvicorn app.main:app --reload
```

Interactive API docs are at <http://localhost:8000/docs> (disabled when `ENV=production`).

### With Docker

Create `.env` as above, then:

```sh
docker compose up -d --build
docker compose exec backend alembic upgrade head
```

The database password in `docker-compose.yml` is for local development only.

## Configuration

All settings are in [`app/core/config.py`](app/core/config.py).

| Variable | Purpose |
| --- | --- |
| `ENV` | `local`, `staging` or `production` |
| `DATABASE_URL` | Required, for example `postgresql+psycopg://user:password@host:5432/signbridge` |
| `JWT_SECRET` | Required; at least 32 random characters in production |
| `CORS_ORIGINS` | Comma-separated list of allowed origins |
| `GOOGLE_CLIENT_IDS` | Accepted Google OAuth client IDs |
| `S3_ENDPOINT_URL`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` | Object storage |
| `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_RETURN_URL` | Payments |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` | Password reset mail |

With `ENV=production` the app refuses to start if key security settings are missing or weak.

## API conventions

- Base path: `/api/v1`. JSON fields are camelCase.
- Successful responses use a `data` / `meta` envelope; failures use `error` / `meta`.
- Authenticated requests send `Authorization: Bearer <access token>`.
- Each response carries an `X-Request-Id` header that also appears in the logs.

## Tests

```sh
pip install pytest
python -m pytest
```

Tests use a temporary SQLite database by default. To run them on PostgreSQL, set `TEST_DATABASE_URL` to a database whose name ends in `_test`; the suite drops its tables.

## Known limitations

- Rate limits and login-failure counters are kept in process memory, so they reset on restart and are not shared between instances.
- The motion worker is not part of `docker-compose.yml`; it has its own [Dockerfile](ops/Dockerfile.motion-worker).
- VNPay defaults to the sandbox payment URL.