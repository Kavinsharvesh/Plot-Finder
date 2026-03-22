# PlotsFinder

PlotsFinder is a Tamil Nadu-focused land marketplace built with a React + Vite frontend and an Express + MongoDB backend. It combines plot discovery, map search, seller listings, recommendations, and a market intelligence dashboard in one product.

## What The Project Includes

- Buyer-facing plot discovery
- Map-based exploration with coordinates
- Seller listing submission and approval flow
- Admin moderation for listings, contacts, and seller applications
- Recommendations powered by Atlas-backed data
- Data Intelligence dashboard powered by live listing aggregates
- Contact and inquiry management

## Tech Stack

Frontend:
- React 18
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- React Router
- TanStack Query
- Framer Motion
- Recharts
- Mapbox GL

Backend:
- Node.js
- Express
- MongoDB Atlas with Mongoose
- JWT auth
- Multer uploads
- Nodemailer
- Helmet
- express-rate-limit

## Project Structure

```text
.
├── src/                # frontend app
├── public/             # static assets
├── server/             # backend API
├── package.json        # frontend scripts
└── server/package.json # backend scripts
```

## Main User Flows

- `Buy`: browse approved listings
- `Map`: view listings on a map
- `Recommendations`: rank matching plots using Atlas-backed listing and TN plot data
- `Data Intelligence`: pricing, district momentum, and market insights
- `Sell`: create seller listings with coordinates and approval files
- `Dashboard`: seller/user dashboard
- `Admin`: listing moderation, seller application review, contact management

## Frontend Routes

Current frontend pages are defined in [src/App.tsx](/Users/gokulkrishna/Plot-Finder/src/App.tsx):

- `/`
- `/buy`
- `/map`
- `/sell`
- `/services`
- `/recommendations`
- `/data-intelligence`
- `/resources`
- `/plots/:plotId`
- `/login`
- `/advertise`
- `/dashboard`

Note:
- `/DataIntelligence` also exists as a legacy alias.

## Backend API Surface

Mounted in [server/index.js](/Users/gokulkrishna/Plot-Finder/server/index.js):

- `/api/auth`
- `/api/plots`
- `/api/listings`
- `/api/admin`
- `/api/seller-applications`
- `/api/contact`
- `/api/properties`
- `/api/data-intelligence`
- `/api/scrape`
- `/api/tn-plots`
- `/api/recommendations`

Health check:

- `GET /api/health`

## Requirements

- Node.js 20+ recommended
- npm
- MongoDB Atlas database
- Mapbox token for map features

## Environment Variables

Do not commit real secrets. Create local `.env` files only.

Root `.env`:

```env
VITE_MAPBOX_TOKEN=your_mapbox_token
```

Optional root env:

```env
VITE_API_TARGET=http://localhost:5001
```

Server `server/.env`:

```env
MONGODB_URI=your_mongodb_atlas_uri
JWT_SECRET=your_jwt_secret
PORT=5001

ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change_me
ADMIN_NAME=PlotsFinder Admin
FRONTEND_URL=http://localhost:8080

SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
MAIL_FROM=

MAPBOX_TOKEN=your_mapbox_token
RAPIDAPI_KEY=your_rapidapi_key
NODE_ENV=development
```

Environment keys currently used in code:

- `VITE_MAPBOX_TOKEN`
- `VITE_API_TARGET`
- `MONGODB_URI`
- `JWT_SECRET`
- `PORT`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `ADMIN_NAME`
- `FRONTEND_URL`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `MAIL_FROM`
- `MAPBOX_TOKEN`
- `RAPIDAPI_KEY`
- `NODE_ENV`

## Installation

Install frontend dependencies:

```bash
npm install
```

Install backend dependencies:

```bash
cd server
npm install
cd ..
```

## Running Locally

Start the backend:

```bash
cd server
npm run dev
```

Backend runs on:

- `http://localhost:5001`

Start the frontend in another terminal:

```bash
npm run dev
```

Frontend runs on:

- `http://localhost:8080`

The frontend dev server proxies API requests to the backend.

