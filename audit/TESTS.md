# Tests
There was no test folder. I created `tests/` using Node's built-in test runner, with no installs.

```
node --test tests/*.test.mjs
```

**Result on Node 22.24: 30 tests, 26 pass, 4 fail.** Nothing in the site was changed to make a test pass.

| File | Covers | Result |
|---|---|---|
| api-subscribe.test.mjs | refused methods, bad input, error mapping, form posts, time limit | 5 pass, BUG-3 fails |
| api-products.test.mjs | missing setup, prices, sold out, hidden items, paging, time limit | 4 pass, BUG-4 fails |
| api-live.test.mjs | offline, live, failures, service error text | 4 pass, BUG-1 fails |
| browser.test.mjs | cookie consent rules, Mini Zero search answers | 11 pass |
| site.test.mjs | local links, update zip hash, cache versions | 2 pass, BUG-2 fails |

**Not tested:** how pages look, real browsers, the live site, real Twitch, TikTok, Fourthwall or signup services, and the update signature itself.
