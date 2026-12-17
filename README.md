# Fernandes Transports
The original static delivery message helper remains at `index.html`. The business workspace lives at `business/index.html`; Vercel redirects the root to `/business/` while GitHub Pages can continue serving the original helper.

## Banking
The business dashboard signs in with the existing Fernandes Finances Firebase Google provider, using session-only authentication. The Vercel domain must be listed in Firebase Authentication authorized domains. All business bank data comes from the existing finance server's read-only business endpoint. The server verifies owner identity and projects only explicitly assigned business/tax accounts. No Plaid credentials or direct financial Firestore access are included in this project. Account reassignment and bank synchronization are managed in Fernandes Finances. Reload here reads saved snapshots; no duplicate Plaid connections are created. Posted transactions, pending indicators, business classification rules, and monthly cash reporting are shown. Tax setup, detailed rules editing and mileage remain future work or are managed in the finance app.

Vercel: framework Other, repository root, no environment variables for this app. Do not place API credentials in public source.
