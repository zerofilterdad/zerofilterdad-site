# ZSM signed updates: hosting and upload notes

Public paths on zerofilterdad.com (Cloudflare Pages, repo `zerofilterdad/zerofilterdad-site`, auto-deploys from `main`):

| What | Repo path | Public URL |
| --- | --- | --- |
| Beta manifest | `zsm/updates/beta.json` | `https://zerofilterdad.com/zsm/updates/beta.json` |
| Stable manifest (later) | `zsm/updates/stable.json` | `https://zerofilterdad.com/zsm/updates/stable.json` |
| Update zip | `zsm/updates/files/<name>.zip` | `https://zerofilterdad.com/zsm/updates/files/<name>.zip` |

The old `/zsm/version.json` is separate and stays as it is.

## Current state

Nothing is uploaded yet. `beta.json`, `stable.json` and the zip paths return the site's normal 404 until the first real release is committed. There is no placeholder on purpose: a 404 is a clean "no update" answer, and ZSM refuses any manifest whose signature is missing or bad anyway.

## Headers (in `_headers`)

- `/zsm/updates/*.json`: `Content-Type: application/json`, `Cache-Control: no-cache, max-age=0, must-revalidate`, `X-Robots-Tag: noindex`
- `/zsm/updates/files/*.zip`: `Content-Type: application/zip`, `Cache-Control: public, max-age=300, must-revalidate`, `X-Robots-Tag: noindex`

No redirect rule touches these paths. Use the apex `zerofilterdad.com` in manifests; `www.` 301-redirects to the apex and plain `http` is upgraded.

## How Dev uploads a release (commit to the repo)

1. Build and sign the release as described in the ZSM repo's `docs/UPDATES.md`. Name the zip the way the signed manifest's `zip` field names it, for example `ZeroStreamManager-1.0.0-beta.2.zip`. Never reuse or overwrite a zip name that has already been published: give every release its own file name, so a cached copy can never be mixed up with a new one.
2. Make a branch from `main` in `zerofilterdad/zerofilterdad-site`.
3. Put the zip at `zsm/updates/files/<name>.zip`. The repo's `.gitignore` ignores `*.zip` everywhere else, with one exception for `zsm/updates/files/*.zip`, so a normal `git add` picks it up. Check with `git status` that the zip is staged.
4. Put the signed manifest at `zsm/updates/beta.json` (or `stable.json`). Upload the zip first, or in the same commit as the manifest, never the manifest before its zip.
5. Open a pull request. **Merging to `main` needs Brook's explicit OK.** After the merge, Pages deploys `main` automatically, usually within a couple of minutes.
6. Check the live files:
   ```
   curl -sSI https://zerofilterdad.com/zsm/updates/beta.json
   curl -sS  https://zerofilterdad.com/zsm/updates/beta.json
   curl -sSI https://zerofilterdad.com/zsm/updates/files/<name>.zip
   curl -sS  https://zerofilterdad.com/zsm/updates/files/<name>.zip | sha256sum
   ```
   The manifest should be 200 with `application/json` and `no-cache`. The zip should be 200 with `application/zip`, and its sha256 should match the manifest's `sha256`. Then run `node scripts/sign-update-manifest.js verify` on the downloaded manifest.

## Size limit

Cloudflare Pages serves files up to **25 MiB** each. Current ZSM update zips are far smaller (the staged update zip checked on Dec 15 2026 was about 115 KB), so committing to the repo is the simplest free option.

If an update zip ever goes over 25 MiB, the fallback is Cloudflare R2 (free tier: 10 GB storage, no egress fees): a bucket with a public custom domain, or a small Worker route on `zerofilterdad.com/zsm/updates/files/*` that reads from the bucket. Dev would then upload with an R2 command (for example `wrangler r2 object put`) instead of a commit, while the manifest could stay in the repo. That needs a new bucket or route and is not set up; it needs Brook's OK first. The existing `zsm-beta-downloads` bucket sits behind the Access-protected `beta.zerofilterdad.com`, so it cannot be used for this.

## Access and bots

No Cloudflare Access application covers `zerofilterdad.com` (checked read-only on Dec 15 2026). The Access app for ZSM beta downloads covers `beta.zerofilterdad.com` only, which is why manifests must not point there.
