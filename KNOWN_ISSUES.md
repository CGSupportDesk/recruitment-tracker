# Known Issues

1. Oracle production resume storage is currently below the requested 50GB private capacity until infrastructure is expanded and verified.
2. Off-host backup replication and disaster-recovery restoration are not configured; local backup verification and a disposable staging restore rehearsal pass.
3. Formal representative-user UAT/beta and physical-device validation are pending.
4. Full Lighthouse, screen-reader, zoom, reduced-motion and external penetration testing are pending.
5. Vercel commercial hosting eligibility requires account-level confirmation.
6. The latest source commit `183f2d0` is pushed and CI-green, but Vercel's free-tier deployment quota rejected its production promotion; the live alias remains on verified commit `61871b1` until the quota resets. No paid upgrade or repeated retry was made.
