# SpaceCraft AI

**Reimagine Your Space.** — An AI-powered interior design web application for redesigning rooms, exploring architectural styles, planning renovation budgets in INR, saving projects, and exporting PDF design reports.

## Features

- **Editorial Landing Page**: Architectural interior showcase with an interactive before-and-after room transformation slider, process overview, curated style gallery, and featured transformations.
- **AI Design Studio**: Step-by-step workspace to upload a room photo (JPG, PNG, WEBP), enter room type and dimensions, pick from 10 design styles, set budget and preferences in INR, and generate a tailored redesign concept.
- **Design Results Dashboard**: Original vs. redesigned comparison slider, design concept narrative, colour palette with HEX codes (click to copy), furniture and material recommendations, layout/lighting suggestions, save/regenerate actions, and downloadable PDF reports.
- **Intelligent Budget Planner**: Editable INR cost breakdown across furniture, flooring, wall paint, lighting, decoration, labour, and miscellaneous expenses with dynamic totals, remaining budget tracking, and utilization chart.
- **Explore Design Styles**: Filterable inspiration gallery by style and room category with signature palettes, recommended materials, and one-click "Use This Style".
- **My Projects & Auth**: Firebase Authentication with PostgreSQL persistence (via Drizzle ORM) to save, rename, duplicate, export, and delete projects.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Recharts, jsPDF
- **Backend**: Express, TypeScript (`tsx server.ts`)
- **AI**: Google GenAI SDK (`@google/genai`) server-side proxy routes
- **Database & Auth**: PostgreSQL with Drizzle ORM, Firebase Auth / Firebase Admin

## Prerequisites

- Node.js 20+ (LTS recommended)
- PostgreSQL database (for saved projects and user profiles)
- Firebase project configuration (`firebase-applet-config.json`)
- Gemini API key (note: live image generation requires a billing-enabled `GEMINI_API_KEY`)

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env` and fill in your values (never commit `.env`):

   ```bash
   cp .env.example .env
   ```

   Variables used by the server:
   - `GEMINI_API_KEY` — Gemini API key for room analysis and (if billing-enabled) exact photo-editing redesigns
   - `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` — Optional free-tier Cloudflare Workers AI credentials (`@cf/black-forest-labs/flux-1-schnell`) used automatically as a $0 image generation fallback when Gemini image editing hits paid-tier quota limits
   - `APP_URL` — Public base URL where the app runs (optional locally)
   - `PORT` — Server port (defaults to `3000`)
   - `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME` — PostgreSQL connection settings
   - `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` — Admin credentials used by Drizzle CLI (`src/db/drizzle.config.ts`)

3. **Run the development server**

   ```bash
   npm run dev
   ```

   The app runs on `http://localhost:3000`.

## Available Scripts

- `npm run dev` — Start the Express + Vite development server (`tsx server.ts`)
- `npm run build` — Build the production client bundle (`vite build`)
- `npm run start` — Start the production server (`tsx server.ts`)
- `npm run preview` — Preview the Vite build
- `npm run lint` — Type-check the codebase (`tsc --noEmit`)
- `npm run clean` — Remove build outputs (`dist`, `server.js`)

## Notes

- Environment files (`.env*`, except `.env.example`) and temporary local browser test folders (`.playwright-cli/`) are excluded via `.gitignore`.
- Image generation automatically tries: (1) Gemini photo-to-photo editing when `GEMINI_API_KEY` has billing enabled, (2) Cloudflare Workers AI (`FLUX.1-schnell`) when `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` are set, and (3) a built-in keyless Pollinations.ai concept renderer (free, rate-limited to ~1 image every 45 seconds per network).
