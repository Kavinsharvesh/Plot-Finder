# PlotsFinder

PlotsFinder is a Tamil Nadu-focused land marketplace built with a React + Vite frontend and an Express + MongoDB backend. It combines plot discovery, map search, seller listings, recommendations, and a market intelligence dashboard in one product.

## What The Project Includes

- Buyer-facing plot discovery
- Map-based exploration with coordinates
- Seller listing submission and approval flow
- Admin moderation for listings, contacts, and seller applications
- Recommendations powered by Atlas-backed data
- Price AI valuation powered by an XGBoost microservice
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

Machine Learning:
- Python 3
- Flask
- XGBoost
- scikit-learn
- pandas
- NumPy

## Project Structure

```text
.
├── src/                # frontend app
├── public/             # static assets
├── server/             # backend API
├── server/ml/          # Python ML microservice
├── package.json        # frontend scripts
└── server/package.json # backend scripts
```

## Main User Flows

- `Buy`: browse approved listings
- `Map`: view listings on a map
- `Recommendations`: rank matching plots using Atlas-backed listing and TN plot data
- `Price AI`: estimate plot market value using district, locality, plot type, facing, approval type, and area
- `Data Intelligence`: pricing, district momentum, and market insights
- `Sell`: create seller listings with coordinates and approval files
- `Dashboard`: seller/user dashboard
- `Admin`: listing moderation, seller application review, contact management

## Frontend Routes

Current frontend pages are defined in [src/App.tsx](src/App.tsx):

- `/`
- `/buy`
- `/map`
- `/sell`
- `/services`
- `/recommendations`
- `/price-prediction`
- `/data-intelligence`
- `/resources`
- `/plots/:plotId`
- `/login`
- `/advertise`
- `/dashboard`

Note:
- `/DataIntelligence` also exists as a legacy alias.

## Backend API Surface

Mounted in [server/index.js](server/index.js):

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
- `/api/prediction`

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

Docker / Compose root `.env`:

```env
MONGODB_URI=your_mongodb_atlas_uri
JWT_SECRET=your_jwt_secret

ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change_me
ADMIN_NAME=PlotsFinder Admin
FRONTEND_URL=http://localhost:8080

MAPBOX_TOKEN=your_mapbox_token
RAPIDAPI_KEY=
APIFY_API_KEY=

SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
MAIL_FROM=
```

Server `server/.env`:

```env
MONGODB_URI=your_mongodb_atlas_uri
JWT_SECRET=your_jwt_secret
PORT=5001
ML_SERVER_URL=http://localhost:5002

ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change_me
ADMIN_NAME=PlotsFinder Admin
FRONTEND_URL=http://localhost:8080

SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
MAIL_FROM=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_LISTINGS_FOLDER=plotsfinder/listings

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
- `ML_SERVER_URL`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `ADMIN_NAME`
- `FRONTEND_URL`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `MAIL_FROM`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `CLOUDINARY_LISTINGS_FOLDER`
- `MAPBOX_TOKEN`
- `RAPIDAPI_KEY`
- `NODE_ENV`

Docker / Compose env keys:

- `MONGODB_URI`
- `JWT_SECRET`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `ADMIN_NAME`
- `FRONTEND_URL`
- `MAPBOX_TOKEN`
- `RAPIDAPI_KEY`
- `APIFY_API_KEY`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `MAIL_FROM`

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

Create and activate a Python virtual environment for the ML service:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r server/ml/requirements.txt
```

## Running Locally

Start the ML service in terminal 1:

```bash
source .venv/bin/activate
python3 server/ml/predict.py
```

ML service runs on:

- `http://localhost:5002`

Start the backend in terminal 2:

```bash
cd server
npm run dev
```

Backend runs on:

- `http://localhost:5001`

Start the frontend in terminal 3:

```bash
npm run dev
```

Frontend runs on:

- `http://localhost:8080`

The frontend dev server proxies API requests to the backend, and the backend proxies Price AI requests to the Python ML service.

## Docker

The repository includes container files for:

- frontend via [Dockerfile](Dockerfile) and [docker/nginx/default.conf](docker/nginx/default.conf)
- backend via [server/Dockerfile](server/Dockerfile)
- ML service via [server/ml/Dockerfile](server/ml/Dockerfile)
- orchestration via [docker-compose.yml](docker-compose.yml)

What gets containerized:

- React frontend served by Nginx
- Express backend API
- Python XGBoost ML service

What does not get containerized in the current setup:

- MongoDB

The app continues to use MongoDB Atlas through `MONGODB_URI`.

### Docker Requirements

- Docker
- Docker Compose
- MongoDB Atlas connection string

### Docker Run

