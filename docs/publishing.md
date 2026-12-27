# Publishing

The app is a static website. GitHub Pages delivers the repository as it is, without a build step. All paths are relative, so it works in the subdirectory `/cart-confessions/`.

## Checklist

- [ ] The imprint in `index.html` contains no placeholders in square brackets
- [ ] `node --test "src/tests/*.test.js"` passes
- [ ] `git status` lists no ZIP, CSV or Excel files
- [ ] The Payment Link shows the chosen amount
- [ ] An exported file opens in Microsoft Excel without a warning
- [ ] The app works in Safari

## GitHub Pages

1. Repository > **Settings** > **Pages**
2. "Source": **Deploy from a branch**
3. Branch **master**, folder **/ (root)**, then **Save**
4. Wait until the page shows the address. The **Actions** tab shows the progress.

Every later push to `master` updates the website.

## After publishing

- [ ] <https://shofficodes.github.io/cart-confessions/> opens with fonts and icons
- [ ] Import, filters, Excel and CSV export work with your own file
- [ ] The "Network" tab of the developer tools shows no request during the import
- [ ] Privacy notice, imprint and source code links work
- [ ] The app works on a phone, upright and sideways

## Own domain

1. **Settings** > **Pages** > "Custom domain": enter the domain and save. GitHub creates a commit with a `CNAME` file, so pull before the next push.
2. At the domain provider, create a `CNAME` record from the subdomain, for example `www`, to `shofficodes.github.io`. A domain without subdomain needs the [`A` records of GitHub](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).
3. Wait for the DNS check, up to 24 hours, and activate **Enforce HTTPS**.
4. Replace the address in the `canonical` and `og:` tags of `index.html`.

## Rollback

Revert the faulty commit and push. GitHub Pages then publishes the previous state.
