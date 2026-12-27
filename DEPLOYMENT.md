# New Repository & Deployment Runbook

Target repository: `stark-financial-os-v3`

1. Create a separate repository; do not rename or delete V2.
2. Recommended visibility: Private.
3. Extract this ZIP and upload its contents to repository root.
4. Confirm `index.html`, `manifest.webmanifest`, `assets/`, `docs/`, `tests/` appear at root.
5. Commit to `main`.
6. Review files and run acceptance tests before enabling Pages.
7. Configure GitHub Pages to deploy from `main` and `/(root)` only after approval.
8. Confirm the published URL and test on iPhone Safari and desktop.
9. Do not change the V2 repository Pages source as part of this deployment.
10. Do not clear Safari website data as a troubleshooting step; it may remove local financial data.

## Rollback
- V2 remains in its original repository and deployment.
- If V3 fails, disable V3 Pages or revert the V3 repository commit.
- Continue using V2; do not copy unverified V3 files into V2.
