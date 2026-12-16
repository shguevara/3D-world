# Raspberry Pi · BMX

Deploy only with Seba’s explicit authorization for that version. Check the BMX logs or confirm nobody is playing. The race runs entirely in the browser, so server logs record page loads and cannot count ongoing races. The deployment script also stops if it finds a load in the last 15 minutes. A first install requires an unused port.

From `projects/bmx` on Windows, run the tests and audit. Publish the verified files on the main branch of the 3D-world repository before invoking the deployment command.

```powershell
npm.cmd test
node tools/audit.mjs
npm.cmd run pi -- pi-cloud
```

[deploy.mjs](deploy.mjs) checks access and the remote Git revision. It packages the standalone edition, [server.mjs](server.mjs), [start.sh](start.sh) and the revision directly from Git. No dependencies need to be installed on the Pi.

[release.sh](release.sh) checks for recent activity and creates a dated directory under `/srv/apps/bmx/releases`. It verifies each file, switches `current` atomically and uses the app control helper for BMX. It checks both loopback and the LAN interface on port 4300. A failed health check restores the previous release, or stops and disables the first installation. Releases are retained.

Verify `/demo/bmx/` from the PC on port 4300 as well. The response header `X-BMX-Revision` should match the published commit. The path without a trailing slash redirects and preserves camera options. The server exposes only the standalone page.
