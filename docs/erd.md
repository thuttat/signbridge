# SignBridge database (ERD)

Generated from the SQLAlchemy models in `backend/app/models`: 36 tables, split by domain. The migrations in `backend/alembic` are the source of truth for the live schema.

In each diagram, tables from other domains appear as empty boxes.

## Accounts and sessions

```mermaid
erDiagram
    users ||--o{ auth_sessions : "user_id"
    users ||--o{ user_tokens : "user_id"
    users {
        uuid id PK
        string email UK
        string password_hash
        string display_name
        string preferred_region
        string user_mode
        string auth_provider
        string google_sub UK
        bool is_active
        string role
        timestamp email_verified_at
        timestamp last_login_at
        timestamp created_at
        timestamp updated_at
        timestamp reward_pro_until
        timestamp paid_pro_until
    }
    auth_sessions {
        uuid id PK
        uuid user_id FK
        string refresh_token_hash UK
        timestamp expires_at
        timestamp revoked_at
        string user_agent
        string ip_address
        timestamp created_at
    }
    user_tokens {
        uuid id PK
        uuid user_id FK
        string purpose
        string token_hash UK
        timestamp expires_at
        timestamp consumed_at
        timestamp created_at
    }
```

## Sign dictionary and motion

```mermaid
erDiagram
    sign_categories ||--o{ signs : "category_id"
    signs ||--o{ motion_assets : "sign_id"
    contribution_media ||--o{ motion_jobs : "source_media_id"
    contributions ||--o| motion_jobs : "contribution_id"
    motion_assets |o--o{ motion_jobs : "motion_id"
    users ||--o{ motion_jobs : "requested_by"
    users |o--o{ motion_jobs : "reviewed_by"
    sign_categories {
        uuid id PK
        string slug UK
        string name
        text description
        int sort_order
        timestamp created_at
        timestamp updated_at
    }
    signs {
        uuid id PK
        string key UK
        string word
        string gloss
        text description
        uuid category_id FK
        string region
        bool has_regional_variant
        string source
        string validation_status
        timestamp created_at
        timestamp updated_at
    }
    sign_aliases {
        uuid id PK
        string alias UK
        string sign_key
        timestamp created_at
    }
    motion_assets {
        uuid id PK
        uuid sign_id FK
        string region
        string skeleton_version
        string motion_version
        string asset_uri
        string clip_name
        int duration_ms
        int sample_rate
        string entry_pose_key
        string exit_pose_key
        bool face_track
        string validation_status
        json format_meta
        timestamp created_at
        timestamp updated_at
    }
    motion_jobs {
        uuid id PK
        uuid contribution_id FK, UK
        uuid source_media_id FK
        uuid requested_by FK
        string client_request_id
        string region
        string pipeline_version
        string status
        int attempts
        uuid lease_token
        timestamp lease_until
        string output_key
        json stats
        json warnings
        string error_code
        uuid reviewed_by FK
        timestamp reviewed_at
        uuid motion_id FK
        timestamp created_at
        timestamp started_at
        timestamp finished_at
    }
```

Composite unique constraints:

- `motion_jobs`: unique (requested_by, client_request_id)

`sign_aliases.sign_key` refers to `signs.key` by value; there is no database foreign key.

## Contributions, review and rewards

```mermaid
erDiagram
    signs ||--o{ contributions : "sign_id"
    users ||--o{ contributions : "user_id"
    contribution_media |o--o{ contribution_media : "source_media_id"
    contributions ||--o{ contribution_media : "contribution_id"
    preprocessing_versions |o--o{ contribution_media : "preprocessing_version_id"
    contributions ||--o{ consent_records : "contribution_id"
    users ||--o{ consent_records : "user_id"
    contributions ||--o{ contribution_reviews : "contribution_id"
    users ||--o{ contribution_reviews : "reviewer_id"
    contributions |o--o{ point_ledger : "contribution_id"
    users ||--o{ point_ledger : "user_id"
    point_ledger ||--o| reward_redemptions : "ledger_id"
    users ||--o{ reward_redemptions : "user_id"
    contributions {
        uuid id PK
        uuid user_id FK
        uuid sign_id FK
        string client_request_id
        string status
        timestamp submitted_at
        timestamp reviewed_at
        timestamp created_at
        timestamp updated_at
        string region
    }
    contribution_media {
        uuid id PK
        uuid contribution_id FK
        string kind
        string bucket
        string object_key UK
        string content_type
        bigint size_bytes
        string etag
        string sha256
        timestamp upload_completed_at
        uuid source_media_id FK
        uuid preprocessing_version_id FK
        timestamp created_at
    }
    consent_records {
        uuid id PK
        uuid user_id FK
        uuid contribution_id FK
        string purpose
        bool granted
        string policy_version
        int version
        timestamp decided_at
    }
    contribution_reviews {
        uuid id PK
        uuid contribution_id FK
        uuid reviewer_id FK
        string kind
        string decision
        text reason
        json evidence
        timestamp created_at
    }
    point_ledger {
        uuid id PK
        uuid user_id FK
        uuid contribution_id FK
        int delta
        string reason
        timestamp created_at
    }
    reward_redemptions {
        string client_request_id
        int balance_after
        uuid id PK
        uuid user_id FK
        uuid ledger_id FK, UK
        int points_spent
        int grant_days
        timestamp starts_at
        timestamp ends_at
        timestamp created_at
    }
```

