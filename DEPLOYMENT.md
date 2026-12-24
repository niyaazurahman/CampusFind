# CampusFind Production Deployment Checklist

## Hosting requirements

- Run the Node.js application on a single persistent server or container.
- Use Node.js 22 or newer.
- Mount persistent storage at the paths configured by `CAMPUSFIND_DB_FILE` and `UPLOAD_DIR`.
- Keep the application process behind an HTTPS reverse proxy or platform load balancer.
- Provision enough disk for database backups and uploaded images.

## Backend deployment

- Run `npm run deploy:check`.
- Build with `npm run build`.
- Start with `npm run start`.
- The production server serves the compiled frontend and API from the same origin.
- Confirm `/api/health` returns HTTP 200.
- Confirm an SPA refresh at `/` and a query-string deep link such as `/?view=browse` returns the application.
- Verify the process exits when required production configuration is missing.

## Frontend deployment

- Deploy `dist/` together with `dist/server.cjs`.
- The frontend uses same-origin relative API paths, so no separate frontend API URL is required.
- If a separate frontend host is introduced, configure a deliberate CORS policy and set a frontend API base URL before deployment.
- Confirm CSS and JavaScript assets return HTTP 200 and that the browser has no 404 errors.

## Environment variables

- Copy `.env.example` to `.env` for local use or configure all values in the hosting provider.
- `JWT_SECRET`: required, random, at least 32 characters.
- `APP_URL`: canonical HTTPS application URL.
- `PORT`: listener port; the default is 3000.
- `NODE_ENV`: set to `production`.
- `CAMPUSFIND_DB_FILE`: persistent JSON database path.
- `UPLOAD_DIR`: persistent upload directory.
- Configure either `RESEND_API_KEY` or SMTP variables.
- Never commit `.env`, credentials, tokens, or private keys.

## Email configuration

- Configure `RESEND_API_KEY` or `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS`.
- Set `EMAIL_FROM` to a verified sender/domain.
- Verify registration verification and password-reset email delivery.
- Do not expose verification or reset tokens in production responses.
- Local demo-token fallback is development-only.

## File storage

- The application currently stores uploaded images on the local filesystem.
- Mount `UPLOAD_DIR` on persistent storage.
- Do not use ephemeral container filesystem storage.
- Back up uploads with the database.
- Restrict access to the upload directory and serve files through the application.
- For multi-instance or multi-region hosting, migrate uploads to object storage with signed URLs.

## Database and persistence

The current JSON-file database is suitable only for a small single-instance deployment with low write concurrency. It is not appropriate for horizontal scaling or high-concurrency production use.

- Keep `CAMPUSFIND_DB_FILE` on persistent storage.
- Do not deploy multiple instances that write to the same JSON file.
- Back up the file atomically and verify restoration periodically.
- Before migration, export a snapshot and preserve the existing file.
- Recommended migration: PostgreSQL or another managed relational database.
- Migration approach:
  1. Create a schema for users, items, claims, matches, notifications, and reports.
  2. Add a one-time import command that reads the existing JSON file.
  3. Validate counts and record IDs after import.
  4. Run the application against a staging database.
  5. Switch production only after backup and rollback verification.
  6. Keep the JSON file read-only as a rollback source until the migration is accepted.
- Do not migrate automatically during application startup.

## HTTPS and domain configuration

- Configure HTTPS certificates and force HTTP-to-HTTPS redirects.
- Set `APP_URL` to the exact canonical HTTPS domain.
- Configure DNS before the final cutover.
- Add security headers at the reverse proxy where appropriate.
- Ensure cookies/tokens are sent only over HTTPS in the production hosting environment.

## Backup and recovery

- Back up `CAMPUSFIND_DB_FILE` and `UPLOAD_DIR` on a schedule.
- Store backups outside the application host.
- Encrypt backups and restrict access.
- Test restore procedures regularly.
- Retain a rollback copy of the pre-migration JSON database.

## Monitoring and logging

- Monitor process health, memory, CPU, disk, and request latency.
- Alert on repeated 5xx responses, authentication failures, and storage errors.
- Preserve security-audit logs without logging passwords, tokens, or private claim details.
- Rotate and protect application logs.
- Configure uptime checks for `/api/health`.
