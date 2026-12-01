<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Repository delivery workflow

The user has authorized automatic commit and push after each successfully completed change in this project. Preserve existing Git history and the configured repository. Run the relevant checks (normally `npm run check`) before committing, make meaningful commits, and push without force. Verify each push by comparing the remote branch SHA with the local commit. If authentication, network access or checks fail, report the exact blocker and do not claim a successful push. Do not commit credentials, browser exports, node_modules or generated build output.
