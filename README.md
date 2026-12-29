# Online slot booking for a salon

## Deploy
1. Supabase (new project) > SQL Editor: paste all of `supabase/schema.sql`, Run once.
2. Edit `config.js` with your Project URL and anon/publishable key. NEVER the service_role key.
3. Push these files to the root of a GitHub repo. In Vercel import it: Framework "Other", no build command.
4. Supabase > Authentication > URL Configuration: set Site URL to your Vercel URL.
5. Sign up on the site, then run in SQL Editor:
   `update profiles set role='admin' where id=(select id from auth.users where email='you@example.com');`

## Test before going live
- Book a slot; try the same stylist and time from a second account (must be refused).
- Cancel; the slot must reappear.
- Admin: Complete, Mark paid; check revenue and payment history.
- Customer: review with photo; hide it in admin.
- As a normal customer open /admin.html (no panel should show).
- Check on a phone.

## Security
Row level security and database functions enforce access; hiding buttons is not the protection.
Before launch: enable CAPTCHA and a custom SMTP server in Supabase Auth, turn on MFA for your GitHub, Vercel and Supabase accounts.

## DevOps
Work on a branch, open a pull request, check the Vercel preview, then merge. Protect `main`.
Previews use the same database: use a second Supabase project for testing once real customers exist.
Back up the database regularly.

## Limits (not included)
Online payment, SMS/WhatsApp reminders, password reset screen, staff leave days, per-stylist hours.
Hours (10am-8pm) and timezone (IST) are fixed in code. Photos in the bucket stay reachable by direct link even if a review is hidden.
