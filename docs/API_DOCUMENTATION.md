# API Documentation

Base URL: `/api/v1`

### Endpoints Overview
Each of the 35 feature modules exposes RESTful endpoints:
- `GET /api/v1/<module>`: Retrieve paginated list
- `GET /api/v1/<module>/:id`: Retrieve record by ID
- `POST /api/v1/<module>`: Create new record (validated with Zod)
- `PATCH /api/v1/<module>/:id`: Update record (validated with Zod)
- `DELETE /api/v1/<module>/:id`: Remove record

### Health Check
- `GET /health`: System health and status endpoint
