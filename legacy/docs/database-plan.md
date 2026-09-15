# Database Model — Sports Locations MVP

## Overview

This document describes only the database-related structure and relationships for the Sports Locations MVP.

Target cities:

- Vitória
- Vila Velha
- Cariacica
- Serra

Supported categories:

- Approximately 19–20 sports

---

# Database Stack

## Database

- PostgreSQL
- PostGIS
- Supabase

---

# New Tables

```text
cities
addresses
sports_taxonomy
sports_locations
sports_location_submissions
sports_city_coverage
```

---

# Table Definitions

## cities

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

### Notes

- `city_id` references `cities.id`.
- `number` should be `text`, not integer.
- `latitude` and `longitude` can be nullable during MVP.
- Initially used by `profiles.address_id`.

---

## sports_taxonomy

Stores the standardized sports taxonomy used by the platform.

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

### Notes

- `name` uses Brazilian Portuguese + snake_case (e.g., `jiu_jitsu`, `beach_tennis`).
- `aliases` should include the frontend keys from `sports-data.js` (e.g., `corrida`, `jiujitsu`, `beachTennis`) to allow matching between the old quiz system and the new taxonomy.
- `category` groups sports into broader types (e.g., `aquatico`, `combate`, `equipe`, `individual`).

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

Stores crowdsourced user submissions.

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

Tracks import and review coverage per city and sport.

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

### Estimated Initial Records

```text
4 cities × 20 sports ≈ 80 records
```

---

# Relationship Model

## Relationship Overview

```text
cities
  ├── addresses
  ├── sports_locations
  ├── sports_location_submissions
  └── sports_city_coverage

addresses
  └── profiles

sports_taxonomy
  ├── sports_locations
  ├── sports_location_submissions
  └── sports_city_coverage
```

---

# Entity Relationships

## cities → sports_locations

```text
1:N
```

One city can contain many sports locations.

---

## sports_taxonomy → sports_locations

```text
1:N
```

One sport category can contain many sports locations.

---

## cities → sports_location_submissions

```text
1:N
```

One city can contain many user submissions.

---

## sports_taxonomy → sports_location_submissions

```text
1:N
```

One sport category can contain many user submissions.

---

## cities → sports_city_coverage

```text
1:N
```

One city can contain multiple coverage records.

---

## sports_taxonomy → sports_city_coverage

```text
1:N
```

One sport category can contain multiple coverage records.

---

## cities → addresses

```text
1:N
```

One city can contain many addresses.

---

## addresses → profiles

```text
1:N
```

One address can be associated with profiles. For the MVP, each profile references one main address through profiles.address_id.

---

# Zipcode API Strategy

During user registration/profile update:

```text
User enters zipcode
→ Frontend calls zipcode API
→ API returns street, neighborhood, city, state, latitude, longitude
→ User completes number and complement
→ Address is saved in addresses
→ profiles.address_id is updated
```

Only Espírito Santo and the supported cities should be accepted:

- Vitória
- Vila Velha
- Cariacica
- Serra

---

# Geospatial Strategy

The MVP uses:

```text
PostgreSQL + PostGIS
```

Geospatial field:

```sql
location geography(Point, 4326)
```

This enables:

- Nearby search
- Radius filtering
- Geospatial indexing
- Efficient distance calculations

---

# Radius Defaults

## Default Radius

```text
5000 meters
```

## Maximum Radius

```text
20000 meters
```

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

# Crowdsourcing Database Flow

```text
User submits location
→ Saved into sports_location_submissions
→ Status = pending
→ Admin reviews
→ If approved:
      insert into sports_locations
→ If rejected:
      keep submission history
```

---

# Database Validation Questions

Before implementation, validate:

## Existing City Structure

- Does the platform already contain a cities table?
- Is city currently stored as plain text?

---

## Existing Sports Structure

- Does the platform already contain sports categories?
- Is there an existing sports taxonomy?

---

## Existing User Structure

- Does the platform already contain users?
- Can `submitted_by` reference existing users?

---

## Existing Geospatial Structure

- Is PostGIS already enabled?
- Are geospatial indexes already used?

---

# Architectural Principles

The database structure intentionally prioritizes:

```text
simplicity
low cost
maintainability
controlled scalability
minimal operational complexity
```