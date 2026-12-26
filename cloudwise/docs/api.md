# CloudWise REST API

All API routes are dynamic Next.js App Router handlers under `cloudwise/app/api/`.

## Health check

### `GET /health` and `GET /api/health`
Returns hackathon evaluation metadata and service readiness without requiring a database connection. `/health` rewrites to `/api/health` via `next.config.js`.

**Response (`200 OK`)**
```json
{
  "roll_no": "2500320100727",
  "problem": 2,
  "commit": "a1b2c3d",
  "status": "ok",
  "service": "cloudwise",
  "databaseConfigured": true,
  "timestamp": "2026-12-26T05:00:00.000Z"
}
```

---

## Scenarios

Scenarios are stored in PostgreSQL (`scenarios` table). The table and its `updated_at DESC` index are created automatically on first request via `ensureSchema()`.

### `GET /api/scenarios`
Lists the 100 most recently updated scenarios.

**Response (`200 OK`)**
```json
{
  "items": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Startup MVP",
      "updated_at": "2026-12-24T00:00:00.000Z"
    }
  ]
}
```

### `POST /api/scenarios`
Creates a new scenario after validating `name` and `data` with `validateScenario()`.

**Request body**
```json
{
  "name": "My Workload",
  "data": {
    "commitment": "ondemand",
    "workload": { "type": "web", "cpu": 2, "ram": 4, "instances": 3, "storage": 200, "bandwidth": 800, "hoursPerMonth": 730 },
    "scaling": { "pattern": "daily", "baseTraffic": 40, "peakTraffic": 400, "requestsPerInstance": 100, "targetUtilization": 70, "minInstances": 2, "maxInstances": 10, "slaTarget": 99 },
    "service": { "control": 3, "ops": 3, "scalability": 4, "budget": 3, "speed": 4 },
    "deploy": { "privacy": 3, "compliance": 2, "costSensitivity": 4, "scalability": 4, "community": 1 }
  }
}
```

**Responses**
- `201 Created`: `{ id, name, updated_at }`
- `422 Unprocessable Entity`: `{ error: "Invalid scenario", details: [...] }`
- `500 Internal Server Error`: database unavailable or `DATABASE_URL` missing

### `GET /api/scenarios/:id`
Fetches a single scenario including its full `data` JSON payload.

**Responses**
- `200 OK`: `{ id, name, data, updated_at }`
- `400 Bad Request`: invalid UUID format
- `404 Not Found`: scenario does not exist
- `500 Internal Server Error`: database error

### `PUT /api/scenarios/:id`
Replaces a scenario's `name` and `data` after full validation.

**Responses**
- `200 OK`: `{ id, name, updated_at }`
- `400 Bad Request`: invalid UUID format
- `404 Not Found`: scenario does not exist
- `422 Unprocessable Entity`: validation errors array in `details`
- `500 Internal Server Error`: database error

### `DELETE /api/scenarios/:id`
Deletes a scenario by UUID.

**Responses**
- `200 OK`: `{ ok: true }`
- `400 Bad Request`: invalid UUID format
- `404 Not Found`: scenario does not exist
- `500 Internal Server Error`: database error
