<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/2f0c0ff7-339d-4db5-9332-8e939624b155

Live website URL - https://campusfind-seven-psi.vercel.app/

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Copy [.env.example](.env.example) to `.env` and configure the required values.
3. Run the app:
   `npm run dev`

## Production

1. Configure all required variables from `.env.example`.
2. Generate a strong `JWT_SECRET` with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
3. Set `APP_URL` to the canonical HTTPS domain.
4. Set `CAMPUSFIND_DB_FILE` to a writable persistent path.
5. Run `npm run deploy:check`.
6. Run `npm run start`.

The server validates production configuration during startup and serves the compiled frontend from `dist`.
