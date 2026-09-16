# Sports Locations MVP

## Overview

This MVP aims to create a proprietary geospatial database of sports locations for the following cities in Espírito Santo, Brazil:

- Vitória
- Vila Velha
- Cariacica
- Serra

The platform will support approximately 19–20 sports categories using:

- OpenStreetMap (OSM) / Overpass API
- Manual curation
- Moderated crowdsourcing

The goal is to build a lightweight, scalable, and low-cost foundation without overengineering.

---

---

# MVP Architecture

```
Overpass / OSM
       ↓
Simple import script
       ↓
Supabase (Postgres + PostGIS)
       ↓
Internal API
       ↓
Frontend / App
       ↓
User submissions
```

---

# Tech Stack

## Database

- PostgreSQL
- PostGIS
- Supabase

## Data Source

- OpenStreetMap (OSM)
- Overpass API

## Import Scripts

- Node.js scripts
or
- Python scripts

## New Tables

- cities
- addresses
- sports_taxonomy
- sports_locations
- sports_location_submissions
- sports_city_coverage

---

# Database Structure

Stores supported cities.

| Field | Type |
|---|---|
| id | uuid |
| name | text |
| state | text |
| country | text |
| latitude | numeric |
| longitude | numeric |

---

## addresses

Stores reusable address records.

| Field | Type |
|---|---|
| id | uuid |
| city_id | uuid |
| zipcode | text |
| street | text |
| number | text |
| neighborhood | text |
| complement | text |
| latitude | numeric |
| longitude | numeric |
| created_at | timestamp |
| updated_at | timestamp |

---

## sports_taxonomy

Stores the standardized sports taxonomy used by the app.

| Field | Type |
|---|---|
| id | uuid |
| name | text |
| category | text |
| aliases | text[] |

### Example

```text
futebol
basquete
tenis
corrida
natacao
musculacao
jiu_jitsu
yoga
crossfit
ciclismo
surf
volei
escalada
danca
judo
beach_tennis
skimboard
stand_up_paddle
skate
kitesurf
```

---

## sports_locations

Stores imported and approved sports locations.

| Field | Type |
|---|---|
| id | uuid |
| name | text |
| sport_id | uuid |
| city_id | uuid |
| latitude | numeric |
| longitude | numeric |
| location | geography(Point, 4326) |
| address | text |
| source | text |
| source_external_id | text |
| created_at | timestamp |
| updated_at | timestamp |

### Required Fields

```text
name
sport_id
city_id
latitude
longitude
location
source
```

### Optional Fields

```text
address
phone
website
opening_hours
source_external_id
```

---

## sports_location_submissions

Stores user-submitted sports locations.

| Field | Type |
|---|---|
| id | uuid |
| name | text |
| sport_id | uuid |
| city_id | uuid |
| latitude | numeric |
| longitude | numeric |
| submitted_by | uuid |
| status | text |
| created_at | timestamp |

### Status Values

```text
pending
approved
rejected
```

---

## sports_city_coverage

Tracks sports import and review coverage per city.

| Field | Type |
|---|---|
| id | uuid |
| city_id | uuid |
| sport_id | uuid |
| status | text |
| last_imported_at | timestamp |
| last_reviewed_at | timestamp |

### Status Values

```text
not_started
imported
reviewed
low_coverage
```

---

# Existing Table Updates

## profiles

Add:

```text
address_id
```

`profiles.address_id` references `addresses.id`.

The user address should not be stored directly inside profiles.

---

## groups

Add:

```text
city_id
```

`groups.city_id` references `cities.id`.

This allows communities/groups to be organized and filtered by city.

For MVP, groups do not need a physical address.

---

# User Registration Address Flow

During registration or profile completion:

```text
User enters zipcode
→ Frontend calls zipcode API
→ Address fields are auto-filled
→ User completes number and complement
→ Address is saved in addresses
→ Profile is linked through address_id
```

Supported locations are restricted to:

- Espírito Santo
- Vitória
- Vila Velha
- Cariacica
- Serra

---

# Initial API Endpoints

## Cities

```http
GET /cities
```

## Sports

```http
GET /sports
```

## Locations

```http
GET /locations?city=&sport=
```

```http
GET /locations/nearby?lat=&lng=&radius=&sport=
```

### Radius Defaults

```text
Default radius: 5000 meters
Maximum radius: 20000 meters
```

## Crowdsourcing

```http
POST /location-submissions
```

```http
PATCH /location-submissions/:id/approve
```

```http
PATCH /location-submissions/:id/reject
```

---

# Import Flow

## Steps

1. Select city
2. Select sport
3. Query Overpass API
4. Normalize sport names
5. Save into `sports_locations`
6. Update `sports_city_coverage`
7. Manually review if necessary

---

# OSM → Internal Sports Mapping

Example normalization mapping:

```text
OSM football      → football_soccer
OSM soccer        → football_soccer
OSM tennis        → tennis
OSM basketball    → basketball
OSM volleyball    → volleyball
OSM swimming      → swimming
OSM athletics     → running
OSM fitness       → fitness
OSM martial_arts  → martial_arts
```

---

# Crowdsourcing Strategy

The MVP supports moderated crowdsourcing only.

## Flow

```text
User submits location
→ Saved as pending
→ Admin reviews
→ Approved or rejected
→ If approved, inserted into sports_locations
```

No public editing is allowed during the MVP phase.

---

# What Is NOT Included In The MVP

The following items are intentionally excluded to keep the MVP simple and maintainable:

```text
Google Places integration
OpenSearch / Elasticsearch
Kafka
Microservices
Complex ETL pipelines
Advanced scoring systems
Automatic moderation
Gamification
Paid public API
Machine learning / AI
Advanced geocoding
Multiple addresses per user
Full address integration for events
Full address integration for groups
```

---

# MVP Acceptance Criteria

The MVP is considered complete when:

- All 4 cities are registered
- 19–20 sports are registered
- Sports locations are imported from OSM
- Search by city works
- Search by sport works
- Nearby geospatial search works
- Users can submit new locations
- Admins can approve/reject submissions
- Users can register or update their address using zipcode-based auto-fill
- User profiles are linked to addresses through `profiles.address_id`
- Groups can be filtered by city through `groups.city_id`

---

# Expected MVP Outcome

The platform will provide:

- A proprietary sports geospatial database
- A reusable internal API
- Sports search by city
- Sports search by category
- Nearby geospatial search
- Controlled crowdsourcing
- A scalable foundation for future growth

---

# Future Possibilities (Post-MVP)

Potential future evolutions include:

- Google Places integration
- Public API
- Analytics dashboards
- Marketplace features
- Sports intelligence platform
- Reputation system
- Community moderation
- Search engine integration
- Advanced geospatial intelligence

These items are intentionally postponed until product validation.