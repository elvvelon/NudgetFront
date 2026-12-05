# Nudget Frontend

Minimalist Vite + React + TypeScript frontend for **Nudget** — a calm Kanban workspace with Discord reminders.

Built with React 19, TypeScript, Vite, Tailwind CSS v4, and React Router, featuring light and dark themes, drag-and-drop Kanban columns and cards, full-screen column settings, task checklists, targeted Discord nudges, and Nudget AI (goal-to-tasks breakdown & board chat).

## Prerequisites

- **Node.js** 20+ and **npm**
- **Nudget Backend** running locally on `http://127.0.0.1:8000`

## How to Run

1. Install dependencies:
   ```bash
   npm install
   ```

2. *(Optional)* Configure the API base URL if your backend runs on a different host/port. By default, Vite proxies `/api` requests to `http://127.0.0.1:8000`:
   ```bash
   cp .env.example .env
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open `http://localhost:5173` in your browser.

## Scripts

- `npm run dev` — start the Vite dev server with `/api` proxy
- `npm run build` — type-check with TypeScript and create a production build in `dist/`
- `npm run preview` — preview the production build locally
