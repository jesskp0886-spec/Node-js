# FaithConnect: Multi-Faith Religious & Rituals Service Marketplace (MERN)

Built only from the FaithConnect blueprint: Node.js + Express + MongoDB/Mongoose backend, React + Tailwind + React Router + Redux Toolkit + TanStack Query frontend, Razorpay payments.

## What you need installed
1. Node.js 18 or newer
2. MongoDB (local Community Server, or a MongoDB Atlas connection string)
3. Razorpay test keys (Dashboard > Settings > API Keys)

## Setup
Copy `server/.env.example` to `server/.env` (this file is git-ignored; never commit it) and set `MONGO_URI`, two different random `JWT_SECRET` / `JWT_REFRESH_SECRET` values, the Razorpay keys (only needed when `DEMO_PAYMENTS=false`) and your Admin login (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). The server refuses to start in production with placeholder secrets or demo payments switched on.

```bash
cd server
npm install
npm test          # unit tests for the security and validation logic (no database needed)
npm run seed      # creates religions/ceremony categories from the blueprint + the Admin account
npm run dev       # API on http://localhost:5001

cd ../client      # in a second terminal
npm install
npm run dev       # website on http://localhost:5173
```

## Flow
1. Officiant registers as a provider, submits KYC documents.
2. Admin approves the officiant (Admin > Officiants) and the officiant's ceremony listings (Admin > Listings).
3. Officiant adds available slots; families search, pick a package, pay through Razorpay.
4. Payment is verified (signature + webhook), booking is confirmed and a 4-digit OTP is generated.
5. Officiant enters the OTP to complete the ceremony. Earnings are held until the family reviews (or `REVIEW_WINDOW_DAYS`, default 7, pass), then they move to the withdrawable balance and Admin processes the payout.

## Moderation, security and money rules
- Only listings the Admin approved, from officiants the Admin verified, appear in search, officiant lists, reviews and the landing page, and only those can be booked.
- A booking's venue pin code must be one the officiant serves (online services are exempt).
- The arrival OTP locks a booking for 15 minutes after 5 wrong codes (attempts are counted atomically before comparing), plus a per-user rate limit.
- Rate limits: login, registration, password reset, booking, payments, payout requests, support tickets and the contact form. Set `TRUST_PROXY=true` behind a reverse proxy. The limiter is in-memory; use a shared store (e.g. Redis) if you run several server instances.
- All write endpoints validate input with `express-validator` or the shared helpers in `server/utils/validators.js`; Mongo operator keys are stripped from every request; admin search is regex-escaped; uploads are limited to PDF/JPG/PNG with server-generated file names.
- Unpaid bookings expire after 15 minutes. A background sweeper (database driven, survives restarts) frees their slots. A payment that arrives after expiry re-takes the slot if it is still free, otherwise it is queued for refund.
- Cancelling a paid booking queues a refund. In Admin > Bookings the Refund button calls Razorpay for real payments (demo payments are just marked), cancels the booking and reverses any earnings already credited.
- Support tickets can be raised by families and by officiants. A payout is not released while a dispute on that booking is open.

## Not included
Email/SMS delivery (the password reset link is printed in the server console), QR-code check-in, and integration tests that need a running MongoDB and Razorpay account.

## Faith pages
Each tradition has its own themed page at `/faith/<name>` (hinduism, islam, buddhism, christianity, sikhism, jainism, zoroastrianism, online), linked from the "Choose your tradition" tiles on the home page. Each page shows the faith's colours, its ceremonies (from the admin's categories), live listings and the booking steps.

Images are in `client/public/faiths/<name>/`. To change or add one, drop a file with the same name in that folder:
`hero.jpg`, `about.jpg`, `photo1.jpg` to `photo4.jpg`, `arch1.png` to `arch5.png`.
If a file is missing, the page simply shows the faith's colour background instead.
Colours, headings and intro text are in `client/src/lib/faiths.js`.

## Ceremony pictures
Every ceremony card (faith pages, home list, booking page) has a picture:
- Hinduism, Islam and Buddhism use the template photos, with a small ceremony icon in the corner.
- Other faiths use an illustrated icon (house, rings, water, flame, candle, book, beads, heart, screen, lamp or flower) in the faith's colours.
- To use your own picture for a ceremony, save it as `client/public/faiths/<faith>/ceremonies/<ceremony-name>.jpg`, for example `client/public/faiths/hinduism/ceremonies/vivah.jpg`. Use lowercase letters and dashes for the name (`nikah-marriage.jpg`).

## Demo mode
- `DEMO_PAYMENTS=true` in `server/.env` (default) shows a fake checkout. No Razorpay account is needed and no real money moves.
- `npm run seed` adds 24 demo officiants (3 per tradition), a bookable ceremony in every category, 30 days of availability, and demo reviews. Ratings are computed from those review documents. The seed skips demo data when `NODE_ENV=production`.
- Demo logins, password `Demo@1234`: `family@demo.com`, `pandit.ramesh@demo.com`, `imam.abdul@demo.com`.
- `/` is the landing page (About, Services, Reviews, Blog, Contact). `/browse` lists all ceremonies.
