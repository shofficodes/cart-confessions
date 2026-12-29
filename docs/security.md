# Privacy and security

What the app does to keep an Amazon export on the device, how to check it, and where the limits are.

## What happens to the data

1. The browser downloads the static files of this repository from the host. This is a normal page view: the host sees the IP address. GitHub states that it [logs and stores the IP address of visitors of GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) for security purposes.
2. The browser reads the chosen file, calculates the figures and creates the export file. All of this happens in memory. There is no server that could receive the data.
3. The data is dropped with "Daten löschen", with a new file, or when the page is closed or reloaded. Only an export file that the user downloads stays on the device.

Imported data never goes into the address, the browser history, cookies, browser storage or the console.

## Check it yourself

1. **Watch the network.** Open the developer tools (usually F12) and the "Network" tab, then choose your file. No new request appears. During an export some browsers list an entry that starts with `blob:`. This is the file in your own memory.
2. **Go offline.** Load the page, disconnect from the internet, then choose your file. Import, dashboard and export still work. Only a reload needs a connection, because the app does not install a service worker.
3. **Look at the storage.** Cookies, local storage, session storage and databases of the page are empty.
4. **Look for connections in the code.** `index.html` contains the Content Security Policy. The source has no `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` or `RTCPeerConnection`:

   ```sh
   grep -rnE "fetch\(|XMLHttpRequest|WebSocket|sendBeacon|RTCPeer|localStorage|document\.cookie" src/scripts index.html
   ```

   The command prints nothing.

## Voluntary support

"Spend me a Coffee" is a normal link to a payment page of Stripe. There is no Stripe script or frame, and no connection before the click. The address contains the chosen amount and the language, nothing else. `noreferrer` keeps the address of this website from being sent. An empty `SUPPORT_LINK` in `src/scripts/config.js` switches payments off.

## Content Security Policy

| Directive | Value | Effect |
|---|---|---|
| `default-src` | `'none'` | Everything that is not listed is blocked, for example frames and media |
| `script-src`, `style-src`, `img-src`, `font-src` | `'self'` | Only files of this website. No inline code, no `eval` |
| `connect-src` | `'none'` | No `fetch`, XHR, WebSocket, EventSource or beacon, not even to the own host |
| `worker-src`, `object-src` | `'none'` | No workers, no plugins |
| `form-action`, `base-uri` | `'none'` | Forms cannot be sent, relative addresses cannot be redirected |

All of these were tested in Chromium by trying to break them.

### Limits

- **Meta element:** GitHub Pages cannot send own headers, so the policy is part of the HTML file. `frame-ancestors`, `sandbox` and reports do not work this way. Another website could therefore show the app in a frame. It could not read its content.
- **WebRTC and links:** the policy does not cover WebRTC connections or opening another page. The app uses neither with imported data, but the policy alone would not stop manipulated code.
- **Browser extensions** with access to websites can read every page, including this one.
- **Trust in the delivery:** the policy and the code come from the same host. Whoever can change the published files could change both. If this matters to you, download the repository, check it and [run it locally](../README.md#local-development).

## Untrusted files

- Texts from the file are escaped before they become part of the page, and exported texts cannot become formulas.
- Only CSV files with known columns are read. Other files in the ZIP or folder are not opened.
- Damaged archives, wrong checksums, encrypted files and extreme compression ratios are rejected. See the [limits](data-model.md#limits).
- Column names and values never run as code.

## Measured performance

Synthetic order histories, Chromium, one cloud machine. "Longest pause" is the longest time without a response to clicks.

| Items | Import | Longest pause during import | Filter change | Excel export | Memory with data |
|---|---|---|---|---|---|
| 1,000 | 0.2 s | below 0.05 s | below 0.05 s | 0.1 s | 3 MB |
| 10,000 | 0.3 s | below 0.05 s | below 0.05 s | 0.3 s | 5 MB |
| 100,000 | 2 s | 0.2 s | up to 0.15 s | 2 s | 23 MB |
| 250,000 | 5 s | 0.4 s | up to 0.4 s | 5 s | 53 MB |
| 500,000 | 10 s | 0.8 s | up to 0.6 s | 10 s | 103 MB |

More than 500,000 items were not tested. After "Daten löschen" the memory returned to its initial 3 MB in every run.
