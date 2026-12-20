<div align="center">

# 🕉️ ☪️ ✝️ FaithConnect ☬ ☸️ 🕎

### 🙏 A Multi-Faith Religious & Rituals Service Marketplace

*Find, book and pay verified priests, imams, pastors, granthis and monks for your ceremonies, all in one place.*

## 📸 Screenshots

### 🏠 Landing Page
![Landing Page](https://github.com/jesskp0886-spec/Node-js/blob/627015326c9fd7a50a9df9cc817e7af343d5e8c4/Faithconnect/Output/img-1.png)

### 🙏 Choose Your Tradition (Faith Pages)
![Faith Page](https://github.com/jesskp0886-spec/Node-js/blob/627015326c9fd7a50a9df9cc817e7af343d5e8c4/Faithconnect/Output/img-2.png)

### 📿 Ceremony Details & Booking
![Ceremony](https://github.com/jesskp0886-spec/Node-js/blob/627015326c9fd7a50a9df9cc817e7af343d5e8c4/Faithconnect/Output/img-3.png)

### 💳 Secure Payment (Razorpay / Demo Checkout)
![Payment](https://github.com/jesskp0886-spec/Node-js/blob/627015326c9fd7a50a9df9cc817e7af343d5e8c4/Faithconnect/Output/img-4.png)

### 🧑‍🏫 Officiant Dashboard
![Provider Dashboard](https://github.com/jesskp0886-spec/Node-js/blob/627015326c9fd7a50a9df9cc817e7af343d5e8c4/Faithconnect/Output/img-5.png)

### 🛡️ Admin Dashboard
![Admin Dashboard](https://github.com/jesskp0886-spec/Node-js/blob/627015326c9fd7a50a9df9cc817e7af343d5e8c4/Faithconnect/Output/img-6.png)

## 🎬 Demo & Video

| | Link |
|---|---|
| 🌐 **Live Demo** | [https://YOUR-DEMO-LINK-HERE](https://drive.google.com/file/d/1bOTK_3m2bWxUYJAXVcqAne9lC-01N_8w/view?usp=sharing) |
| 🎥 **Explanation Video** | [https://YOUR-VIDEO-LINK-HERE](https://drive.google.com/file/d/1zvdlGKyqw-KUKyMTtT4zjoG0oAOn6hsh/view?usp=sharing) |

</div>

---

## 📑 Table of Contents

- [✨ About the Project](#-about-the-project)
- [🎬 Demo & Video](#-demo--video)
- [📸 Screenshots](#-screenshots)
- [🚀 Features](#-features)
- [🛠️ Tech Stack](#️-tech-stack)
- [📂 Project Structure](#-project-structure)
- [⚙️ Installation & Setup](#️-installation--setup)
- [🔑 Demo Logins](#-demo-logins)
- [🔄 How It Works](#-how-it-works)
- [🛡️ Security & Moderation](#️-security--moderation)
- [🧪 Testing](#-testing)
- [🖼️ Customising Images](#️-customising-images)
- [🚧 Not Included](#-not-included)
- [👨‍💻 Author](#-author)

---

## ✨ About the Project

**FaithConnect** connects families with **verified religious officiants** for ceremonies such as *Griha Pravesh, Nikah, Baptism, Anand Karaj, Jashan, Paritta Chanting* and more.

🙋 **Families** search, compare, book and pay securely.
🧑‍🏫 **Officiants** register, get verified, list their services and receive earnings.
🛡️ **Admins** verify officiants, approve listings, handle refunds, payouts and disputes.

### 🌍 Traditions Covered

| | Tradition | | Tradition |
|---|---|---|---|
| 🕉️ | Hinduism | ☬ | Sikhism |
| ☪️ | Islam | 🪷 | Jainism |
| ☸️ | Buddhism | 🔥 | Zoroastrianism |
| ✝️ | Christianity | 💻 | Online / Virtual Services |

---

## 🚀 Features

### 👨‍👩‍👧 For Families
- 🔎 Search ceremonies by tradition, language, denomination, location and price
- 🎨 Dedicated themed page for every faith (`/faith/<name>`)
- ✅ Only **admin-verified** officiants and **approved** listings are shown
- 📦 Choose a package, date, time slot and venue (pin code checked against the officiant's service area)
- 💳 Pay securely with **Razorpay** (or fake demo checkout)
- 🔢 Get a **4-digit arrival OTP** for every confirmed booking
- ⭐ Rate and review after the ceremony
- 🎫 Raise support tickets / disputes

### 🧑‍🏫 For Officiants
- 📝 Register and submit **KYC documents** (PDF / JPG / PNG)
- 🗓️ Add availability slots and block dates
- 📋 Create ceremony listings with packages and material lists
- 🔢 Enter the family's OTP to complete a ceremony
- 💰 Track earnings, held balance and payout history
- 💸 Request payouts
- 🎫 Raise tickets on bookings

### 🛡️ For Admins
- ✔️ Approve / reject officiants and listings
- 📚 Manage religions and ceremony categories
- 📅 View all bookings and process **refunds** (real Razorpay refunds for live payments)
- 💵 Process payouts (blocked while a dispute is open)
- 👥 Manage users, reviews and view analytics

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| 🎨 **Frontend** | React 18, Vite, Tailwind CSS, React Router v6, Redux Toolkit, TanStack Query, Axios |
| ⚙️ **Backend** | Node.js, Express, Mongoose |
| 🗄️ **Database** | MongoDB (local or Atlas) |
| 🔐 **Auth** | JWT (access + refresh token cookies), bcryptjs |
| 💳 **Payments** | Razorpay (with demo mode) |
| 🛡️ **Security** | Helmet, CORS, express-validator, rate limiting, input sanitising |
| 📁 **Uploads** | Multer |
| 🧪 **Testing** | Node's built-in test runner |

---

## 📂 Project Structure

```
faithconnect/
├── 📁 client/                  # ⚛️ React frontend (Vite + Tailwind)
│   ├── public/faiths/          # 🖼️ Faith images (hero, about, photos)
│   └── src/
│       ├── components/         # 🧩 Reusable UI (logos, motifs, art)
│       ├── pages/              # 📄 Landing, Home, FaithPage, Ceremony,
│       │                       #    Auth, MyBookings, Provider/Admin dashboards
│       ├── store/              # 🗃️ Redux Toolkit (auth)
│       └── lib/                # 🔧 API client, faith themes, helpers
│
├── 📁 server/                  # 🟢 Node + Express backend
│   ├── routes/                 # 🛣️ auth, discovery, provider, booking,
│   │                           #    payment, admin, complaints
│   ├── models/                 # 🗄️ Mongoose models
│   ├── middleware/             # 🔐 Auth guards
│   ├── utils/                  # 🧰 security, validators, payouts, sweeper, seed
│   └── test/                   # 🧪 Unit tests
│
├── 📄 CHANGES.md               # 📝 Review fixes log
└── 📄 README.md
```

---

## ⚙️ Installation & Setup

### 📋 Prerequisites
- ✅ **Node.js 18+**
- ✅ **MongoDB** (local Community Server or MongoDB Atlas)
- ✅ **Razorpay test keys** *(optional, only when `DEMO_PAYMENTS=false`)*

### 1️⃣ Clone the repository
```bash
git clone https://github.com/YOUR-USERNAME/faithconnect.git
cd faithconnect
```

### 2️⃣ Configure the server
Create `server/.env` (this file is git-ignored, **never commit it** 🚫):

```env
NODE_ENV=development
PORT=5001
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/faithconnect

# 🔑 Use two DIFFERENT long random strings
JWT_SECRET=change_me_to_a_long_random_string
JWT_REFRESH_SECRET=change_me_to_another_long_random_string

# 💳 Payments
DEMO_PAYMENTS=true
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

# 💰 Business rules
COMMISSION_PERCENT=10
REVIEW_WINDOW_DAYS=7

# 🛡️ Admin account created by the seed script
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeThisPassword123!

# Optional extras
# DNS_SERVERS=8.8.8.8,1.1.1.1   (if Atlas SRV lookup fails)
# TRUST_PROXY=true              (when behind a reverse proxy)
```

### 3️⃣ Start the backend 🟢
```bash
cd server
npm install
npm test          # 🧪 unit tests (no database needed)
npm run seed      # 🌱 categories + admin + 24 demo officiants
npm run dev       # 🚀 API on http://localhost:5001
```

### 4️⃣ Start the frontend ⚛️
Open a **second terminal**:
```bash
cd client
npm install
npm run dev       # 🌐 Website on http://localhost:5173
```

### 5️⃣ Open the app 🎉
Visit 👉 **http://localhost:5173**

---

## 🔑 Demo Logins

After running `npm run seed`, use password **`Demo@1234`** 🔐

| 👤 Role | 📧 Email |
|---|---|
| 👨‍👩‍👧 Family (User) | `family@demo.com` |
| 🕉️ Hindu Priest (Provider) | `pandit.ramesh@demo.com` |
| ☪️ Imam (Provider) | `imam.abdul@demo.com` |
| ✝️ Pastor (Provider) | `pastor.joseph@demo.com` |
| 🛡️ Admin | the `ADMIN_EMAIL` / `ADMIN_PASSWORD` you set in `.env` |

> 💳 With `DEMO_PAYMENTS=true` the checkout is a **fake payment**, so no Razorpay account is needed and no real money moves.

---

## 🔄 How It Works

```
 🧑‍🏫 Officiant registers ──▶ 📄 Submits KYC ──▶ 🛡️ Admin approves officiant & listings
                                                          │
                                                          ▼
 👨‍👩‍👧 Family searches ──▶ 📦 Picks package & slot ──▶ 💳 Pays via Razorpay
                                                          │
                                                          ▼
                              ✅ Payment verified (signature + webhook)
                                                          │
                                                          ▼
                              🔢 Booking confirmed + 4-digit OTP generated
                                                          │
                                                          ▼
              🙏 Ceremony day: Officiant enters OTP ──▶ ✔️ Marked complete
                                                          │
                                                          ▼
         ⭐ Family reviews (or 7 days pass) ──▶ 💰 Earnings released ──▶ 💸 Admin pays out
```

---

## 🛡️ Security & Moderation

- ✅ Only **approved listings** from **verified officiants** are searchable or bookable
- 📍 Venue pin code must be inside the officiant's service area *(online services exempt)*
- 🔢 OTP protection: atomic attempt counter, **5 wrong tries = 15 min lock**, constant-time compare
- 🚦 Rate limits on login, register, password reset, booking, payments, payouts, tickets and contact
- 🧼 Input validation with `express-validator`; Mongo operator keys (`$gt`, `a.b`) stripped from every request
- 🔍 Regex-escaped admin search
- 📁 Uploads limited to **PDF / JPG / PNG** with server-generated file names
- ⏱️ Unpaid bookings **auto-expire after 15 minutes** (background sweeper frees the slot)
- 💸 Refunds reverse credited earnings; payouts are blocked during open disputes
- 🔒 Server refuses to start in production with placeholder secrets or demo payments enabled
- 🪖 Helmet security headers + strict CORS

---

## 🧪 Testing

```bash
cd server
npm test
```

✅ Covers the security helpers and validators (no database or Razorpay account needed).

---

## 🖼️ Customising Images

- 🏞️ Faith images live in `client/public/faiths/<faith>/`
  → `hero.jpg`, `about.jpg`, `photo1.jpg`–`photo4.jpg`, `arch1.png`–`arch5.png`
- 🎨 Colours, headings and intro text: `client/src/lib/faiths.js`
- 📿 Custom ceremony picture: `client/public/faiths/<faith>/ceremonies/<ceremony-name>.jpg`
  *(lowercase with dashes, e.g. `nikah-marriage.jpg`)*

---

## 🚧 Not Included

- 📧 Email / SMS delivery *(password reset link prints in the server console)*
- 📱 QR-code check-in
- 🔗 Integration tests needing live MongoDB + Razorpay

---

## 🗺️ Routes at a Glance

| 🔗 Path | 📄 Page | 🔐 Access |
|---|---|---|
| `/` | Landing page | 🌍 Public |
| `/browse` | Search all ceremonies | 🌍 Public |
| `/faith/:slug` | Themed faith page | 🌍 Public |
| `/ceremonies/:id` | Ceremony & booking | 🌍 Public |
| `/login` `/register` | Authentication | 🌍 Public |
| `/bookings` | My bookings | 👨‍👩‍👧 Family |
| `/provider` | Officiant dashboard | 🧑‍🏫 Provider |
| `/admin` | Admin dashboard | 🛡️ Admin |

---

## 👨‍💻 Author

**Your Name**

- 🐙 GitHub: [@YOUR-USERNAME](https://github.com/YOUR-USERNAME)
- 💼 LinkedIn: [Your Name](https://linkedin.com/in/YOUR-PROFILE)
- 📧 Email: your.email@example.com

---

<div align="center">

### ⭐ If you like this project, please give it a star! ⭐

Made with ❤️ and 🙏 for every tradition

</div>