Composite unique constraints:

- `consent_records`: unique (contribution_id, purpose, version)
- `contribution_reviews`: unique (contribution_id, reviewer_id, kind)
- `contributions`: unique (user_id, client_request_id)
- `point_ledger`: unique (contribution_id, reason)
- `reward_redemptions`: unique (user_id, client_request_id)

## Datasets and models

```mermaid
erDiagram
    contribution_media ||--o{ dataset_items : "contribution_media_id"
    dataset_versions ||--o{ dataset_items : "dataset_version_id"
    preprocessing_versions |o--o{ dataset_items : "preprocessing_version_id"
    dataset_versions |o--o{ model_versions : "dataset_version_id"
    preprocessing_versions |o--o{ model_versions : "preprocessing_version_id"
    preprocessing_versions {
        uuid id PK
        string version UK
        text description
        timestamp created_at
    }
    dataset_versions {
        uuid id PK
        string name UK
        text description
        timestamp frozen_at
        timestamp created_at
    }
    dataset_items {
        uuid id PK
        uuid dataset_version_id FK
        uuid contribution_media_id FK
        uuid preprocessing_version_id FK
        string object_key
        string sha256
        bigint size_bytes
        timestamp created_at
    }
    model_versions {
        uuid id PK
        uuid dataset_version_id FK
        uuid preprocessing_version_id FK
        string version UK
        string artifact_object_key
        timestamp created_at
    }
```

Composite unique constraints:

- `dataset_items`: unique (dataset_version_id, contribution_media_id)

## Learning, recognition and usage

```mermaid
erDiagram
    signs ||--o{ learning_progress : "sign_id"
    users ||--o{ learning_progress : "user_id"
    signs |o--o{ recognition_feedback : "predicted_sign_id"
    users ||--o{ recognition_feedback : "user_id"
    learning_progress {
        uuid id PK
        uuid user_id FK
        uuid sign_id FK
        int correct_count
        int incorrect_count
        bool remembered
        timestamp last_reviewed_at
        timestamp created_at
        timestamp updated_at
    }
    recognition_feedback {
        uuid id PK
        uuid user_id FK
        string prediction_id
        uuid predicted_sign_id FK
        string label
        float confidence
        bool is_correct
        string corrected_label
        string model_version
        string preprocessing_version
        timestamp created_at
    }
    usage_daily {
        date day PK
        string metric PK
        bigint value
    }
```

Composite unique constraints:

- `learning_progress`: unique (user_id, sign_id)
- `recognition_feedback`: unique (user_id, prediction_id)

## Text to sign translation

```mermaid
erDiagram
    users ||--o{ translation_history : "user_id"
    users ||--o{ translation_proposals : "created_by_user_id"
    translation_proposals ||--o{ translation_votes : "proposal_id"
    users ||--o{ translation_votes : "user_id"
    translation_proposals |o--o{ reviewed_translations : "proposal_id"
    users ||--o{ reviewed_translations : "reviewed_by"
    translation_history {
        uuid id PK
        uuid user_id FK
        uuid client_request_id
        text source_text
        string source_key
        text gloss
        string match_kind
        string rule_version
        int complete
        json missing_tokens
        timestamp created_at
    }
    translation_proposals {
        uuid id PK
        string source_key
        string gloss_key
        text proposed_gloss
        uuid created_by_user_id FK
        string status
        timestamp created_at
    }
    translation_votes {
        uuid id PK
        uuid user_id FK
        string source_key
        uuid proposal_id FK
        timestamp created_at
    }
    reviewed_translations {
        string source_key PK
        text source_text
        text gloss
        string gloss_key
        uuid proposal_id FK
        uuid reviewed_by FK
        timestamp reviewed_at
        text notes
    }
```

