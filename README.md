# FinAgent AI

FinAgent AI is a personal finance assistant for recording expenses, importing expense history from CSV, and turning spending patterns into practical budget recommendations. Its Spring Boot API stores expenses in PostgreSQL and can run a sequential, tool-enabled multi-agent analysis.

## Multi-agent architecture

```mermaid
flowchart LR
    U[User query] --> S[Supervisor Agent]
    S --> D[Data Analyst Agent]
    D --> T[ExpenseTools]
    T --> R[(ExpenseRepository / PostgreSQL)]
    D --> B[Budget Advisor Agent]
    B --> S
    S --> A[Final answer + execution logs]
```

The supervisor runs the Data Analyst and Budget Advisor in sequence, with a two-step limit. The analyst can use expense repository tools; the advisor receives the analyst's findings and has no direct database tools.

## Tech stack

- Java 21, Spring Boot 4.2, Spring Data JPA, Jakarta Validation
- PostgreSQL
- Spring AI OpenAI-compatible chat client configured for Gemini
- OpenCSV for CSV expense import
- React 18, Vite, Axios
- Docker and GitHub Actions

## Benchmark

k6 load-test summary: **0% error rate across 4,114 requests at 100 VUs**.

## Local setup

### Backend

Requirements: Java 21, Maven 3.9+, and a PostgreSQL database.

Set the connection values and Gemini API key in your shell:

```bash
export SPRING_DATASOURCE_URL='jdbc:postgresql://localhost:5432/finagentai'
export SPRING_DATASOURCE_USERNAME='postgres'
export SPRING_DATASOURCE_PASSWORD='<your-local-database-password>'
export GEMINI_API_KEY='<your-gemini-api-key>'
./mvnw spring-boot:run
```

The API listens on `http://localhost:8080`. `application.properties` provides a local JDBC URL and username; the database password and Gemini key have non-secret fallbacks, but real credentials should be supplied through environment variables.

### Frontend

Requirements: Node.js 20+ and npm.

```bash
cd frontend
npm install
VITE_API_BASE_URL=http://localhost:8080/api npm run dev
```

Vite serves the frontend on `http://localhost:5173`. `VITE_API_BASE_URL` is optional and defaults to `http://localhost:8080/api`.

## API endpoints

- `POST /api/expenses` — create an expense
- `GET /api/expenses` — list expenses; supports optional category and date-range filters
- `GET /api/expenses/{id}` — retrieve an expense
- `PUT /api/expenses/{id}` — update an expense
- `DELETE /api/expenses/{id}` — delete an expense
- `POST /api/expenses/upload-csv` — import a multipart CSV with `date,title,amount,category,description` columns
- `GET /api/expenses/summary` — total spending and category breakdown
- `POST /api/ai/analyze` — run sequential agent analysis (JSON body: `{"query":"..."}`)

## Docker deployment

Build the backend image from the repository root:

```bash
docker build -t finagent-ai:latest .
```

Run it with your managed PostgreSQL connection and API key provided as environment variables:

```bash
docker run --rm -p 8080:8080 \
  -e SPRING_DATASOURCE_URL='jdbc:postgresql://<db-host>:5432/<database>?sslmode=require' \
  -e SPRING_DATASOURCE_USERNAME='<database-user>' \
  -e SPRING_DATASOURCE_PASSWORD='<database-password>' \
  -e GEMINI_API_KEY='<your-gemini-api-key>' \
  -e FRONTEND_URL='https://<your-frontend-domain>' \
  finagent-ai:latest
```

Deploy the Vite frontend as a static site. Configure `VITE_API_BASE_URL` at build time to the public API URL ending in `/api`; set the backend's `FRONTEND_URL` to the frontend origin. Keep database credentials and model API keys in the deployment platform's secret store, not in source control or the frontend bundle.

The backend exposes Spring Boot Actuator health at `/actuator/health`.

## Continuous integration

GitHub Actions runs on pushes and pull requests targeting `main`. The backend job uses Java 21 and Maven caching to run `mvn clean compile`; the frontend job uses Node 20 to install npm dependencies and build the Vite app.
