# Known Issues

1. Oracle production resume storage is currently below the requested 50GB private capacity until infrastructure is expanded and verified.
2. Off-host backup replication and disaster-recovery restoration are not configured; local backup verification and a disposable staging restore rehearsal pass.
3. Formal representative-user UAT/beta and physical-device validation are pending.
4. Full Lighthouse, screen-reader, zoom, reduced-motion and external penetration testing are pending.
5. Vercel commercial hosting eligibility requires account-level confirmation.
6. Historical Vercel free-tier deployment quota rejections delayed several source-only releases; the latest accessibility release `d9e6fed` is now live and bundle/continuity/CI verification passed. Commercial eligibility for business production remains a separate unresolved policy item.
7. The CSV formula-injection hardening from `7ab86da` is included in live release `81046f8`; bundle parity and hosted continuity passed.
