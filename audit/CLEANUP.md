# Cleanup list (nothing was deleted)

## Files that look unused (no page or script refers to them)
- assets/js/greeter.js (303 lines, replaced by mini-zero.js)
- assets/js/consent-guard.js (replaced by consent-guard-v2.js)
- assets/css/donate.css, assets/css/home-extras.css
- assets/img/banner.jpg, assets/img/clips/EBQ-FJ4MhUs.webp, assets/audio/mz-wwp.mp3
- assets/img/mini-zero.webp (only the README mentions it)
- zsm/updates/files beta 2, 3 and 4 zips (about 16 MB). The update feed points only to beta 5. Check that nobody links to them first.

## Leftover or duplicate code
- assets/js/main-consent-v1.js: the `.nav-toggle` menu and `#load-player` Twitch blocks match nothing on any page.
- The Mini Zero search logic exists in both greeter.js and mini-zero.js.
- The product image table is copied in merch-grid.js and merch-teaser.js. They can drift apart.

## Out-of-date text
- README.md:4 says nothing has been deployed.
- docs/zsm-updates-hosting.md:15 says nothing is uploaded yet.
- about.html:254 shows $195 of $3,000, confirmed 2026-10-31. Refresh it or mark the campaign closed.

## Dependencies
- One bundled library, vanilla-cookieconsent 3.3.1. It matches the newest version on npm today.
- No package.json, so nothing else to update.

## Old branches
- Already merged through a pull request, safe to review for removal: add-google-search-console-file, add-indexnow-key, cursor/book-call-calendar-c420, cursor/post-charity-stream-update-b499, docs/agency-rules-12, docs/agency-rules-v2, preview/zfd-email-signup, redesign-preview-2026-12-02, the three seo-aeo-geo branches, and every web/* branch.
- Not merged, decide first: feature/guides-product-catalog (PR #3 still open), mini-zero-anim (no pull request).
