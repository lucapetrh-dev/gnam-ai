# Gnam!

Private daily nutrition diary for food.lucapetracca.com. Set manual targets, record meal totals and water, and reuse saved foods or whole recipes by weight. Enter the total nutrients for the entire cooked yield when saving a recipe. A 150 g portion of 600 g consumes a quarter of those nutrients.

## Local development

Use Node 24 and npm ci, then npm run dev. Open http://127.0.0.1:3000 using the numeric address. Only local development skips the Access check. Never expose the development server through a proxy. The diary starts empty. Dates default to Europe/Rome. Set DIARY_DIR to isolate test data.

Run npm test, npm run typecheck and npm run build before review.

## Private deployment

Create an owner-only Cloudflare Access application for the entire hostname before configuring DNS. Set ACCESS_ISSUER (team HTTPS origin without trailing slash), ACCESS_AUDIENCE, OWNER_EMAIL, TUNNEL_IMAGE (approved digest) and TUNNEL_TOKEN outside the repository. Route the dedicated tunnel to http://app:3000 with a fallback 404. Run docker compose -f deploy/compose.yml up -d --build on the private host. No host port is published. Check anonymous access is denied and the owner can save and reload.

Before real use, configure nightly encrypted off-host backups of the diary volume. Stop the app before copying the entire volume, restart it after the copy and check SQLite integrity on the restored copy in a separate volume. Verify the saved version and meal counts. Keep the prior image and matching backup for rollback.

This increment covers manual entry. Ingredient assembly, automatic recognition, secondary nutrients, background sync and automated deployment and backups remain outside this build.
