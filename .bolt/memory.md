# Project memory

## Product intent & audience

- **Dukaan Dost AI** — a voice-enabled shop/credit-management assistant for small Indian merchants (khata/ledger style).
- Tracks customers, transactions, notes, dictionary terms, snippets, shop profile, and voice settings.
- Dashboard surfaces key merchant metrics: Pending Outstanding, Today's Credit Given, Today's Repayments (in ₹).

## Brand personality & voice

- Merchant-friendly, practical, and trustworthy.
- Indian retail context — currency in ₹, terminology aligned with khata/credit ledger usage.

## Visual design & UX direction

- Built with Vite + React, JSX, Tailwind CSS, and `lucide-react` icons (no other UI/icon packages).
- Module imports use the `@/` alias mapped to `src/`.
- Login screen uses email/password fields with "Remember me" and a non-functional "Forgot password?" demo notice.
- PWA installable; ZIP export of app data available.

## Decisions, constraints & rationale

- **Auth model**: email/password only. The "Continue with Google" button and any Google sign-in fallback were removed; no hardcoded/shared default shop profile (e.g. `Botrix`/`Botrix store`) is auto-loaded.
- **Per-user isolated storage**: all shop data is scoped per normalized email/account ID under localStorage key pattern `dukaan-dost-user:<email>`. Isolated entities: customers, transactions, notes, dictionary, snippets, shopProfile, voiceSettings.
- **Fresh accounts**: an email with no saved data starts empty — zero customers/transactions/notes and ₹0 across all dashboard cards; shop profile is derived from the user's entered name/shop at login.
- **Returning accounts**: re-login to an existing email loads only that email's saved data.
- **Logout safety**: current account state is saved to its namespace before the session clears, so logging out/in with a different email never leaks data.
- **Persistence**: localStorage per email across refreshes/logouts; backend/database should also be keyed by user/email when connected.

## Open questions & assumptions

- Backend/database integration is not yet connected; current isolation relies on localStorage only.
- "Forgot password?" is a demo no-op notice — real password recovery flow not implemented.
- Email normalization scheme assumed (lowercased); exact normalization rules not yet confirmed.
- Multi-device sync via backend not yet specified; per-device localStorage isolation is the current guarantee.