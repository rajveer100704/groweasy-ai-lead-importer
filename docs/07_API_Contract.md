# API Contract

## GrowEasy AI Lead Importer

---

## Base URL

| Environment | URL |
|---|---|
| Development | `http://localhost:3001` |
| Production | `https://groweasy-ai-lead-importer.onrender.com` |

---

## Authentication

**None.** The API is public for this assignment. All endpoints are open.

---

## Common Headers

### Request Headers

```
Content-Type: multipart/form-data    (for /api/import)
```

### Response Headers

```
Content-Type: application/json
X-Request-Id: <uuid>                 (optional, for tracing)
```

---

## Endpoints

---

### 1. `POST /api/import`

Import a CSV file and extract CRM records using AI.

#### Request

```
POST /api/import
Content-Type: multipart/form-data
```

| Field | Type | Required | Description |
|---|---|---|---|
| `file` | File (CSV) | ✅ | CSV file to import |

#### Constraints

| Constraint | Value |
|---|---|
| File type | `text/csv` or `.csv` extension |
| File size | Max 10 MB |
| Row limit | Max 1,000 rows |

#### Success Response `200 OK`

```json
{
  "success": true,
  "summary": {
    "total": 127,
    "imported": 121,
    "skipped": 6
  },
  "records": [
    {
      "created_at": "2026-05-13T14:20:48.000Z",
      "name": "John Doe",
      "email": "john.doe@example.com",
      "country_code": "+91",
      "mobile_without_country_code": "9876543210",
      "company": "GrowEasy",
      "city": "Mumbai",
      "state": "Maharashtra",
      "country": "India",
      "lead_owner": "test@gmail.com",
      "crm_status": "GOOD_LEAD_FOLLOW_UP",
      "crm_note": "Client is asking to reschedule demo",
      "data_source": "",
      "possession_time": "",
      "description": ""
    },
    {
      "created_at": "2026-05-13T14:25:30.000Z",
      "name": "Sarah Johnson",
      "email": "sarah.johnson@example.com",
      "country_code": "+91",
      "mobile_without_country_code": "9876543211",
      "company": "Tech Solutions",
      "city": "Bangalore",
      "state": "Karnataka",
      "country": "India",
      "lead_owner": "test@gmail.com",
      "crm_status": "DID_NOT_CONNECT",
      "crm_note": "Person was busy, will try again next week",
      "data_source": "",
      "possession_time": "",
      "description": ""
    }
  ],
  "skipped": [
    {
      "reason": "No email or mobile number found",
      "raw": {
        "full_name": "Unknown Person",
        "source": "Manual Entry",
        "notes": "Walk-in visitor"
      }
    }
  ]
}
```

#### Error Responses

##### `400 Bad Request` — No File

```json
{
  "success": false,
  "error": {
    "code": "NO_FILE",
    "message": "No file uploaded. Please include a CSV file in the request."
  }
}
```

##### `400 Bad Request` — Invalid File Type

```json
{
  "success": false,
  "error": {
    "code": "INVALID_FILE_TYPE",
    "message": "Only CSV files are supported. Please upload a .csv file."
  }
}
```

##### `400 Bad Request` — Empty CSV

```json
{
  "success": false,
  "error": {
    "code": "EMPTY_CSV",
    "message": "The uploaded CSV file contains no records."
  }
}
```

##### `413 Payload Too Large` — File Too Large

```json
{
  "success": false,
  "error": {
    "code": "FILE_TOO_LARGE",
    "message": "File size exceeds the 10MB limit."
  }
}
```

##### `429 Too Many Requests` — Rate Limited

```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Please wait before trying again."
  }
}
```

##### `500 Internal Server Error` — AI Failure

```json
{
  "success": false,
  "error": {
    "code": "AI_EXTRACTION_FAILED",
    "message": "AI processing failed. Please try again."
  }
}
```

##### `500 Internal Server Error` — Unexpected Error

```json
{
  "success": false,
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred. Please try again."
  }
}
```

---

### 2. `GET /health`

Health check endpoint for deployment platform monitoring.

#### Request

```
GET /health
```

#### Response `200 OK`

```json
{
  "status": "ok",
  "timestamp": "2026-07-08T11:00:00.000Z"
}
```

---

## CRM Record Schema

All fields are strings. Empty string `""` means the AI could not extract that field.

| Field | Type | Allowed Values | Description |
|---|---|---|---|
| `created_at` | string | ISO 8601 datetime | Lead creation date |
| `name` | string | Any | Full name |
| `email` | string | Valid email or `""` | Primary email |
| `country_code` | string | e.g. `"+91"` or `""` | Country dialing code |
| `mobile_without_country_code` | string | Digits or `""` | Mobile number |
| `company` | string | Any or `""` | Company name |
| `city` | string | Any or `""` | City |
| `state` | string | Any or `""` | State/province |
| `country` | string | Any or `""` | Country |
| `lead_owner` | string | Email or `""` | Assigned rep |
| `crm_status` | string (enum) | See below or `""` | Lead status |
| `crm_note` | string | Any or `""` | Notes, extras |
| `data_source` | string (enum) | See below or `""` | Lead source |
| `possession_time` | string | Any or `""` | Property possession |
| `description` | string | Any or `""` | Additional info |

### Allowed `crm_status` Values

- `GOOD_LEAD_FOLLOW_UP`
- `DID_NOT_CONNECT`
- `BAD_LEAD`
- `SALE_DONE`
- `""` (empty string if unknown)

### Allowed `data_source` Values

- `leads_on_demand`
- `meridian_tower`
- `eden_park`
- `varah_swamy`
- `sarjapur_plots`
- `""` (empty string if no confident match)

---

## Skipped Record Schema

```json
{
  "reason": "string",
  "raw": {
    "any_column": "value from original CSV row"
  }
}
```

`raw` contains the original (normalized) CSV row for debugging.

---

## Rate Limiting

| Rule | Value |
|---|---|
| Window | 15 minutes |
| Max requests | 10 per IP per window |
| Header on limit | `Retry-After: <seconds>` |

---

## CORS

```
Access-Control-Allow-Origin: https://groweasy-importer.vercel.app
```

In development: `http://localhost:3000`
