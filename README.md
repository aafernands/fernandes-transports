# Fernandes Transports
The original static delivery message helper remains at `index.html`. The business workspace preview lives at `business/index.html`; Vercel redirects the root to `/business/` while GitHub Pages can continue serving the original helper.

## Preview
No live financial data, authentication credentials, or API secrets are included. Values intentionally display unavailable, not zero. Delivery message editing and copying works without a bank connection.

## Next: secure business integration
Use the existing Fernandes Finances Firebase-authenticated owner identity and Plaid backend. Expose a dedicated read-only endpoint that verifies the owner token and projects only server-assigned business accounts and posted business transactions; fail closed for unknown classifications. Exclude personal, unassigned and unrelated account metadata before responding. Do not give the public dashboard Plaid secrets or direct Firestore access to financial records. Use explicit origin allowlisting for the deployed business site. Owner draws and matched internal transfers must not inflate revenue or operating expenses. Keep bank linking and account assignment in the existing authenticated finances workspace until a scoped management API is ready.

Vercel import: use Framework Preset Other, repository root, no environment variables for this preview. Do not place API credentials in public source.
