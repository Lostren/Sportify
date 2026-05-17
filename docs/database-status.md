## Table `addresses`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `city_id` | `uuid` |  |
| `zipcode` | `text` |  Nullable |
| `street` | `text` |  Nullable |
| `number` | `text` |  Nullable |
| `neighborhood` | `text` |  Nullable |
| `complement` | `text` |  Nullable |
| `latitude` | `numeric` |  Nullable |
| `longitude` | `numeric` |  Nullable |
| `geom` | `geography` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |
| `user_id` | `uuid` |  Nullable |

## Table `chat_messages`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `chat_id` | `uuid` |  Nullable |
| `user_id` | `uuid` |  |
| `user_name` | `text` |  |
| `user_avatar` | `text` |  Nullable |
| `content` | `text` |  Nullable |
| `message_type` | `text` |  Nullable |
| `file_url` | `text` |  Nullable |
| `pinned` | `bool` |  Nullable |
| `pinned_at` | `timestamptz` |  Nullable |
| `mentions` | `_text` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |

## Table `cities`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `text` |  |
| `state` | `text` |  |
| `country` | `text` |  |
| `latitude` | `numeric` |  Nullable |
| `longitude` | `numeric` |  Nullable |
| `geom` | `geography` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `event_participants`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `event_id` | `uuid` |  Nullable |
| `user_id` | `uuid` |  |
| `user_name` | `text` |  |
| `status` | `text` |  |
| `created_at` | `timestamptz` |  Nullable |

## Table `events`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `group_name` | `text` |  |
| `title` | `text` |  |
| `description` | `text` |  Nullable |
| `location` | `text` |  Nullable |
| `event_time` | `timestamptz` |  |
| `created_by` | `uuid` |  |
| `created_by_name` | `text` |  |
| `message_id` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |

## Table `group_chats`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `group_name` | `text` |  Unique |
| `emoji` | `text` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |

## Table `group_members`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `group_id` | `uuid` |  Nullable |
| `group_name` | `text` |  Nullable |
| `user_id` | `uuid` |  Nullable |
| `joined_at` | `timestamp` |  Nullable |

## Table `group_mutes`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `group_name` | `text` |  |
| `muted_at` | `timestamptz` |  Nullable |

## Table `groups`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `text` |  |
| `sport` | `text` |  Nullable |
| `level` | `text` |  Nullable |
| `activity` | `text` |  Nullable |
| `emoji` | `text` |  Nullable |
| `creator_id` | `uuid` |  Nullable |
| `created_at` | `timestamp` |  Nullable |
| `city_id` | `uuid` |  Nullable |

## Table `notification_reads`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `group_name` | `text` |  |
| `last_read_at` | `timestamptz` |  Nullable |

## Table `profiles`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `text` |  Nullable |
| `age` | `int4` |  Nullable |
| `matched_sports` | `jsonb` |  Nullable |
| `quiz_done` | `bool` |  Nullable |
| `avatar_url` | `text` |  Nullable |
| `address_id` | `uuid` |  Nullable |

## Table `sports_city_coverage`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `city_id` | `uuid` |  |
| `sport_id` | `uuid` |  |
| `status` | `text` |  |
| `last_imported_at` | `timestamptz` |  Nullable |
| `last_reviewed_at` | `timestamptz` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `sports_location_submissions`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `text` |  |
| `sport_id` | `uuid` |  |
| `city_id` | `uuid` |  |
| `latitude` | `numeric` |  Nullable |
| `longitude` | `numeric` |  Nullable |
| `submitted_by` | `uuid` |  Nullable |
| `status` | `text` |  |
| `created_at` | `timestamptz` |  |

## Table `sports_locations`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `text` |  |
| `sport_id` | `uuid` |  |
| `city_id` | `uuid` |  |
| `latitude` | `numeric` |  |
| `longitude` | `numeric` |  |
| `location` | `geography` |  |
| `address` | `text` |  Nullable |
| `phone` | `text` |  Nullable |
| `website` | `text` |  Nullable |
| `opening_hours` | `text` |  Nullable |
| `source` | `text` |  |
| `source_external_id` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `sports_taxonomy`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `text` |  Unique |
| `category` | `text` |  |
| `aliases` | `_text` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

