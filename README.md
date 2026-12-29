# Order Manager Web App

A modern, responsive web application for managing orders in real time using React, Vite, Tailwind CSS, and Supabase.

## Features
- **3 Dynamic Views**:
  - **Pending** (`/`): Orders awaiting review or confirmation.
  - **Confirmed** (`/confirmed`): Approved orders ready for delivery or processing.
  - **Cancelled** (`/cancelled`): Rejected or cancelled orders with permanent deletion capability.
- **Realtime Sync**: Subscribed to Supabase PostgreSQL changes so new orders and status updates appear instantly without page reloads.
- **Optimistic UI Updates**: Immediate state updates with automatic rollback and error alerts if any database operation fails.
- **Safety First**: Permanent delete is exclusively available on the Cancelled page and protected by a confirmation modal.
- **Responsive Layout**: Clean modern grid (1 column on mobile, 2 on tablet, 3 on desktop) with dark mode aesthetics and live badges.

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` (or update your existing `.env`):
```bash
cp .env.example .env
```

Open `.env` and configure your Supabase project credentials:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

> **Note**: Never commit your actual `.env` file containing private keys.

### 3. Supabase Table Structure
The application connects to the table named `"n8n-project"` with the following columns:
- `id` (Unique identifier, primary key)
- `"Name"` (text)
- `"Phone number"` (text)
- `"Address"` (text)
- `"Order"` or `order` (text / json)
- `"Quantity"` or `"Items"` or `quantity` (numeric / text)
- `status` (text: `"pending"`, `"confirmed"`, or `"cancelled"`, defaults to `"pending"`)

Make sure Realtime is enabled for the `n8n-project` table in your Supabase dashboard:
*Database -> Publications -> supabase_realtime -> Add table 'n8n-project'*

### 4. Run Development Server
```bash
npm run dev
```

Open your browser at the URL shown in your terminal (typically `http://localhost:5173` or `http://localhost:5174`).

---

## Build for Production
```bash
npm run build
```
Preview the production build:
```bash
npm run preview
```
