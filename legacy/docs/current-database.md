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
| `address_id` | `uuid` | Nullable, references `addresses.id` |

## Planned Database Changes — Sports Locations MVP

### New Tables To Be Added

- cities
- addresses
- sports_taxonomy
- sports_locations
- sports_location_submissions
- sports_city_coverage

### Existing Tables To Be Updated

#### profiles

Add nullable column:

| Name | Type | Constraints |
|---|---|---|
| `address_id` | `uuid` | Nullable, references `addresses.id` |

#### groups

Add nullable column:

| Name | Type | Constraints |
|---|---|---|
| `city_id` | `uuid` | Nullable, references `cities.id` |

### Tables Not Changed For MVP

The following fields should remain unchanged for now:

- `groups.sport`
- `events.location`
- `profiles.matched_sports`

These may be normalized in a future phase.

