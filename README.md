# Pashu Aahar Business Management System (Vyapar Flow)

Full-stack Pashu Aahar Business Management System built with **React + Vite + TypeScript + Tailwind CSS + Recharts** on the frontend and **Node.js + Express + TypeScript + Prisma + SQLite** on the backend.

## Features
- **Dashboard**: KPI summary cards, Monthly Sales & Collection charts (Recharts), Outstanding Balance overview, and Recent Activity feed.
- **Customers & Traditional Bahi-Khata**: Customer directory, individual Khata ledger (`Jama +` / `Payment -` / Running Balance), delivery & payment history, PDF/Print statements, and WhatsApp sharing.
- **Deliveries & Bills/Invoices**: Automatic default market rate, editable actual rate per delivery (preserving historical rates), printable A4 invoices with optional GST, Bank/UPI details, and WhatsApp sharing.
- **Drivers, Trips & Payments**: Dedicated driver directory, vehicle & license tracking, trip fare + route expense (`bhatta`) logs, driver payments, and per-driver balance ledger.
- **Reports & Settings**: Daily/Monthly/Customer/Payment/Outstanding/Delivery reports with Excel (CSV) & PDF export, plus Dark/Light theme and English/Hindi (`EN` / `हिंदी`) support.
- **Bilingual AI Assistant (Double-Permission Guarded)**: Live Q&A over all business data + database actions protected by a 2-step confirmation workflow.

## Local Setup

### 1. Install dependencies
```bash
npm install
npm --prefix server install
```

### 2. Configure & seed backend database
Copy `server/.env.example` to `server/.env` (adjust `JWT_SECRET` as needed), then run:
```bash
cd server
npx prisma generate
npm run db:push
npm run db:seed
```

### 3. Run backend and frontend
In terminal 1 (Backend on port `5000`):
```bash
cd server
npm run dev
```

In terminal 2 (Frontend on port `5173`, proxying `/api` to `localhost:5000`):
```bash
npm run dev -- --host
```

## Demo Login Credentials
- **Email**: `vikram@shreepashuaahar.in`
- **Password**: `Admin@123`
