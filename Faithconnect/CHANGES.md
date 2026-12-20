# Review fixes

| # | Issue | Fix | Where |
|---|-------|-----|-------|
| 1 | Moderation bypassed | Search, officiant lists, reviews, landing page, ceremony/provider/availability pages show only `approved` listings from `approved` officiants. Booking re-checks both. | `routes/discovery.js`, `routes/booking.js` |
| 2 | OTP brute force | Atomic attempt counter incremented before comparing, 5 tries then 15 min lock, per-user rate limit, constant-time compare, 4-digit format check | `routes/booking.js`, `utils/security.js` |
| 3 | Thin validation | `express-validator` / shared validators on every write route, ObjectId param checks, Mongo operator stripping, regex-escaped search, login/register/reset/contact/booking/payment/payout/ticket rate limits, venue pin must be in the officiant's service pin codes, mass-assignment whitelists, safer uploads, live account check on every request | `routes/*`, `middleware/auth.js`, `utils/validators.js`, `server.js` |
| 4 | `.env` shipped | `server/.env` removed, `.env*` git-ignored, `.env.example` expanded, startup refuses placeholder secrets / demo payments in production | `.gitignore`, `utils/env.js` |
| 5 | Money handling | Cancel of a paid booking queues a refund; Admin refund calls Razorpay (real payments), cancels booking, frees slot, claws back credited earnings; earnings are held until review or 7 days, never while a dispute is open; payout bug with negative amounts fixed; late payments after expiry handled | `routes/booking.js`, `routes/admin.js`, `routes/payment.js`, `utils/payouts.js` |
| 6 | Small items | DNS override is optional (`DNS_SERVERS`); unpaid-booking expiry is a database-driven sweeper; officiants can raise tickets on their bookings; seeded ratings computed from reviews; 15 unit tests (`npm test`) | `server.js`, `utils/sweeper.js`, `routes/complaints.js`, `utils/seed.js`, `test/` |

Client changes: venue and pin-code validation on the booking page, earnings / held-balance / payout history, unblock dates, re-apply after rejection and support tickets for officiants, and admin tabs for reviews, users, refunds and analytics.
