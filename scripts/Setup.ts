import { generateKeyPairSync, randomBytes } from "node:crypto";
import { chmodSync, existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const envPath = resolve(process.cwd(), ".env");

if (existsSync(envPath)) {
  console.error(".env already exists. Refusing to overwrite.");
  process.exit(1);
}

const randomB64 = (bytes: number) => randomBytes(bytes).toString("base64");
const randomHex = (bytes: number) => randomBytes(bytes).toString("hex");

const { publicKey, privateKey } = generateKeyPairSync("ed25519", {
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

const jwtPrivateKey = Buffer.from(privateKey, "utf8").toString("base64");
const jwtPublicKey = Buffer.from(publicKey, "utf8").toString("base64");

const pgPassword = randomHex(16);
const mongoPassword = randomHex(16);
const authSecret = randomB64(32);
const dataKey = randomB64(32);
const tokenSecret = randomB64(32);
const tickSecret = randomB64(32);

const lines = [
  "APP_NAME=IdleDesk",
  "NEXT_PUBLIC_APP_NAME=IdleDesk",
  "APP_URL=http://localhost:3000",
  "ALLOWED_ORIGIN=http://localhost:3000",
  "CLIENT_PORT=3000",
  "PORT=8080",
  "",
  "POSTGRES_USER=idledesk",
  `POSTGRES_PASSWORD=${pgPassword}`,
  "POSTGRES_DB=idledesk",
  `DATABASE_URL=postgresql://idledesk:${pgPassword}@postgres:5432/idledesk?schema=public`,
  `DIRECT_URL=postgresql://idledesk:${pgPassword}@postgres:5432/idledesk?schema=public`,
  "MONGO_INITDB_ROOT_USERNAME=idledesk",
  `MONGO_INITDB_ROOT_PASSWORD=${mongoPassword}`,
  `MONGODB_URI=mongodb://idledesk:${mongoPassword}@mongodb:27017/idledesk?authSource=admin`,
  "MONGODB_DB=idledesk",
  "",
  `AUTH_SECRET=${authSecret}`,
  `JWT_PRIVATE_KEY=${jwtPrivateKey}`,
  `JWT_PUBLIC_KEY=${jwtPublicKey}`,
  "JWT_ISSUER=idledesk-client",
  "JWT_AUDIENCE=idledesk-server",
  "",
  `DATA_KEY=${dataKey}`,
  "DATA_KEY_VERSION=1",
  `TOKEN_SECRET=${tokenSecret}`,
  `TICK_SECRET=${tickSecret}`,
  "TICK_INTERVAL_SECONDS=60",
  "EMAIL_DAILY_CAP=300",
  "TRUSTED_PROXY_HOPS=1",
  "API_MODE=http",
  "API_URL=http://server:8080",
  "",
  "ALLOW_SIGNUP=true",
  "ALLOW_UNVERIFIED_SIGNUP=true",
  "",
  "AUTH_GOOGLE_ID=",
  "AUTH_GOOGLE_SECRET=",
  "CLOUDINARY_CLOUD_NAME=",
  "CLOUDINARY_API_KEY=",
  "CLOUDINARY_API_SECRET=",
  "BREVO_API_KEY=",
  "BREVO_SENDER_EMAIL=",
  "BREVO_SENDER_NAME=",
  "EMAIL_LOGO_URL=",
  "",
];

writeFileSync(envPath, lines.join("\n"), { encoding: "utf8", mode: 0o600 });
try {
  chmodSync(envPath, 0o600);
} catch {
}

console.log("Created .env with fresh secrets and Ed25519 key pair.");
