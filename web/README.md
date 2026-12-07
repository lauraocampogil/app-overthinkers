# Okio landing: go live and take Founder pass payments

1. **Stripe Payment Link** (stripe.com → Payment Links → New)
   - Product: "Okio Founder pass", one-time price **€19**.
   - Limit the number of payments to **200** (Advanced options → limit payments).
   - Collect the customer's email.
   - After payment → "Don't show confirmation page" → redirect to `https://YOUR-DOMAIN/#founder`.
   - Copy the link into `CONFIG.stripeLink` in `index.html`.

2. **Supabase waitlist**
   - Run `arc_waitlist.sql` in the SQL editor (you can use Okio's project or a new one).
   - Put the project URL and the anon key into `CONFIG.supabaseUrl` and `CONFIG.supabaseAnonKey`.

3. **Launch date**: set `CONFIG.launch` (shown in the pricing box and the FAQ). The refund promise depends on it.

4. **Deploy**: drag the folder into Vercel or Netlify, or `npx vercel` in this folder. Point arcmode.app at it.

5. **Creator links**: give each creator `https://YOUR-DOMAIN/?ref=their-name`. The waitlist records the source, so you can see who brings sign-ups.

Before going live, add proper Terms, Privacy and refund pages (Okio's `web/` folder has templates you can adapt).
