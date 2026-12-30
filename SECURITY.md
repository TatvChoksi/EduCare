# Security Architecture & Protections

## 1. Authentication Security
- **Password Hashing**: Passwords are hashed using `bcryptjs` with a cost factor of 12. Plain-text passwords are never stored or returned.
- **Short-Lived JWT Access Tokens**: Access tokens expire in 15 minutes (`JWT_ACCESS_EXPIRES_IN`).
- **Rotating Refresh Tokens**: Refresh tokens are stored in `HttpOnly`, `SameSite=Lax` (and `Secure` in production) cookies. Each refresh token is hashed with SHA-256 in the `refreshTokens` collection. Reuse of a revoked refresh token triggers automatic revocation of the user's entire token family.
- **Email Verification & Password Reset**: Registration requires 6-digit OTP verification (15-minute expiry, hashed in DB). Password reset uses single-use, 30-minute expiring tokens.
- **Rate Limiting**: Strict rate limits are applied on `/api/auth/*`, `/api/ai/*`, and write-heavy comment/post endpoints.

## 2. Authorization & RBAC
- **Role-Based Access Control**: `requireAuth` verifies the JWT and checks `isActive` in MongoDB on every request (never trusting client-sent role claims). `requireRole(...roles)` restricts routes to `student`, `tutor`, or `admin`.
- **Ownership & Assignment Isolation**:
  - `PrivateNotes` are strictly scoped to `studentId === req.user._id`.
  - Tutors can only view students and doubts assigned to them via `TutorAssignment`.
  - Students can only access subjects/chapters for their enrolled `Standard`.

## 3. API & Data Hardening
- **Helmet & Strict CORS**: Security headers via `helmet`, and origin allowlist via `cors` with `credentials: true`.
- **Input Validation & Sanitization**: `zod` schemas validate payloads; `$` and `.` keys are stripped from `req.body`, `req.query`, and `req.params` to prevent NoSQL operator injection.
- **CSRF Protection**: State-changing cookie-authenticated requests validate the `X-CSRF-Token` header against the `csrfToken` cookie.
- **Centralized Error Handling**: Production responses mask internal stack traces and database details.

## 4. Examination & Proctoring Privacy
- Exam questions delivered to students strip `correctAnswer` and `explanation` until permitted result release.
- Camera access via `navigator.mediaDevices.getUserMedia` only begins after explicit student permission and preview.
- Proctoring footage is not recorded or stored by default; only timestamped events (e.g., tab switches) are logged for human review.
- An accommodation checkbox is provided for students unable to use a camera.