## Useful Scripts

Frontend:

```bash
npm run dev
npm run build
npm run test
npm run lint
```

Backend:

```bash
cd server
npm run dev
npm run start
npm run seed
npm run seed:marketplace
```

## Recommendations Module

The recommendations feature is available at:

- `/recommendations`

Backend endpoint:

- `GET /api/recommendations`

How it works:

- reads Atlas-backed data
- uses approved listings across districts
- also supports TN plot data where available
- returns `lat` and `lng` so results can be shown on a map

Main files:

- [server/routes/recommendations.js](/Users/gokulkrishna/Plot-Finder/server/routes/recommendations.js)
- [server/services/knnRecommendation.js](/Users/gokulkrishna/Plot-Finder/server/services/knnRecommendation.js)
- [src/pages/RecommendationsPage.tsx](/Users/gokulkrishna/Plot-Finder/src/pages/RecommendationsPage.tsx)
- [src/components/RecommendationsMap.tsx](/Users/gokulkrishna/Plot-Finder/src/components/RecommendationsMap.tsx)

## Data Intelligence

The Data Intelligence module is available at:

- `/data-intelligence`

Backend endpoint:

- `GET /api/data-intelligence`

It currently provides:

- total tracked plots
- average pricing
- area size ranges
- district momentum
- facing distribution
- approval distribution
- feature insights

Main files:

- [server/routes/dataIntelligence.js](/Users/gokulkrishna/Plot-Finder/server/routes/dataIntelligence.js)
- [src/pages/DataIntelligence.tsx](/Users/gokulkrishna/Plot-Finder/src/pages/DataIntelligence.tsx)
- [src/components/DataIntelligencePreview.tsx](/Users/gokulkrishna/Plot-Finder/src/components/DataIntelligencePreview.tsx)

## Seller Listing Flow

Seller listings are created from:

- `/sell`

The backend:

- validates listing input
- stores coordinates
- uploads cover photos and approval PDFs
- geocodes when coordinates are missing
- creates approved listings

Main files:

- [src/pages/SellPage.tsx](/Users/gokulkrishna/Plot-Finder/src/pages/SellPage.tsx)
- [server/routes/listings.js](/Users/gokulkrishna/Plot-Finder/server/routes/listings.js)
- [server/utils/geocodeAddress.js](/Users/gokulkrishna/Plot-Finder/server/utils/geocodeAddress.js)

## Admin Features

The backend includes admin routes for:

- stats
- listing moderation
- seller application review
- contact management
- user management

Main file:

- [server/routes/admin.js](/Users/gokulkrishna/Plot-Finder/server/routes/admin.js)

## Testing

Frontend tests:

```bash
npm run test
```

Backend smoke script:

```bash
cd server
node test-api.js
```

## Known Local Development Notes

- Frontend dev server uses port `8080`
- Backend uses port `5001`
- If `vite` fails to install because of version conflicts, use the versions already pinned in `package.json`
- Recommendations depend on Atlas data being present
- Maps require a valid Mapbox token
- Email flows require SMTP env vars

## Troubleshooting

If frontend does not start:

- run `npm install`
- confirm `vite` is installed
- confirm Node version is compatible

If backend does not start:

- confirm `server/.env` exists
- confirm `MONGODB_URI` is valid
- confirm port `5001` is free

If map features do not render:

- confirm `VITE_MAPBOX_TOKEN` is set in root `.env`

If recommendations return empty results:

- confirm approved listings exist in Atlas for the selected district
- confirm backend is running on `5001`
- confirm the current server process has been restarted after backend changes

## Current Gaps / Pending Work

Areas still worth improving:

- richer README examples for API request/response payloads
- deployment documentation
- district/locality landing page generation
- stronger trust and conversion layers on listing pages
- downloadable and filterable market research in Data Intelligence
- more complete production security hardening for admin-only routes

## Quick Start

If you just want to run the project:

```bash
# terminal 1
cd server
npm install
npm run dev

# terminal 2
npm install
npm run dev
```

Then open:

- `http://localhost:8081`
