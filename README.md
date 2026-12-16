# Gnam!

Private daily nutrition diary for food.lucapetracca.com. Set manual targets, record meal totals and water, and reuse saved foods or whole recipes by weight. Build recipes from library ingredients and enter the cooked yield. Ingredient quantities are copied into each recipe. A dash means some meals lack that nutrient. A 150 g portion of 600 g consumes a quarter of those nutrients.

## Local development

Use Node 24 and npm ci, then npm run dev. Open http://127.0.0.1:3000 using the numeric address. Only local development skips the Access check. Never expose the development server through a proxy. The diary starts empty. Dates default to Europe/Rome. Set DIARY_DIR to isolate test data.

Install Chromium with npx playwright install chromium. Run npm run e2e, npm test, npm run typecheck and npm run build before review.

## Private deployment

Create an owner-only Cloudflare Access application for the entire hostname before configuring DNS. Set ACCESS_ISSUER (team HTTPS origin without trailing slash), ACCESS_AUDIENCE, OWNER_EMAIL, TUNNEL_IMAGE (approved digest) and TUNNEL_TOKEN outside the repository. Route the dedicated tunnel to http://app:3000 with a fallback 404. Run docker compose -p gnam -f deploy/compose.yml up -d --build on the private host. No host port is published. Check anonymous access is denied and the owner can save and reload.

## Backups and recovery

Install at /opt/gnam. Use a dedicated initialized off-host Restic repository. Set RESTIC_REPOSITORY, RESTIC_PASSWORD_FILE and required provider and Compose variables in /etc/gnam-backup.env with owner-only permissions. Install the two deploy/gnam-backup units under /etc/systemd/system, reload systemd, start gnam-backup.service and check its journal before enabling gnam-backup.timer. Only start after the first diary read. Monitor job failures and storage usage. No automatic snapshot pruning is enabled.

Restore into an empty private directory with restic restore latest --tag gnam --target "$stage" where stage is the absolute directory path. From the repository run node scripts/snapshot.mjs "$stage/diary.sqlite" "$stage/verified.sqlite" with Node 24. This checks database integrity and the document shape and refuses to overwrite a file. Load the verified file as diary.sqlite in a fresh volume owned by the container user. Compare version, meal counts and totals before switching. Preserve the old volume with its matching image for rollback.

Photo recognition, background sync and unattended releases are outside this build.