Create a root `.env` file for Compose with the required values, then run:

```bash
docker compose up --build
```

Open:

- `http://localhost:8080`

Container ports:

- frontend: `8080`
- backend: `5001`
- ML service: `5002`

### Docker Services

- `frontend`
  serves the built React app through Nginx and proxies `/api`, `/uploads`, and `/socket.io`
- `backend`
  runs the Express API and connects to Atlas using `MONGODB_URI`
- `ml`
  runs the Flask/XGBoost prediction service and connects to Atlas using `MONGODB_URI`

### Docker Notes

- backend talks to ML using `http://ml:5002` inside Compose
- frontend is served statically and does not rely on the Vite dev server in Docker
- uploads are persisted through the `backend_uploads` Docker volume
- Atlas must allow connections from your deployment or Docker host network
- if `MONGODB_URI` is missing or invalid, the containers will run but users will not see live data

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
npm run listings:migrate-media
```

ML service:

```bash
source .venv/bin/activate
python3 server/ml/predict.py
```

Docker:

```bash
docker compose up --build
docker compose down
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

- [server/routes/recommendations.js](server/routes/recommendations.js)
- [server/services/knnRecommendation.js](server/services/knnRecommendation.js)
- [src/pages/RecommendationsPage.tsx](src/pages/RecommendationsPage.tsx)
- [src/components/RecommendationsMap.tsx](src/components/RecommendationsMap.tsx)

## Price AI

The Price AI feature is available at:

- `/price-prediction`

Backend endpoints:

- `GET /api/prediction/health`
- `POST /api/prediction/predict`
- `POST /api/prediction/train`

It currently provides:

- live ML health checks so the UI can show whether the AI server is online
- XGBoost-based plot valuation using district, locality, plot type, facing, approval type, and area
- prediction output in lakhs
- estimated lower and upper price range around the predicted value
- on-demand retraining from listing data stored in MongoDB
- automatic local model loading from `xgboost_model.json` and `encoders.json`

Main files:

- [src/pages/PricePredictionPage.tsx](src/pages/PricePredictionPage.tsx)
- [server/routes/pricePrediction.js](server/routes/pricePrediction.js)
- [server/ml/predict.py](server/ml/predict.py)
- [server/ml/README_ML.md](server/ml/README_ML.md)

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

- [server/routes/dataIntelligence.js](server/routes/dataIntelligence.js)
- [src/pages/DataIntelligence.tsx](src/pages/DataIntelligence.tsx)
- [src/components/DataIntelligencePreview.tsx](src/components/DataIntelligencePreview.tsx)

## Seller Listing Flow

Seller listings are created from:

- `/sell`

The backend:

- validates listing input
- stores coordinates
- uploads cover photos and approval PDFs to cloud storage
- stores only cloud URLs and media metadata in MongoDB Atlas
- geocodes when coordinates are missing
- creates pending listings for admin review

Main files:

- [src/pages/SellPage.tsx](src/pages/SellPage.tsx)
- [server/routes/listings.js](server/routes/listings.js)
- [server/utils/geocodeAddress.js](server/utils/geocodeAddress.js)

## Admin Features

The backend includes admin routes for:

- stats
- listing moderation
- seller application review
- contact management
- user management

Main file:

- [server/routes/admin.js](server/routes/admin.js)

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
- Price AI Python service uses port `5002`
- Docker frontend maps `8080 -> 80`
- Docker backend maps `5001 -> 5001`
- Docker ML maps `5002 -> 5002`
- If `vite` fails to install because of version conflicts, use the versions already pinned in `package.json`
- Recommendations depend on Atlas data being present
- Price AI training depends on MongoDB listing data being present
- Docker setup still depends on MongoDB Atlas unless you add a separate Mongo container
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
- confirm `MONGODB_URI` is set correctly in Compose if using Docker

If Price AI does not start:

- confirm the virtual environment is activated
- run `pip install -r server/ml/requirements.txt`
- confirm port `5002` is free
- confirm `MONGODB_URI` is valid if the model needs to retrain from database data

If Docker containers start but no live data appears:

- confirm the root `.env` used by Compose includes `MONGODB_URI`
- confirm MongoDB Atlas network access allows the deployment or Docker host
- confirm backend can reach Atlas from the container network
- confirm ML can also reach Atlas if prediction retraining is needed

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
python3 -m venv .venv
source .venv/bin/activate
pip install -r server/ml/requirements.txt
python3 server/ml/predict.py

# terminal 2
cd server
npm install
npm run dev

# terminal 3
npm install
npm run dev
```

Then open:

- `http://localhost:8080`

For Docker instead:

```bash
docker compose up --build
```
