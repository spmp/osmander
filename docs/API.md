# API Reference

Complete reference for the OsmAnder API endpoints.

## Base URL

All endpoints are relative to your deployed instance, e.g., `https://osmander.example.com`

## Common Headers

### Request Headers

- `Accept-Language`: Optional. Forwarded to geocoder to influence result language/region.

### Response Headers

All responses include:
- `Content-Type`: Varies by endpoint
- `Access-Control-Allow-Origin`: `*` (CORS enabled)

## Error Responses

All errors return JSON:
```json
{
  "error": "error_code",
  "message": "Human-readable description"
}
```

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `missing_q` | 400 | Query parameter `q` is required |
| `invalid_provider` | 400 | Provider must be `osmand` or `google` |
| `invalid_mode` | 400 | Mode must be `auto`, `list`, or `html` |
| `invalid_zoom` | 400 | Zoom must be integer 1-20 |
| `invalid_decimals` | 400 | Decimals must be integer 1-10 |
| `query_too_long` | 400 | Query exceeds 400 characters |
| `upstream` | 502 | Geocoding service unavailable or timeout |
| `rate_limit` | 429 | Rate limit exceeded |

---

## Endpoints

### GET /health

Health check endpoint. Returns immediately without external dependencies.

**Response:** `200 OK`
```json
{
  "ok": true
}
```

**Example:**
```bash
curl https://osmander.example.com/health
```

---

### GET /search

Geocode a query and return all candidate locations.

#### Query Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `q` | string | Yes | - | Free-form address or `"lat,lon"` |

#### Behavior

1. **Coordinate Detection**: If `q` matches pattern `(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)`, returns a single synthetic result with those coordinates.

2. **Text Geocoding**: Otherwise, queries Nominatim with:
   - `limit=5` (max 5 results)
   - `countrycodes` from `COUNTRYCODES` env var (if set)
   - `Accept-Language` header forwarded from request

#### Response

**Success:** `200 OK` `application/json`
```json
[
  {
    "lat": "39.861656",
    "lon": "-104.673178",
    "display_name": "Denver International Airport, Peña Boulevard, Denver, Colorado, 80249, United States",
    "importance": 0.7842,
    "osm_id": "285543000",
    "osm_type": "way"
  },
  {
    "lat": "39.758151",
    "lon": "-104.991531",
    "display_name": "Denver, Denver County, Colorado, United States",
    "importance": 0.8932,
    "osm_id": "253750",
    "osm_type": "relation"
  }
]
```

**Error:** `400 Bad Request` - Missing or invalid `q`

**Error:** `502 Bad Gateway` - Geocoding service unavailable

#### Examples
```bash
# Geocode text
curl "https://osmander.example.com/search?q=Denver%20Airport"

# Use coordinates directly
curl "https://osmander.example.com/search?q=39.7392,-104.9903"
```

---

### GET /link

Generate a map link from a query. Supports multiple output modes.

#### Query Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `q` | string | Yes | - | Address or coordinates |
| `provider` | enum | No | `osmand` | `osmand` or `google` |
| `mode` | enum | No | `auto` | `auto`, `list`, or `html` |
| `zoom` | integer | No | `17` | Zoom level (1-20) |
| `decimals` | integer | No | `6` | Coordinate precision (1-10) |

#### Modes

##### `auto` - Smart Single Link

Returns a link directly if the query is unambiguous, otherwise returns JSON list.

**Unambiguous Criteria:**
- Query is coordinates, OR
- Exactly 1 geocoding result, OR
- Top result has `importance >= 0.95`

**Response (unambiguous):** `200 OK` `text/plain`
```
https://osmand.net/map?pin=39.861656,-104.673178#17/39.861656/-104.673178
```

**Response (ambiguous):** `409 Conflict` `application/json`
```json
{
  "reason": "ambiguous",
  "results": [
    {
      "lat": "39.861656",
      "lon": "-104.673178",
      "display_name": "Denver International Airport, Peña Boulevard, Denver, Colorado, 80249, United States",
      "link": "https://osmand.net/map?pin=39.861656,-104.673178#17/39.861656/-104.673178"
    },
    {
      "lat": "39.758151",
      "lon": "-104.991531",
      "display_name": "Denver, Denver County, Colorado, United States",
      "link": "https://osmand.net/map?pin=39.758151,-104.991531#17/39.758151/-104.991531"
    }
  ]
}
```

