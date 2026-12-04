---
name: release-check
description: Check that the status page is ready to release.
---
1. Run `npm test`; all tests must pass.
2. Start `npm run dev` and check that `/` returns `"status": "operational"`.
3. Bump the version in package.json.
