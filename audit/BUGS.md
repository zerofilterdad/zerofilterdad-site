# Likely bugs
Code reviewed: main at ebb1fff. No app code was changed. Security items are kept out of this file.

| # | Level | Where | What goes wrong | How to reproduce |
|---|---|---|---|---|
| 1 | High | functions/api/live.js:25-27 | Any 200 reply that lacks "is offline" counts as live. An error message from the uptime service would show "Live now". | Test `BUG-1`. The exact error text the service sends was not observed. |
| 2 | High | _headers:11; consent.js and live-status.js (most pages), consent-zfd.css | Files under /assets are cached for one year, but these have no version in their address. A returning visitor can keep the old copy after you fix it. | Test `BUG-2`. Load a page, change consent.js, deploy, reload. |
| 3 | Medium | functions/api/subscribe.js:106 | No time limit on the signup service call. If it hangs, the signup button can stay disabled. | Test `BUG-3`. |
| 4 | Medium | functions/api/products.js:93 | No time limit on the shop call. | Test `BUG-4`. |
| 5 | Low | functions/api/live.js:73-89 | Twitch and TikTok are checked one after the other, so a slow pair can take about 16 seconds. | Read from code. |
| 6 | Low | functions/api/products.js:8,91 | Only 5 pages of 50 are read. Product 251 and later disappear with no warning. | Read from code. |
| 7 | Low | assets/js/live-status.js:34 | Keeps checking every 60 seconds in hidden tabs. | Leave a tab in the background and watch the network list. |
| 8 | Low | functions/api/subscribe.js:32-45 | The size limit counts characters, not bytes, and reads the whole body first when no length is sent. | Read from code. |
| 9 | Low | index.html:420 | With JavaScript off, the newsletter form shows raw data instead of a thank-you page. | Turn JavaScript off and submit. |
| 10 | Check | zsm/version.json | Says 1.1.0 while the beta feed says 1.0.0-beta.5. If any installed copy still reads this file, it may offer a wrong update. | Not confirmed. No reader was found in the ZeroStreamManager lib, server or public folders. |

No page has a broken local link or a duplicate ID. The beta 5 zip matches the hash in its update file.
