# Deployment Guide

Guide for deploying OsmAnder API with Docker and Traefik.

## Prerequisites

- Docker 20.10+
- Docker Compose 2.0+
- (Optional) Traefik 2.0+ for reverse proxy

## Quick Deploy

### 1. Clone and Configure
```bash
git clone https://github.com/yourorg/osmander-api.git
cd osmander-api

# Copy environment template
cp .env.example .env
```

### 2. Edit Configuration

Edit `.env` with your settings:
```bash
# REQUIRED: Set your contact info per Nominatim policy
UA=osmander/1.0 (+https://yoursite.com OR your-email@example.com)

# OPTIONAL: Bias results to specific countries
COUNTRYCODES=US,CA,GB

# OPTIONAL: Adjust rate limiting (default: 10 req/s)
RATE_LIMIT_PER_SECOND=10

# OPTIONAL: Cache size (default: 1000)
CACHE_MAX_SIZE=1000

# FOR TRAEFIK: Your domain
TRAEFIK_HOST=osmander.example.com
```

### 3. Deploy
```bash
# Build and start
docker-compose up -d

# Check logs
docker-compose logs -f

# Check health
curl http://localhost:8000/health
```

### 4. Test
```bash
# Search for a location
curl "http://localhost:8000/search?q=Denver"

# Generate a link
curl "http://localhost:8000/link?q=Denver%20Airport"
```

---

## Traefik Integration

### Prerequisites

- Traefik running with Docker provider
- Traefik network named `traefik`
- Let's Encrypt configured in Traefik (for HTTPS)

### Setup

1. **Edit `docker-compose.yml`**

Uncomment the Traefik-related sections:
```yaml
services:
  osmander-api:
    # ... existing config ...
    
    # Uncomment these labels:
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.osmander.rule=Host(`${TRAEFIK_HOST:-osmander.example.com}`)"
      - "traefik.http.routers.osmander.entrypoints=websecure"
      - "traefik.http.routers.osmander.tls=true"
      - "traefik.http.routers.osmander.tls.certresolver=letsencrypt"
      - "traefik.http.services.osmander.loadbalancer.server.port=8000"
    
    # Uncomment the network:
    networks:
      - traefik

# Uncomment this section:
networks:
  traefik:
    external: true
```

2. **Set Domain in `.env`**
```bash
TRAEFIK_HOST=osmander.yourdomain.com
```

3. **Deploy**
```bash
docker-compose up -d
```

4. **Verify**
```bash
curl https://osmander.yourdomain.com/health
```

### Traefik Middleware (Optional)

Add rate limiting or IP whitelisting in Traefik:
```yaml
labels:
  # ... existing labels ...
  
  # Rate limiting (100 req/s per IP)
  - "traefik.http.middlewares.osmander-ratelimit.ratelimit.average=100"
  - "traefik.http.routers.osmander.middlewares=osmander-ratelimit"
  
  # OR IP whitelist
  - "traefik.http.middlewares.osmander-ipwhitelist.ipwhitelist.sourcerange=192.168.1.0/24,10.0.0.0/8"
  - "traefik.http.routers.osmander.middlewares=osmander-ipwhitelist"
```

---

## Production Checklist

### Security

- [ ] Set descriptive `UA` with real contact info
- [ ] Consider IP whitelisting if only used by known clients
- [ ] Review Traefik TLS settings
- [ ] Enable Docker user namespace remapping (optional)

### Monitoring

- [ ] Set up healthcheck monitoring (endpoint: `/health`)
- [ ] Configure log aggregation (`docker-compose logs -f`)
- [ ] Set up alerts for container restarts

### Performance

- [ ] Adjust `RATE_LIMIT_PER_SECOND` based on usage
- [ ] Increase `CACHE_MAX_SIZE` if serving many unique locations
- [ ] Monitor memory usage (cache + Node.js runtime)

### Backup

- [ ] No persistent data to backup (stateless API)
- [ ] Document `.env` configuration in secure location

---

## Updating
```bash
# Pull latest code
git pull

# Rebuild and restart
docker-compose down
docker-compose up -d --build

# Check logs for errors
docker-compose logs -f
```

---

## Troubleshooting

### Container won't start
```bash
# Check logs
docker-compose logs osmander-api

# Check configuration
docker-compose config
```

### Health check failing
```bash
# Test directly
docker-compose exec osmander-api wget -O- http://localhost:8000/health

# Check if port is bound
docker-compose ps
```

### Geocoding errors (502)

- **Check Nominatim connectivity:**
```bash
  docker-compose exec osmander-api wget -O- "https://nominatim.openstreetmap.org/search?q=Denver&format=json"
```

- **Verify User-Agent is set:**
```bash
  docker-compose exec osmander-api env | grep UA
```

### Rate limit errors (429)

- Increase `RATE_LIMIT_PER_SECOND` in `.env`
- Check cache is working (cached requests don't count toward rate limit)

### Traefik not routing

- Verify Traefik network exists: `docker network ls | grep traefik`
- Check Traefik dashboard for router configuration
- Verify DNS points to Traefik host
- Check Traefik logs: `docker logs traefik`

---

## Scaling

### Horizontal Scaling

The API is stateless except for the in-memory cache. To scale:

1. **Use external cache**: Replace LRU cache with Redis
2. **Load balancer**: Place multiple instances behind Traefik or HAProxy
3. **Session affinity**: Optional, improves cache hit rate per instance

### Vertical Scaling

For single instance:

- Increase `CACHE_MAX_SIZE` (more memory usage)
- Increase `RATE_LIMIT_PER_SECOND` (more CPU usage)
- Allocate more Docker memory: `mem_limit: 512m` in docker-compose

---

## Alternative Deployment

### Without Docker
```bash
# Install dependencies
npm ci --omit=dev

# Build
npm run build

# Set environment variables
export UA="osmander/1.0 (+https://example.com)"
export HOST=0.0.0.0
export PORT=8000

# Run
node dist/server.js
```

### Systemd Service

Create `/etc/systemd/system/osmander.service`:
```ini
[Unit]
Description=OsmAnder API
After=network.target

[Service]
Type=simple
User=osmander
WorkingDirectory=/opt/osmander-api
EnvironmentFile=/opt/osmander-api/.env
ExecStart=/usr/bin/node dist/server.js
Restart=on-failure

[Install]
WantedBy=multi-user.target
```
```bash
systemctl enable osmander
systemctl start osmander
systemctl status osmander
```