Composite unique constraints:

- `translation_history`: unique (user_id, client_request_id)
- `translation_proposals`: unique (source_key, gloss_key)
- `translation_votes`: unique (user_id, source_key)

## Organizations and classrooms (B2B)

```mermaid
erDiagram
    users ||--o{ organizations : "owner_user_id"
    organizations ||--o{ organization_members : "organization_id"
    users |o--o{ organization_members : "user_id"
    organization_members ||--o{ organization_invitations : "member_id"
    organizations ||--o{ organization_invitations : "organization_id"
    organizations ||--o{ org_subscriptions : "organization_id"
    organization_members |o--o{ classes : "teacher_member_id"
    organizations ||--o{ classes : "organization_id"
    classes ||--o{ class_enrollments : "class_id"
    organization_members ||--o{ class_enrollments : "member_id"
    organizations ||--o{ class_enrollments : "organization_id"
    classes ||--o{ assignments : "class_id"
    organizations ||--o{ assignments : "organization_id"
    sign_categories ||--o{ assignments : "category_id"
    assignments ||--o{ assignment_items : "assignment_id"
    signs ||--o{ assignment_items : "sign_id"
    assignments ||--o{ submissions : "assignment_id"
    organization_members ||--o{ submissions : "member_id"
    assignment_items ||--o{ submission_answers : "item_id"
    signs ||--o{ submission_answers : "selected_sign_id"
    submissions ||--o{ submission_answers : "submission_id"
    organizations {
        uuid id PK
        string name
        string contact_email
        string join_code UK
        uuid owner_user_id FK
        timestamp created_at
    }
    organization_members {
        uuid id PK
        uuid organization_id FK
        uuid user_id FK
        string email
        string role
        string status
        timestamp created_at
    }
    organization_invitations {
        uuid id PK
        uuid organization_id FK
        uuid member_id FK
        string token_hash UK
        timestamp expires_at
        timestamp accepted_at
        timestamp created_at
    }
    org_subscriptions {
        uuid id PK
        uuid organization_id FK
        string plan_id
        int seat_limit
        timestamp starts_at
        timestamp ends_at
        string status
        int amount
        string payment_order_id UK
        string proposal_ref
        text scope_notes
        timestamp created_at
    }
    classes {
        uuid id PK
        uuid organization_id FK
        string name
        uuid teacher_member_id FK
        timestamp created_at
    }
    class_enrollments {
        uuid id PK
        uuid organization_id FK
        uuid class_id FK
        uuid member_id FK
        timestamp removed_at
        timestamp created_at
    }
    assignments {
        uuid id PK
        uuid organization_id FK
        uuid class_id FK
        uuid category_id FK
        string title
        timestamp due_at
        int max_attempts
        timestamp created_at
    }
    assignment_items {
        uuid id PK
        uuid assignment_id FK
        uuid sign_id FK
        int position
    }
    submissions {
        uuid id PK
        uuid assignment_id FK
        uuid member_id FK
        int attempt_no
        int score
        timestamp completed_at
    }
    submission_answers {
        uuid id PK
        uuid submission_id FK
        uuid item_id FK
        uuid selected_sign_id FK
        bool correct
    }
```

Composite unique constraints:

- `assignment_items`: unique (assignment_id, sign_id)
- `class_enrollments`: unique (class_id, member_id)
- `classes`: unique (id, organization_id)
- `organization_members`: unique (id, organization_id)
- `organization_members`: unique (organization_id, email)
- `submission_answers`: unique (submission_id, item_id)
- `submissions`: unique (assignment_id, member_id, attempt_no)

Classroom tables use composite foreign keys that include `organization_id`, so a child row cannot point to another organization's parent. A partial unique index allows only one active membership per user and per email.

## Payments

```mermaid
erDiagram
    organizations |o--o{ payment_transactions : "organization_id"
    users ||--o{ payment_transactions : "user_id"
    payment_transactions {
        uuid id PK
        uuid user_id FK
        string order_id UK
        string plan_id
        int amount
        int grant_days
        string status
        string vnp_transaction_no
        string vnp_response_code
        timestamp paid_at
        timestamp created_at
        timestamp updated_at
        uuid organization_id FK
    }
```
