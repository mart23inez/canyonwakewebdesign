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

Uses Web3Forms (free plan, 250 submissions a month). Submissions are emailed to `canyonwakewebdesign@gmail.com`.

A new frontend must keep these, or the form breaks:

1. A `<form>` with `id="mockup-form"`, `action="https://api.web3forms.com/submit"` and `method="POST"`.
2. Hidden inputs inside it:
   ```html
   <input type="hidden" name="access_key" value="(the real key, already in index.html)">
   <input type="hidden" name="subject" value="New mockup request from canyonwakewebdesign.com">
   <input type="hidden" name="from_name" value="Canyon Wake website">
   <input type="checkbox" name="botcheck" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
   ```
   The `botcheck` box is a spam trap. Hide it off-screen with CSS (for example `.hp{position:absolute;left:-9999px}`), not with `display:none`.
3. Fields, by `name`: `name` (required), `business` (required), `email` (required, type email), `phone`, `main_action`, `link`, `message`. Labels and layout can change freely. Keep the names, because the emails and any later automation read them.
4. A submit button: `<button type="submit">`.
5. A status element: `<p id="form-status" role="status" hidden></p>` inside the form.
6. Load the handler at the end of `<body>`: `<script src="contact.js"></script>`. Don't edit `contact.js` for looks. Style the status with `#form-status[data-kind="ok"]`, `[data-kind="error"]` and `[data-kind="pending"]`.

The access key is public by design, so it's safe in the HTML.

## Sample sites

`samples/barber.html`, `samples/tacos.html` and `samples/yard.html` share `samples/sample.css` and `samples/sample.js`. Each is a made-up business and must keep its "Sample site" banner.

## Deploying

Send the new files to Claude. Claude checks them (links, form, phone layout), commits and pushes to `main`. GitHub Pages updates in about a minute.
