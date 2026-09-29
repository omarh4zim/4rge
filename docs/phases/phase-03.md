# Phase 3: Auth & State Management

**Goal:** Establish user authentication, secure routes, and sync users to the `public.profiles` database table.

## Task List

| ID      | Task                      | Owner             | Dependencies | Status                                                                                                        | DoD |
| ------- | ------------------------- | ----------------- | ------------ | ------------------------------------------------------------------------------------------------------------- | --- |
| **3.1** | ✅ Setup Supabase Clients | devops            | None         | `@supabase/ssr` installed. `client.ts`, `server.ts`, and `middleware.ts` configured for App Router.           |
| **3.2** | ✅ Auth Implementation    | frontend-engineer | 3.1          | AuthCard wired up to `supabase.auth.signInWithOAuth` and Magic Link flow.                                     |
| **3.3** | ✅ Profile Sync Trigger   | database-engineer | None         | Postgres trigger `on_auth_user_created` created to auto-insert rows into `public.profiles`.                   |
| **3.4** | ✅ RLS Policies           | database-engineer | 3.3          | Initial RLS policies enabled for `public.profiles` so users can only update their own row.                    |
| **3.5** | ✅ Route Protection       | devops            | 3.1          | Middleware updated to protect `/quest/*` and `/course/*` routes and bounce unauthenticated users to `/login`. |

## Notes

- Rely on SSR cookies for authentication to support server-side rendering securely.
