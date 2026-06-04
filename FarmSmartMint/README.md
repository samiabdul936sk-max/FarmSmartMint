# 🌱 FarmSmartMint
**Smart Agriculture Platform — Predict. Grow. Profit.**

AI-powered crop predictions, soil analysis, disease detection, multilingual farming assistant.

---

## ⚡ Quick Start

### 1. Install Node.js
→ https://nodejs.org → Download the **LTS** version and install it

### 2. Install PostgreSQL
→ https://www.postgresql.org/download → Pick your OS, install it
→ During install, it asks you to **set a password** — write it down!

### 3. Create the database
Open your terminal (or Command Prompt) and type:
```
psql -U postgres
```
Enter your PostgreSQL password, then:
```sql
CREATE DATABASE farmsmartmint;
\q
```

### 4. Set up your .env file
In VS Code terminal:
```
copy .env.example .env
```
*(On Mac/Linux: `cp .env.example .env`)*

Open `.env` and change `yourpassword` to your actual PostgreSQL password:
```
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/farmsmartmint
```

### 5. Install and run
```
npm install
npm start
```

✅ The server starts and **automatically creates all database tables + admin account**.

---

## 🌐 Open the App
**http://localhost:3000**

## 🔐 Admin Panel
**http://localhost:3000/admin**

| Field    | Value                      |
|----------|---------------------------|
| Phone    | `8341849936`              |
| Email    | `admin@farmsmartmint.com` |
| Password | `sami@123`                |

---

## 📁 Project Structure
```
FarmSmartMint/
├── server.js          ← Main server (starts everything, auto-creates tables)
├── db.js              ← Database connection
├── email.js           ← Email service (optional)
├── routes/
│   ├── auth.js        ← Register / Login / Profile
│   ├── admin.js       ← Admin panel APIs
│   ├── predictions.js ← AI soil analysis & crop predictions
│   ├── disease.js     ← Disease detection
│   ├── chatbot.js     ← AI farming assistant
│   ├── farmers.js     ← Farmer profile management
│   ├── feedback.js    ← Feedback system
│   ├── notifications.js
│   └── analytics.js   ← Charts & stats
├── public/            ← Built React frontend (ready to use)
├── package.json
├── .env.example
└── README.md
```

---

## 🔄 Every time you want to run the app
Just open VS Code, open the terminal, and type:
```
npm start
```
Then open: **http://localhost:3000**

---

## 🆘 Common Errors & Fixes

**"DATABASE_URL is not set"**
→ You haven't created the `.env` file yet. Copy `.env.example` to `.env`

**"connection refused" or "ECONNREFUSED"**
→ PostgreSQL is not running. Start it from your system services or pgAdmin

**"password authentication failed"**
→ Wrong password in `.env`. Update `DATABASE_URL` with the correct password

**"Cannot find module"**
→ Run `npm install` first

**Port 3000 already in use**
→ Change `PORT=3001` in your `.env` file
