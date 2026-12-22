# IdleDesk setup

Put values in `client/.env.local` and `server/.env`. Never commit them or paste them into an agent chat. Check that both are git ignored.

## 1. Tools
Git, Bun, Rust (rustup), Docker, OpenSSL (Git Bash on Windows includes it).

## 2. Generate secrets
Run each command once per secret.

```bash
openssl rand -base64 32    # AUTH_SECRET, DATA_KEY, TOKEN_SECRET, TICK_SECRET (different each time)
openssl genpkey -algorithm ED25519 -out Private.pem
openssl pkey -in Private.pem -pubout -out Public.pem
openssl base64 -A -in Private.pem    # JWT_PRIVATE_KEY (client only)
openssl base64 -A -in Public.pem     # JWT_PUBLIC_KEY (server only)
```
Delete both `.pem` files afterwards. Back up `DATA_KEY`: without it, encrypted data cannot be read.

## 3. Services
- **Supabase:** create a development project. Copy the pooled connection string to `DATABASE_URL` and the direct (or session) one to `DIRECT_URL`.
- **MongoDB Atlas:** create a cluster and a database user limited to one database. Allow your IP. Set `MONGODB_URI` and `MONGODB_DB`.
- **Google Cloud:** create an OAuth web client. Add the redirect URI `http://localhost:3000/api/auth/callback/google`, plus your live domain later. Set `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.
- **Brevo:** verify a sender, create an API key. Set `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`.
- **Cloudinary:** copy the cloud name, API key and secret.

## 4. client/.env.local
```
APP_NAME=IdleDesk
NEXT_PUBLIC_APP_NAME=IdleDesk
APP_URL=http://localhost:3000
DATABASE_URL=
DIRECT_URL=
AUTH_SECRET=
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
API_MODE=mock
API_URL=http://localhost:8080
JWT_PRIVATE_KEY=
JWT_ISSUER=idledesk-client
JWT_AUDIENCE=idledesk-server
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
BREVO_API_KEY=
BREVO_SENDER_EMAIL=
BREVO_SENDER_NAME=IdleDesk
```

## 5. server/.env
```
APP_NAME=IdleDesk
APP_URL=http://localhost:3000
PORT=8080
MONGODB_URI=
MONGODB_DB=idledesk
JWT_PUBLIC_KEY=
JWT_ISSUER=idledesk-client
JWT_AUDIENCE=idledesk-server
DATA_KEY=
DATA_KEY_VERSION=1
TOKEN_SECRET=
TICK_SECRET=
TICK_INTERVAL_SECONDS=60
BREVO_API_KEY=
BREVO_SENDER_EMAIL=
BREVO_SENDER_NAME=IdleDesk
EMAIL_DAILY_CAP=300
ALLOWED_ORIGIN=http://localhost:3000
TRUSTED_PROXY_HOPS=0
EMAIL_LOGO_URL=
```
`JWT_ISSUER` and `JWT_AUDIENCE` must match in both files. Set `TRUSTED_PROXY_HOPS` to match your host when deployed.

## 6. Run
These work after phases 1 and 2 are built.

```bash
cd server && cargo run
cd client && bun install && bunx prisma migrate dev && bun run dev
```
Set `API_MODE=http` once phase 3 connects the two.