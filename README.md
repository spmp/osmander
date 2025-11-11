# OsmAnder API

HTTP API for converting calendar locations (free text or coordinates) into clickable OsmAnd or Google Maps links.

## Features

- 🗺️ Convert free-form addresses to map links
- 🎯 Support for both OsmAnd and Google Maps
- 🚀 Fast geocoding with LRU caching
- 📱 iOS Shortcuts integration
- 🐳 Docker deployment ready
- 🔒 Respects Nominatim usage policies

## Quick Start

### Prerequisites

- Node.js 20+
- Docker (optional)

### Development
```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your configuration
# At minimum, set UA to your contact info

# Run in development mode
npm run dev

# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

### Docker Deployment
```bash
# Copy environment template
cp .env.example .env

# Edit .env with your configuration

# Build and run
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

## API Endpoints

### GET /health

Health check endpoint.

**Response:** `200 OK`
```json
{"ok": true}
```

### GET /search

Geocode a query and return candidate results.

**Query Parameters:**
- `q` (required): Address or "lat,lon" coordinates

**Response:** `200 OK`
```json
[
  {
    "lat": "39.7392",
    "lon": "-104.9903",
    "display_name": "Denver, Colorado, United States",
    "importance": 0.82,
    "osm_id": "123456",
    "osm_type": "node"
  }
]
```

### GET /link

Generate a map link from a query.

**Query Parameters:**
- `q` (required): Address or coordinates
- `provider` (optional): `osmand` or `google` (default: `osmand`)
- `mode` (optional): `auto`, `list`, or `html` (default: `auto`)
- `zoom` (optional): Zoom level (default: `17`)
- `decimals` (optional): Coordinate precision (default: `6`)

**Modes:**
- `auto`: Returns link directly if unambiguous, 409 with list if ambiguous
- `list`: Always returns JSON list of candidates
- `html`: Returns HTML picker page

**Response (auto, unambiguous):** `200 OK` `text/plain`
```
https://osmand.net/map?pin=39.739236,-104.990251#17/39.739236/-104.990251
```

**Response (auto, ambiguous):** `409 Conflict` `application/json`
```json
{
  "reason": "ambiguous",
  "results": [
    {
      "lat": "39.7392",
      "lon": "-104.9903",
      "display_name": "Denver, Colorado, United States",
      "link": "https://osmand.net/map?pin=39.7392,-104.9903#17/39.7392/-104.9903"
    }
  ]
}
```

### GET /link/short

iOS Shortcuts-friendly endpoint. Same as `/link?mode=list` but always returns JSON.

## Configuration

All configuration via environment variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `HOST` | Bind address | `0.0.0.0` |
| `PORT` | Port number | `8000` |
| `UA` | User-Agent for Nominatim (required) | `osmander/1.0 (...)` |
| `COUNTRYCODES` | ISO2 country codes (comma-separated) | `` |
| `RATE_LIMIT_PER_SECOND` | Max requests/sec to geocoder | `10` |
| `CACHE_MAX_SIZE` | Max cached results | `1000` |
| `TRAEFIK_HOST` | Hostname for Traefik labels | `osmander.example.com` |

## Documentation

- [API Reference](docs/API.md) - Complete endpoint documentation
- [Deployment Guide](docs/DEPLOYMENT.md) - Docker and Traefik setup
- [iOS Shortcuts](docs/iOS-SHORTCUTS.md) - Integration with iOS

## Testing
```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# With UI
npm run test:ui

# Coverage report
npm run test:coverage
```

## License

GPL-3.0-or-later

## Privacy

This API is stateless and stores no user data. Geocoding requests are forwarded to Nominatim (OpenStreetMap) and cached temporarily in memory.