# Known Issues

1. Oracle production resume storage is currently below the requested 50GB private capacity until infrastructure is expanded and verified.
2. Off-host backup replication and disaster-recovery restoration are not configured; local backup verification and a disposable staging restore rehearsal pass.
3. Formal representative-user UAT/beta and physical-device validation are pending.
4. Full Lighthouse, screen-reader, zoom, reduced-motion and external penetration testing are pending.
5. Vercel commercial hosting eligibility requires account-level confirmation.
6. Historical Vercel free-tier deployment quota rejections delayed several source-only releases. Current verified state: functional app code release `262ea1e` is live with bundle parity and hosted continuity passing. The Hostinger Careers portal was republished from the same verified `dist/` output; its served `assets/index-Cs5ZToVq.js` matches the local SHA-256 exactly and contains the named Careers landmark. Commercial eligibility for business production remains a separate unresolved policy item.
7. The CSV formula-injection hardening from `7ab86da` remains included in the verified live release lineage; bundle parity and hosted continuity passed for the live release at the time of promotion.
