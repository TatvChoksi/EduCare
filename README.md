# EduNova — Complete MERN Online Tutor & Learning Platform

A full-stack Online Tutor and Student Learning Management Platform built with MongoDB, Express.js, React (Vite + Tailwind CSS), Node.js, and Socket.IO.

## Prerequisites
- Node.js 20+
- MongoDB (local server on `127.0.0.1:27017` or MongoDB Atlas)

## Setup & Installation

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
node src/scripts/createAdmin.js
node src/scripts/seed.js
npm run dev
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Demo Accounts (from `seed.js`)
- **Admin**: `admin@edunova.local` / `Admin@123456`
- **Tutor (Course Captain)**: `tutor@edunova.local` / `Password@123`
- **Student**: `student@edunova.local` / `Password@123`

## Running Tests
```bash
cd backend
npm test
```

## Documentation
- [SECURITY.md](./SECURITY.md) — Authentication, RBAC, CSRF, rate limiting, and proctoring privacy controls.
- [DATABASE_RELATIONSHIPS.md](./DATABASE_RELATIONSHIPS.md) — Overview of all 31 MongoDB collections.
