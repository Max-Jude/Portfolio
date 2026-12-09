# Automation functions (one-time setup)

Small server functions. Names must match exactly: `cv-import`, `github-sync`, `notify-message`, `submit-message`.

**Deploy** (Supabase dashboard → Edge Functions → Deploy a new function → Via Editor): create each one, paste the matching `index.ts`, and **turn OFF "Verify JWT"** (the functions check access themselves). With the CLI: `supabase functions deploy <name> --no-verify-jwt`.

**Secrets** (Edge Functions → Secrets):

| Secret | Used by | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | cv-import | From console.anthropic.com (pay-as-you-go, about a cent or two per CV) |
| `AUTOMATION_SECRET` | github-sync, notify-message | Any long random string you invent |
| `RESEND_API_KEY` | notify-message | From resend.com (free tier) |
| `NOTIFY_EMAIL` | notify-message | Must be the email you signed up to Resend with (until you verify a domain) |
| `GITHUB_TOKEN` | github-sync | Optional, avoids GitHub rate limits |

**Email alerts**: Database → Webhooks → Create: table `contact_messages`, event `Insert`, type Supabase Edge Function → `notify-message`, add HTTP header `x-automation-secret` = your secret.

**Automatic GitHub sync**: Integrations → Cron → Create job: every 6 hours, type Supabase Edge Function → `github-sync`, method POST, add header `x-automation-secret` = your secret.

## Contact form spam protection (Cloudflare Turnstile)

1. Cloudflare dashboard → Turnstile → Add widget (free). Add your site's domain. Copy the **Site key** and **Secret key**.
2. Deploy `submit-message` (same steps as above, but leave **Verify JWT ON**). Secrets: `TURNSTILE_SECRET_KEY` = the secret key; optional `ALLOWED_ORIGINS` = `https://yourdomain.com`.
3. In your host (Vercel → Settings → Environment Variables) add `VITE_TURNSTILE_SITE_KEY` = the site key, then redeploy. The form now shows the check and sends messages through `submit-message`. Email alerts keep working.
4. Test the form once. When it works, run this in the SQL Editor to refuse direct writes from the browser, so bots can't skip the check:

```sql
INSERT INTO settings (key, value) VALUES ('contact_protected', 'true'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = 'true'::jsonb;
```

To undo, set it to `'false'::jsonb`. Do this only after step 3, or the form will stop working.
