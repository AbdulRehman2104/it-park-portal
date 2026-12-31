# Going online

The finished website is the folder `dist/`: about 550 MB in 6,800 files, no server program, no database. It runs on any web host. One address is enough for everything.

## How it is set up: GitHub Pages, automatic

The portal lives at **https://tour.hubitstudio.com** (repository `AbdulRehman2104/it-park-portal`). GitHub fetches the published version of all tours, builds the portal, checks it and puts it online (`.github/workflows/deploy.yml`).

**Updating:**

- **The portal itself:** push to `main` of this repository. The site updates by itself.
- **One of the tours:** push the tour to its own repository. GitHub looks every 15 minutes whether a tour has a new version and then updates the portal by itself (`.github/workflows/check-tours.yml`). GitHub may start this a while later when it is busy.
- **At once instead of waiting:** **Actions > Deploy portal > Run workflow**.
- **If a building looks different now:** the pictures and films on the homepage are made here. Run `npm run visuals it-park-01` (or `it-park-02`, `it-park-03`), then push.

A version that does not pass the checks does not go online; the last good one stays. After three failed tries the automatic check leaves that version alone.

After 60 days without any change in this repository GitHub pauses the automatic check. **Run workflow** (see above) updates the portal and switches the check on again.

**The address:** the DNS record `tour` (CNAME to `abdulrehman2104.github.io`) has existed since the Ibn-e-Adam tour went online and stays as it is. In GitHub the name belongs to one repository only: this one, under **Settings > Pages > Custom domain**. No other repository may contain a `CNAME` file with this name.

**Using another address later:** change `url` in `parks.config.mjs`, enter the new name under **Custom domain**, and add a CNAME record for it that points to `abdulrehman2104.github.io`.

Good to know:
- Free GitHub Pages needs public repositories. A private tour repository works with a secret `PARKS_TOKEN` (a token that may read it).
- Limits: 1 GB per site and about 100 GB of traffic a month. Opening a tour on a computer takes 10 to 13 MB, on a phone about 3 MB, and more for every room visited. If the portal gets many visitors, use Cloudflare Pages.

## Other hosts

Run `npm run build` first; then upload `dist/`.

**Cloudflare Pages** (free plan: 20,000 files, 25 MB per file; the portal fits):

```
npx wrangler pages deploy dist --project-name it-park-portal
```

Then add the domain under **Custom domains**. The cache rules in `dist/_headers` are used automatically.

**Own server with nginx:**

```nginx
server {
  server_name itpark.example.com;
  root /var/www/it-park-portal;              # the contents of dist/
  absolute_redirect off;                     # /it-park-01 -> /it-park-01/
  error_page 404 /404.html;
  location / { try_files $uri $uri/ =404; }
  location ~ ^/it-park-\d+/(hd|photos|thumbs|phone)/ { expires 30d; }
  gzip on;
  gzip_types text/css text/javascript application/javascript;
}
```

**cPanel or other Apache hosting:** upload the contents of `dist/` into the folder of the subdomain and put this into `.htaccess`:

```
ErrorDocument 404 /404.html
```

## Check after going online

1. `/`, `/it-park-01`, `/it-park-02` and `/it-park-03` open, also when typed in without the last `/`.
2. In each tour: open a floor, follow an arrow, press **Main Portal**.
3. The same once on a real phone.