##### `list` - Always Return JSON

Always returns JSON array of all candidates with links.

**Response:** `200 OK` `application/json`
```json
{
  "results": [
    {
      "lat": "39.861656",
      "lon": "-104.673178",
      "display_name": "Denver International Airport, Peña Boulevard, Denver, Colorado, 80249, United States",
      "link": "https://osmand.net/map?pin=39.861656,-104.673178#17/39.861656/-104.673178"
    }
  ]
}
```

##### `html` - Interactive Picker

Returns an HTML page with clickable links for each candidate.

**Response:** `200 OK` `text/html; charset=utf-8`
```html
<!DOCTYPE html>
<html>
<head>
  <title>Choose Location</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>/* ... */</style>
</head>
<body>
  <h1>Choose Location</h1>
  <ul>
    <li>
      <a href="https://osmand.net/map?pin=39.861656,-104.673178#17/39.861656/-104.673178">
        Denver International Airport, Peña Boulevard, Denver, Colorado, 80249, United States
      </a>
    </li>
  </ul>
</body>
</html>
```

#### Link Formats

**OsmAnd:**
```
https://osmand.net/map?pin=<LAT>,<LON>#<ZOOM>/<LAT>/<LON>
```

**Google Maps:**
```
https://www.google.com/maps/search/?api=1&query=<LAT>,<LON>
```

Coordinates are rounded to `decimals` decimal places.

#### Examples
```bash
# Auto mode (default)
curl "https://osmander.example.com/link?q=Denver%20Airport"

# Google Maps link
curl "https://osmander.example.com/link?q=Denver&provider=google"

# Always get list
curl "https://osmander.example.com/link?q=Denver&mode=list"

# HTML picker
curl "https://osmander.example.com/link?q=Denver&mode=html"

# Custom zoom and precision
curl "https://osmander.example.com/link?q=39.7392,-104.9903&zoom=15&decimals=4"
```

---

### GET /link/short

iOS Shortcuts-optimized endpoint. Always returns JSON (never plain text).

#### Query Parameters

Same as `/link`, but `mode` parameter is ignored (always behaves like `mode=list`).

#### Behavior

- **Single result or unambiguous**: Returns `200 OK` with `results` array containing one item
- **Multiple results**: Returns `200 OK` with `results` array containing all candidates

**Note:** Unlike `/link?mode=auto`, this endpoint never returns `409`. It always returns `200` with a list, making it easier to parse in iOS Shortcuts.

#### Response

**Always:** `200 OK` `application/json`
```json
{
  "results": [
    {
      "lat": "39.861656",
      "lon": "-104.673178",
      "display_name": "Denver International Airport, Peña Boulevard, Denver, Colorado, 80249, United States",
      "link": "https://osmand.net/map?pin=39.861656,-104.673178#17/39.861656/-104.673178"
    }
  ]
}
```

#### iOS Shortcuts Usage

1. **Get Dictionary Value** from `results`
2. If count = 1: Extract `link` from first item
3. If count > 1: **Choose from List** using `display_name`, then extract `link`

#### Examples
```bash
# Single unambiguous result
curl "https://osmander.example.com/link/short?q=39.7392,-104.9903"

# Multiple results (still 200, not 409)
curl "https://osmander.example.com/link/short?q=Denver"
```

---

## Rate Limiting

The API implements rate limiting to respect Nominatim's usage policy:

- Configurable via `RATE_LIMIT_PER_SECOND` (default: 10 req/s)
- Applies only to non-cached geocoding requests
- Cached results return immediately
- If rate limit exceeded: `429 Too Many Requests`

## Caching

- LRU cache with configurable size (`CACHE_MAX_SIZE`, default: 1000 entries)
- Cache key includes: query text, country codes
- Cache is in-memory only (resets on restart)
- No TTL - entries evicted by LRU policy only

## Nominatim Usage Policy

This API complies with [Nominatim's usage policy](https://operations.osmfoundation.org/policies/nominatim/):

- Sends descriptive User-Agent (configured via `UA` env var)
- Implements rate limiting
- Caches results to minimize repeat queries
- Does not use Nominatim as a batch geocoding service

**You must configure a valid `UA` with your contact information.**