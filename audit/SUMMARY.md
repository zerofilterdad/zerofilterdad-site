# Summary, one page
**Date:** 2026-12-29. **Reviewed:** main at ebb1fff. **App code changed:** none.

## Short version
The site is small, clean and works. Links resolve and the update download matches its fingerprint. It has no test safety net until this pull request.

## Fix first
1. The "Live now" badge can turn on because of an error message.
2. Some fixes may not reach returning visitors for up to a year.
3. Two outside calls have no time limit.

## Numbers
- Bugs: 10 listed (4 shown by failing tests, 6 from reading the code, one of them unconfirmed).
- Tests: 30 new, 26 pass, 4 fail on purpose.
- Security: given to the owner privately.

## Do not merge
This site publishes its whole folder. Merging would put /audit and /tests on the live website.

**Details:** BUGS, TESTS, CLEANUP and ROADMAP in this folder.
