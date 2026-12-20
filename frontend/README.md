# FinAgent AI

A responsive personal finance dashboard built with React, Vite, and Tailwind CSS v4. It connects to a Spring Boot API at `http://localhost:8080/api`.

## Run locally

```bash
npm install
npm run dev
```

The backend must be running at `http://localhost:8080` and allow requests from the Vite development origin through CORS.

## API endpoints

The API service in `src/services/api.js` uses:

- `GET /expenses` and `GET /expenses/summary` for the dashboard
- `POST /expenses` and `DELETE /expenses/{id}` for expense management
- `POST /expenses/upload-csv` with multipart field `file` for CSV imports
- `POST /ai/analyze` with `{ "query": "..." }` for AI financial advice

Use `npm run lint` and `npm run build` to validate the frontend.
