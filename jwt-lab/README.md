<div align="center">

# 🔐 JWT Login + Profile API

A simple REST API for **user registration, login and profile** using **Node.js, Express, MongoDB and JWT**.

![Node.js](https://github.com/jesskp0886-spec/Node-js/blob/4a3780613b37cb7e86c8f1b471c8ee699ee75566/jwt-lab/output/img-1.png)
![Express](https://github.com/jesskp0886-spec/Node-js/blob/4a3780613b37cb7e86c8f1b471c8ee699ee75566/jwt-lab/output/img-2.png)
![MongoDB](https://github.com/jesskp0886-spec/Node-js/blob/4a3780613b37cb7e86c8f1b471c8ee699ee75566/jwt-lab/output/img-3.png)
![JWT](https://github.com/jesskp0886-spec/Node-js/blob/4a3780613b37cb7e86c8f1b471c8ee699ee75566/jwt-lab/output/img-4.png)

</div>

---

## 📑 Table of Contents

- [✨ Features](#-features)
- [🛠️ Tech Stack](#️-tech-stack)
- [📁 Project Structure](#-project-structure)
- [🚀 Getting Started](#-getting-started)
- [🔧 Environment Variables](#-environment-variables)
- [📡 API Endpoints](#-api-endpoints)
- [📬 Request and Response Examples](#-request-and-response-examples)
- [🧪 Testing with Postman](#-testing-with-postman)
- [🔄 How Authentication Works](#-how-authentication-works)
- [🧯 Troubleshooting](#-troubleshooting)
- [🔒 Security Tips](#-security-tips)
- [📄 License](#-license)

---

## ✨ Features

- 📝 User registration with validation
- 🔑 Login with email and password
- 🔐 Password hashing using **bcryptjs**
- 🎟️ JWT token generation with expiry time
- 🛡️ Auth middleware to protect routes
- 👤 Protected profile route (password is never returned)
- 👋 Simple logout route

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| 🟢 Node.js | JavaScript runtime |
| 🚂 Express.js | Web server and routing |
| 🍃 MongoDB + Mongoose | Database and data models |
| 🎟️ jsonwebtoken | Create and verify JWT tokens |
| 🔐 bcryptjs | Hash and compare passwords |
| 🌱 dotenv | Load environment variables |
| 🔁 nodemon | Auto restart server in development |
| 📮 Postman | API testing |

---

## 📁 Project Structure

```
jwt-lab/
├── models/
│   └── User.js          # User schema and model
├── middleware/
│   └── auth.js          # JWT verification middleware
├── .env                 # Secret values (not uploaded to GitHub)
├── .gitignore
├── package.json
├── server.js            # Main file with all routes
└── README.md
```

---

## 🚀 Getting Started

### ✅ Prerequisites

- [Node.js](https://nodejs.org/) installed (check with `node -v`)
- A MongoDB database: [MongoDB Atlas](https://www.mongodb.com/atlas) (free) or local MongoDB
- [Postman](https://www.postman.com/) for testing

### 📥 Installation

**1. Clone the repository**

```bash
git clone https://github.com/YOUR_USERNAME/jwt-lab.git
cd jwt-lab
```

**2. Install packages**

```bash
npm install
```

**3. Create a `.env` file** in the root folder (see [Environment Variables](#-environment-variables))

**4. Start the server**

```bash
npm run dev
```

For production, use:

```bash
npm start
```

**5. Check the terminal.** You should see:

```
Server running on port 5000
MongoDB connected
```

🎉 Your API is ready at `http://localhost:5000`

---

## 🔧 Environment Variables

Create a file named `.env` in the project root:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_link
JWT_SECRET=your_long_random_secret_key
JWT_EXPIRES_IN=1d
```

| Variable | Description |
|---|---|
| `PORT` | Port number for the server |
| `MONGO_URI` | MongoDB connection link |
| `JWT_SECRET` | Secret key used to sign tokens |
| `JWT_EXPIRES_IN` | Token life time (example: `1d`, `2h`, `15m`) |

**MongoDB Atlas example:**

```env
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/jwt-lab?retryWrites=true&w=majority
```

**Local MongoDB example:**

```env
MONGO_URI=mongodb://127.0.0.1:27017/jwt-lab
```

> ⚠️ Remove the `<` and `>` symbols around your password. Never upload your real `.env` file to GitHub.

---

## 📡 API Endpoints

Base URL: `http://localhost:5000`

| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/register` | ❌ No | Create a new user |
| `POST` | `/api/login` | ❌ No | Login and receive a token |
| `GET` | `/api/profile` | ✅ Yes | Get logged-in user details |
| `POST` | `/api/logout` | ✅ Yes | Logout message |

---

## 📬 Request and Response Examples

### 📝 Register

`POST /api/register`

**Request body**

```json
{
  "name": "Rahul Patel",
  "email": "rahul@example.com",
  "password": "123456"
}
```

**Response `201 Created`**

```json
{
  "message": "User registered successfully",
  "user": {
    "id": "665f1c2e8b1e4a0012a3b4c5",
    "name": "Rahul Patel",
    "email": "rahul@example.com"
  }
}
```

### 🔑 Login

`POST /api/login`

**Request body**

```json
{
  "email": "rahul@example.com",
  "password": "123456"
}
```

**Response `200 OK`**

```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "665f1c2e8b1e4a0012a3b4c5",
    "name": "Rahul Patel",
    "email": "rahul@example.com"
  }
}
```

### 👤 Get Profile (Protected)

`GET /api/profile`

**Header**

```
Authorization: Bearer <your_token>
```

**Response `200 OK`**

```json
{
  "user": {
    "_id": "665f1c2e8b1e4a0012a3b4c5",
    "name": "Rahul Patel",
    "email": "rahul@example.com",
    "createdAt": "2026-12-11T08:00:00.000Z",
    "updatedAt": "2026-12-11T08:00:00.000Z"
  }
}
```

### 👋 Logout (Protected)

`POST /api/logout`

**Header**

```
Authorization: Bearer <your_token>
```

**Response `200 OK`**

```json
{
  "message": "Logged out. Please delete the token on the client side."
}
```

### ❗ Error Responses

| Status | Message | When it happens |
|---|---|---|
| `400` | All fields are required | Missing name, email or password |
| `400` | Email already registered | Email already exists |
| `401` | Invalid email or password | Wrong login details |
| `401` | No token, access denied | Token not sent |
| `401` | Invalid or expired token | Wrong or old token |
| `404` | User not found | User was deleted |
| `500` | Server error | Something went wrong on the server |

---

## 🧪 Testing with Postman

1. 📝 **Register** a user with `POST /api/register`
2. 🔑 **Login** with `POST /api/login` and copy the `token` (without quotes)
3. 👤 Open `GET /api/profile`
4. Go to **Authorization** tab → Type **Bearer Token** → paste the token
5. Click **Send** ✅

**Negative tests to try:**

- ❌ Profile without a token
- ❌ Profile with a wrong token
- ❌ Login with a wrong password
- ❌ Register with the same email twice

---

## 🔄 How Authentication Works

```
📝 Register  →  Password is hashed with bcrypt  →  User saved in MongoDB
🔑 Login     →  Password is checked             →  Server creates a JWT
📦 Client    →  Sends token in the Authorization header
🛡️ Middleware →  Verifies token                 →  Adds user ID to the request
👤 Profile   →  Finds user by ID                →  Returns user details
```

A JWT has 3 parts: `header.payload.signature`. The payload is only encoded, not encrypted, so never store passwords inside a token.

**About logout:** JWT is stateless, so the server does not store tokens. The client logs out by deleting the token. 🗑️

---

## 🧯 Troubleshooting

| Problem | Solution |
|---|---|
| `Cannot find module 'dotenv'` | Run `npm install` inside the project folder |
| `querySrv ECONNREFUSED` | Your network blocks MongoDB Atlas SRV lookup. Try a phone hotspot, change DNS to `8.8.8.8`, or add `require('dns').setServers(['8.8.8.8', '8.8.4.4']);` as the first line of `server.js` |
| `bad auth` / `Authentication failed` | MongoDB username or password is wrong |
| `ENOTFOUND` | Typo or placeholder text in `MONGO_URI` |
| `secretOrPrivateKey must have a value` | `.env` is missing or `JWT_SECRET` is not set |
| `Invalid or expired token` | Login again and paste the new token without quotes |
| `Cannot GET /` | Normal. This API only has `/api/...` routes. Use Postman |

---

## 🔒 Security Tips

- 🙈 Never commit your `.env` file
- 🔑 Use a long random `JWT_SECRET` in real projects
- ⏳ Use short token expiry for better safety
- 🌍 Remove `0.0.0.0/0` from the Atlas IP list after testing
- 🚦 Add rate limiting and input validation for production apps

---

## 🚧 Future Improvements

- ✏️ Update profile route
- 🔁 Change password route
- 🔄 Refresh tokens
- 🗂️ Split routes into separate files
- 🧪 Add automated tests

---

## 📄 License

This project is licensed under the **MIT License**. 

---

<div align="center">

Made with ❤️ using Node.js, Express and MongoDB

⭐ If you like this project, give it a star on GitHub!

</div>
