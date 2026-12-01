# Occasio demo authentication

Sign In and Sign Up create the same browser-only demo session. The form asks for a display name and email; it never asks for or stores a password, performs identity checks, or calls a server. Session data lives under `occasio.demo-session` in localStorage and is restored after refresh. Sign Out removes that entry.

The workspace route-group layout waits for session restoration before rendering protected screens. An unauthenticated visitor is sent to Sign In with the requested workspace path; successful sign-in returns to that path. Profile edits update both the shared workspace profile and session display fields, so the account menu and sidebar stay in sync.

```mermaid
flowchart TD
  Landing[Landing page] --> SignIn[Sign In]
  Landing --> SignUp[Sign Up]
  SignIn --> Form[Name and email form]
  SignUp --> Form
  Form --> Session[Demo session in localStorage]
  Session --> Guard[Protected workspace layout]
  Guard -->|session restored| Workspace[Workspace routes]
  Guard -->|no session| SignIn
  Workspace --> Profile[Settings profile edit]
  Profile --> Session
  Workspace --> Logout[Sign Out]
  Logout --> Landing
```

```mermaid
sequenceDiagram
  participant User
  participant Auth as Auth form
  participant Store as Workspace context
  participant Browser as localStorage
  User->>Auth: Submit display name and email
  Auth->>Store: Create demo session
  Store->>Browser: Save name/email only
  Store->>Store: Synchronize workspace profile
  Auth-->>User: Redirect to requested workspace route
  User->>Workspace: Refresh page
  Workspace->>Browser: Restore demo session
  Browser-->>Workspace: Session fields or none
  Workspace-->>User: Render workspace or redirect to Sign In
```

This is a front-end demonstration, not production identity or authorization. A browser user can edit local storage, and protected routes are enforced by the client. Production authentication needs server-validated sessions, secure cookies, authorization checks and account recovery.
