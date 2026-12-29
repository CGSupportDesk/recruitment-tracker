# Deployment Checklist

- [x] Production frontend build passes.
- [x] Vercel configuration is present.
- [x] Brand/favicons are served from `public/`.
- [x] `robots.txt` is served as a text asset instead of falling through to the SPA shell.
- [x] Environment values are kept outside tracked source.
- [x] Frontend smoke routes verified against live deployment.
- [x] Hosted continuity preflight passed for internal, careers and Oracle boundaries.
- [ ] Confirm Vercel commercial-hosting eligibility.
- [ ] Confirm Oracle private storage capacity >= 50GB.
- [ ] Execute and evidence backup restoration.
- [ ] Complete release-candidate browser/accessibility/performance matrix.
- [x] Run authenticated browser matrix on Chrome, Firefox and WebKit with isolated QA credentials.
- [ ] Republish the current `dist/` output to Hostinger Careers; the live copy is older than the current repository build.
