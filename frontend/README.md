# StockFlow frontend

StockFlow is a React inventory workspace backed by the Django REST API in `../backend`. Sign in to view inventory, create products with variants, record purchases and sales, and review the resulting stock history.

## Run locally

These commands start from the repository root. Development was verified with Python 3.12 and Node.js 24.

In one terminal, start Django.

```sh
cd backend
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

In another terminal, start Vite.

```sh
cd frontend
npm ci
cp .env.example .env.local
npm run dev -- --port 5173
```

Open [the local workspace](http://localhost:5173). Create an account and sign in. `VITE_API_BASE_URL` defaults to `http://127.0.0.1:8000/api`. Django accepts API requests from `localhost:5173` and `127.0.0.1:5173` and serves uploaded media under `/media/` in development.

Run `npm run lint` and `npm run build` in `frontend/` to check the app. Vite writes the production bundle to `frontend/dist/`. A static host must send application routes such as `/products/new` to `index.html` on a direct visit.

## Frontend structure

```text
frontend/
├── public/                   StockFlow icon
├── src/
│   ├── components/
│   │   ├── liquid-glass/     Official shadcn registry files
│   │   └── ui/               Brand, Deploy button, pagination
│   ├── features/
│   │   ├── auth/             Account forms and auth context
│   │   ├── products/         Catalog, creation, preview, details
│   │   └── inventory/        Stock adjustments and transaction history
│   ├── layouts/              Workspace header and responsive navigation
│   ├── lib/                  Axios, query client, sessions and errors
│   ├── pages/                Overview, activity chart and aggregation
│   ├── routes/               Public and protected routes
│   ├── index.css
│   └── main.jsx
├── .env.example
├── components.json
├── eslint.config.js
├── index.html
├── jsconfig.json
├── package.json
├── package-lock.json
└── vite.config.js
```

## API integration

| Method | Path | Used for |
| --- | --- | --- |
| POST | `/api/auth/register/` | Register with username, email, password and confirmation |
| POST | `/api/auth/login/` | Obtain an access and refresh token |
| POST | `/api/auth/refresh/` | Restore a session or renew its access token |
| GET | `/api/products/` | Paginated catalog, product lookup and overview totals |
| POST | `/api/products/` | Create a product and its variant combinations |
| GET | `/api/inventory/stocks/<product_uuid>/` | Paginated SKUs, selected options and available quantities |
| POST | `/api/inventory/purchase/` | Increase the selected SKU’s stock |
| POST | `/api/inventory/sale/` | Decrease the selected SKU’s stock |
| GET | `/api/inventory/transactions/` | Read movement history and calculate daily movement counts |

Django also exposes `POST /api/auth/verify/`. This endpoint was checked during integration testing. The app restores the session by exchanging the saved refresh token for a new access token.

### Inventory

- The catalog searches and filters the displayed page. A direct product link resolves metadata through the paginated catalog, then loads its SKU balances. A cold lookup can require multiple requests.
- Product creation accepts arbitrary variant names and multiple options, checks duplicates, and previews up to the backend limit of 1,000 combinations. It uses JSON for text and an indexed multipart form with a file. The backend creates the SKUs.
- Stock dialogs preview quantities using eight-decimal fixed-point arithmetic. They refresh balances and history from the server and keep rejected movements open for correction. Mutation retries are disabled.
- The dashboard reads all catalog pages for inventory totals and enough transaction pages to cover the selected local calendar period. The chart counts movements. The transaction serializer identifies the creator by user ID.
- SQLite can round a very small fractional movement on a very large balance. A check at 900 billion units reproduced loss of a 0.00000001 increment. The confirmed balances shown in the UI come from Django.

### Authentication

The access token stays in memory. The refresh token and username use tab-scoped `sessionStorage` so a reload can restore the session. Scripts with access to the origin can read this storage, including scripts running through an XSS vulnerability. Concurrent unauthorized responses share a refresh request. Logout clears the session and cached inventory.

### Deploy button

The authenticated workspace header uses the official Liquid Glass `GlassActionButton`. Deploy runs a 1.4-second local preview and shows **Deploying…** while pending. The component draws its own checkmark beside **Deployed** and keeps the success state across workspace navigation. StockFlow currently has no deployment service.

The shadcn CLI installed the component with the registry command below. The application customizes it through props in `src/components/ui/DeployButton.jsx`. [GlassActionButton documentation](https://liquidglass.onemorethink.dev/docs/action-button.md)

```sh
npx shadcn@latest add https://liquidglass.onemorethink.dev/r/action-button.json
```

## Backend setup changes

`django-cors-headers` handles development CORS, and Django’s development media route serves uploaded product images. A data migration initializes a missing product ID counter from the highest existing product ID so the first product can be created on a fresh database.
