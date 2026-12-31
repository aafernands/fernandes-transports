// Same-origin boundary for the finance application's business-only API.
// Vercel project identity is obtained only on the server. Firebase still
// verifies the original user's ID token and authorizes every business action.
const ORIGIN = 'https://fernandes-transports.vercel.app';
const UPSTREAM = 'https://fernandes-finances.vercel.app/api/business';
const ACTIONS = new Set([
  'businessSnapshot', 'businessSync', 'businessHistorySync', 'businessReview', 'businessSeen',
  'businessTaxSave', 'businessTaxRead', 'businessMileageRead',
  'businessMileageSave', 'businessMileageImport',
  'businessStatementPreview', 'businessStatementImport', 'businessStatementRemove',
]);
const json = (body, status = 200) => Response.json(body, {
  status,
  headers: { 'Cache-Control': 'no-store, private', 'X-Content-Type-Options': 'nosniff' },
});
const unavailable = () => json({
  code: 'BUSINESS_UPSTREAM_UNAVAILABLE',
  error: 'The secure finance connection is temporarily unavailable. Your saved records are unchanged unless a submitted update completed; reload before retrying a save.',
}, 502);

export function createProxy({
  getToken, requestUpstream = fetch, isProduction = () => process.env.VERCEL_ENV === 'production',
  log = (status) => console.warn('Business proxy upstream unavailable:', status),
} = {}) {
  return async function proxy(request) {
    if (!isProduction()) return json({ error: 'Business data is only available in production.' }, 503);
    // A read-only connectivity probe takes no user token, never reaches data
    // access and returns only whether the finance app issued its own auth denial.
    if (request.method !== 'GET' && request.method !== 'POST')
      return json({ error: 'Method not allowed.' }, 405);
    const probe = request.method === 'GET';
    let body = '{}';
    let authorization = '';
    if (!probe) {
      if (request.headers.get('origin') !== ORIGIN)
        return json({ error: 'Origin not allowed.' }, 403);
      authorization = request.headers.get('authorization') || '';
      if(authorization==='Bearer workspace-session-v1-cookie'){
        const values=(request.headers.get('cookie')||'').split(';').map(v=>v.trim()).filter(v=>v.startsWith('__Host-alex-transports='));
        const grant=values.length===1?values[0].slice('__Host-alex-transports='.length):'';
        if(!/^[A-Za-z0-9_-]{43}$/.test(grant))return json({error:'Sign in again.'},401);
        authorization='Workspace '+grant;
      }else if (!/^Bearer [A-Za-z0-9_.-]{20,8192}$/.test(authorization))
        return json({ error: 'Sign in again.' }, 401);
      if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || ''))
        return json({ error: 'Invalid content type.' }, 415);
      if (Number(request.headers.get('content-length') || 0) > 650000)
        return json({ error: 'Request too large.' }, 413);
      try { body = await request.text(); } catch { return json({ error: 'Invalid request.' }, 400); }
      const bytes = Buffer.byteLength(body, 'utf8');
      if (bytes > 650000) return json({ error: 'Request too large.' }, 413);
      let data;
      try { data = JSON.parse(body); } catch { return json({ error: 'Invalid request.' }, 400); }
      if (!data || typeof data !== 'object' || Array.isArray(data) ||
          !ACTIONS.has(data.action) || !/^20\d{2}-(0[1-9]|1[0-2])$/.test(data.month || ''))
        return json({ error: 'Invalid business request.' }, 400);
      if (!['businessMileageImport', 'businessStatementPreview', 'businessStatementImport'].includes(data.action) && bytes > 12000)
        return json({ error: 'Request too large.' }, 413);
    }
    try {
      const token = await getToken();
      if (typeof token !== 'string' || !token) { log('missing_project_identity'); return unavailable(); }
      const headers = {
        Origin: ORIGIN, 'Content-Type': 'application/json', Accept: 'application/json',
        'x-vercel-trusted-oidc-idp-token': token,
      };
      if (!probe) headers.Authorization = authorization;
      const response = await requestUpstream(UPSTREAM, {
        method: 'POST', headers, body, redirect: 'manual',
        cache: 'no-store', signal: AbortSignal.timeout(probe ? 12000 : 120000),
      });
      // Only recognize a response from the application's business API.
      // Vercel protection errors or HTML login screens must not sign the user out.
      if (response.headers.get('access-control-allow-origin') !== ORIGIN ||
          !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || '') ||
          response.status < 200 || response.status >= 500 ||
          (response.status >= 300 && response.status < 400)) {
        // The finance app itself can return safe 5xx JSON (e.g. setup-required).
        // Preserve that response when it has the business API's exact CORS header.
        if (!(response.status >= 500 && response.headers.get('access-control-allow-origin') === ORIGIN &&
              /^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || ''))) {
          log(response.status); return unavailable();
        }
      }
      const value = await response.json();
      if (!value || typeof value !== 'object' || Array.isArray(value)) { log('invalid_json'); return unavailable(); }
      if (probe) {
        if (response.status === 401 && value.error === 'Sign in again.')
          return json({ connection: 'ready', firebaseAuthorization: 'required' });
        log('probe_unexpected_status'); return unavailable();
      }
      return json(value, response.status);
    } catch {
      log('request_failed');
      return unavailable();
    }
  };
}

const handler = createProxy({
  getToken: async () => {
    const { getVercelOidcToken } = await import('@vercel/oidc');
    return getVercelOidcToken();
  },
});
export default { fetch: handler };
