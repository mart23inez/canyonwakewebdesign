# Canyon Wake Web Design: backend notes

Hand this file to whoever builds the frontend (ChatGPT or anyone else) so the working parts keep working.

## Hosting

- Cloudflare Workers (static assets), free plan. Deploys automatically from repo `mart23inez/canyonwakewebdesign`, branch `main`, on every push. A deploy takes about a minute.
- `wrangler.jsonc` tells Cloudflare to serve the repo root as the site. `.assetsignore` keeps repo-only files (this file, config) from being served. **Never delete or rename `wrangler.jsonc` or `.assetsignore`.** If you add a new repo-only file (notes, drafts), add its name to `.assetsignore` so it isn't public.
- GitHub Pages is turned off. Don't turn it back on, and don't add a `CNAME` file.
- Everything is static files. No build step, no server code. Any `.html` file in the repo is served, and `page.html` is also reachable at `/page`.
- `www.canyonwakewebdesign.com` and `http://` both redirect (301) to `https://canyonwakewebdesign.com`, set in Cloudflare (Redirect Rules and "Always Use HTTPS").

## DNS (Cloudflare, domain registered at Porkbun)

Nameservers moved from Porkbun to Cloudflare on 2026-12-07. Edit DNS in Cloudflare, not Porkbun.

| Type | Host | Value | Purpose |
|---|---|---|---|
| (managed by Cloudflare) | (root) | Worker custom domain | The website |
| CNAME or A, proxied | www | (any; traffic never reaches it) | Only exists so the www redirect rule runs |
| MX | (root) | fwd1.porkbun.com (10) / fwd2.porkbun.com (20) | Email forwarding |
| TXT | (root) | v=spf1 include:_spf.porkbun.com ~all | Email forwarding |
| TXT | _github-pages-challenge-mart23inez | (verification code) | Keeps the domain verified to this GitHub account. Keep it. |
| TXT x2 | _acme-challenge | (old codes) | Leftover from Porkbun SSL. Safe to delete. |

## Email

- Public address: `hello@canyonwakewebdesign.com`
- Forwards (Porkbun, free) to `canyonwakewebdesign@gmail.com`.
- Replies currently go out from the Gmail address.

## Contact form

Uses Web3Forms (free plan, 250 submissions a month). Submissions are emailed to `canyonwakewebdesign@gmail.com`. Web3Forms only accepts submissions from a real browser on the free plan, so test it by filling out the live form.

A new frontend must keep these, or the form breaks:

1. A `<form>` with `id="mockup-form"`, `method="post"`, `action="https://api.web3forms.com/submit"` and the attribute `data-live-contact`.
2. Inside it, a `[data-form-fallback]` block (shown when JavaScript is off: links to email and the privacy policy) and a `[data-form-ready] hidden` block that holds the real form.
3. Hidden inputs inside the ready block:
   ```html
   <input type="hidden" name="access_key" value="(the real key, already in index.html)">
   <input type="hidden" name="subject" value="Canyon Wake website: Free mockup request">
   <input type="hidden" name="from_name" value="Canyon Wake website">
   <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" hidden>
   ```
   `botcheck` is a spam trap. If it is checked, `contact.mjs` refuses to send.
4. Fields, by `name`: `name` (required), `business` (required), `email` (required, type email), `phone`, `action` (required select), `plan`, `link`, `notes`. Labels and layout can change freely. Keep the names, because the emails read them.
5. A submit button (`<button type="submit" disabled>`; the script enables it) and a status line `<p role="status" aria-live="polite">`.
6. Load the handler in `<head>`: `<script type="module" src="contact.mjs"></script>`. Don't edit `contact.mjs` for looks. On success it clears the form; on failure it keeps what the visitor typed and points them to hello@.
7. Link the privacy policy (`/privacy`) next to the form and in the footer of every page. California law (CalOPPA) requires it because the form collects personal information. If the form fields or providers change, update `privacy.html` to match.

The access key is public by design, so it's safe in the HTML.

## Sample sites

`barber.html`, `detailing.html`, `landscaping.html` and `venue.html` are fictional demo businesses with their own CSS and JS (`ortega.*`, `apex.*`, `fieldstone.*`, `venue.*`). Each must keep its "fictional" banner. Fonts are open-source (licenses in `fonts/`); photos are credited on `credits.html`.

## Routing files

- `_redirects`: old `/samples/...` and `/demo` links redirect to the current demos. Cloudflare reads this file; it is not served.
- `_headers`: security headers for every page. Cloudflare reads this file; it is not served.
- `404.html`: shown for missing pages (`not_found_handling` in `wrangler.jsonc`).
- `sitemap.xml` and `robots.txt`: update `sitemap.xml` when a page is added or removed.

## Previews (test before going live)

- Push changes to the `preview` branch first. Cloudflare builds it automatically (about a minute) at https://preview-canyonwakewebdesign.canyonwakewebdesign.workers.dev
- That address always shows the latest commit on `preview`. It is public but marked noindex; don't share it.
- The contact form on the preview is the real Web3Forms form: test submissions go to the Gmail inbox and count toward the monthly limit.
- When Derick approves the preview, merge `preview` into `main` to go live.
- `wrangler.jsonc` must keep the empty `"previews": {}` block. Without it, preview builds fail.

## Deploying

Send the new files to Claude. Claude checks them (links, form, phone layout, accessibility), pushes to `preview` for Derick to try, then merges to `main` after his approval. Cloudflare deploys in about a minute.
