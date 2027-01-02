# RESTful API 

A document describing in detail the list of RESTful API Endpoints in the system, grouped by function.

---

##  Table of Contents
1. [User Management & Authentication (Auth & Users)](#1-user-management--authentication-auth--users)
2. [Sign Dictionary](#2-sign-dictionary)
3. [Media & Dataset Management](#3-media--dataset-management)
4. [Conversations & Translation (Conversations & Messages)](#4-conversations--translation-conversations--messages)
5. [Spaced Repetition Learning - SM-2 (Flashcards)](#5-spaced-repetition-learning---sm-2-flashcards)
6. [Emergency System (SOS System)](#6-emergency-system-sos-system)
7. [Virtual Assistant System (AI Chatbot)](#7-virtual-assistant-system-ai-chatbot)

---

## 1. User Management & Authentication (Auth & Users)

| HTTP Method | Endpoint | Permission | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new account |
| `POST` | `/api/auth/login` | Public | Log in to the system |
| `POST` | `/api/auth/logout` | User | Log out |
| `POST` | `/api/auth/refresh-token` | Public / User | Refresh the Access Token |
| `GET` | `/api/users/me` | User | Get the current user's personal information |
| `PUT` | `/api/users/me` | User | Update personal information |
| `PATCH` | `/api/users/me/medical-info` | User | Update medical information (`medical_info`, `blood_type`) |
| `DELETE` | `/api/users/me` | User | Delete / Deactivate personal account |
| `GET` | `/api/users/{id}` | **Admin** | View a User's detailed information |
| `GET` | `/api/users` | **Admin** | Get the list of all Users |

---

## 2. Sign Dictionary

### 2.1. Categories
| HTTP Method | Endpoint | Permission | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | Public | Get the list of categories |
| `GET` | `/api/categories/{id}` | Public | Get the details of a category |
| `POST` | `/api/categories` | **Admin** | Create a new category |
| `PUT` | `/api/categories/{id}` | **Admin** | Update a category |
| `DELETE` | `/api/categories/{id}` | **Admin** | Delete a category |

### 2.2. Sign Vocabulary (Signs)
| HTTP Method | Endpoint | Permission | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/signs` | Public | Get the list of vocabulary entries |
| `GET` | `/api/signs/{id}` | Public | View the details of 1 vocabulary entry (including animation clips) |
| `GET` | `/api/signs/search` | Public | Search vocabulary by Vietnamese (`?q=keyword`) |
| `POST` | `/api/signs` | **Admin** | Create a new vocabulary entry |
| `PUT` | `/api/signs/{id}` | **Admin** | Update a vocabulary entry |
| `DELETE` | `/api/signs/{id}` | **Admin** | Delete a vocabulary entry |

### 2.3. Regional Mappings (Sign Mappings)
| HTTP Method | Endpoint | Permission | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/sign-mappings` | Public | Get the list of regional mappings |
| `GET` | `/api/sign-mappings/{sign_id}` | Public | View the list of mappings for a specific `sign_id` |
| `POST` | `/api/sign-mappings` | **Admin** | Create a new regional mapping |
| `PUT` | `/api/sign-mappings/{id}` | **Admin** | Update a mapping's status / notes |
| `DELETE` | `/api/sign-mappings/{id}` | **Admin** | Delete a mapping |

---

## 3. Media & Dataset Management

### 3.1. Sign Animation Clips
| HTTP Method | Endpoint | Permission | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/signs/{sign_id}/clips` | Public | Get the list of animation clips for 1 vocabulary entry |
| `POST` | `/api/signs/{sign_id}/clips` | **Admin** | Upload a new clip to Cloudinary |
| `PUT` | `/api/clips/{id}` | **Admin** | Update clip information |
| `DELETE` | `/api/clips/{id}` | **Admin** | Delete a clip |

### 3.2. AI Training Video Dataset
| HTTP Method | Endpoint | Permission | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/dataset-videos` | User | Contribute a video to support AI training |
| `GET` | `/api/dataset-videos` | **Admin** | Get the dataset list (Filter by `status`) |
| `GET` | `/api/dataset-videos/{id}` | **Admin** | View dataset video details |
| `PATCH` | `/api/dataset-videos/{id}/status` | **Admin** | Update the video processing status |
| `DELETE` | `/api/dataset-videos/{id}` | **Admin** | Delete a dataset video |

---

## 4. Conversations & Translation (Conversations & Messages)

### 4.1. Conversations
| HTTP Method | Endpoint | Permission | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/conversations` | User | Get the user's list of conversations |
| `POST` | `/api/conversations` | User | Create a new conversation |
| `GET` | `/api/conversations/{id}` | User | View conversation details |
| `PUT` | `/api/conversations/{id}` | User | Rename the conversation title |
| `DELETE` | `/api/conversations/{id}` | User | Delete a conversation |

### 4.2. Messages & Sign Decomposition (Messages & Signs)
| HTTP Method | Endpoint | Permission | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/conversations/{id}/messages` | User | Get the list of messages in a conversation |
| `POST` | `/api/conversations/{id}/messages` | User | Send a new message (`text`/`sign`/`simplified`) |
| `GET` | `/api/messages/{id}` | User | View the details of 1 message |
| `DELETE` | `/api/messages/{id}` | User | Delete a message |
| `GET` | `/api/messages/{id}/signs` | User | Get the list of signs decomposed from a message |
| `POST` | `/api/messages/{id}/signs` | User | Manually add a `message-sign` mapping |

---

## 5. Spaced Repetition Learning - SM-2 (Flashcards)

| HTTP Method | Endpoint | Permission | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/flashcards/due` | User | Get the list of cards due for review today (`next_review <= now`) |
| `GET` | `/api/flashcards/progress` | User | Get all of the user's learning progress |
| `GET` | `/api/flashcards/progress/{sign_id}` | User | View the learning progress of 1 specific word |
| `POST` | `/api/flashcards/review` | User | Record 1 review session (Calculated using the SM-2 algorithm) |
| `GET` | `/api/flashcards/reviews` | User | View review history (used for analysis/statistics) |
| `GET` | `/api/flashcards/stats` | User | Get overview statistics on learning progress |

---

## 6. Emergency System (SOS System)

### 6.1. Emergency Contacts & Configuration
| HTTP Method | Endpoint | Permission | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/sos/contacts` | User | Get the list of emergency contacts |
| `POST` | `/api/sos/contacts` | User | Add a new emergency contact |
| `PUT` | `/api/sos/contacts/{id}` | User | Update a contact (`name`, `phone number`, `priority`, `is_active`) |
| `DELETE` | `/api/sos/contacts/{id}` | User | Delete an emergency contact |
| `GET` | `/api/sos/settings` | User | Get the user's SOS settings |
| `PUT` | `/api/sos/settings` | User | Update settings (`hold_duration_sec`, `SMS template`) |

### 6.2. Activation & Incident Handling Logs (SOS Logs & Calls)
| HTTP Method | Endpoint | Permission | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/sos/trigger` | User | Trigger SOS (Create `SOS_LOGS` & start the calling/messaging process) |
| `GET` | `/api/sos/logs` | User | View the history of SOS incidents |
| `GET` | `/api/sos/logs/{id}` | User | View the details of 1 incident (including GPS location and call attempts) |
| `PATCH` | `/api/sos/logs/{id}/status` | User | Update the incident status (`resolved` / `cancelled`) |
| `POST` | `/api/sos/logs/{id}/location` | User | Update the real-time GPS location during an incident |
| `GET` | `/api/sos/logs/{id}/call-attempts` | User | Get the list of automated calls made |
| `POST` | `/api/sos/logs/{id}/call-attempts` | System/User | Record 1 new automated call attempt |
| `PATCH` | `/api/call-attempts/{id}/status` | System/User | Update the call status (`connected` / `no_answer`) |

---

## 7. Virtual Assistant System (AI Chatbot)

| HTTP Method | Endpoint | Permission | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/chatbot/ask` | User | Send a question to the Chatbot (Check Cache -> Call Gemini API on Cache miss) |
| `GET` | `/api/chatbot/cache` | **Admin** | View the Cache list by domain |
| `POST` | `/api/chatbot/cache` | **Admin** | Manually add Cache data |
| `PUT` | `/api/chatbot/cache/{id}` | **Admin** | Update Cache data |
| `DELETE` | `/api/chatbot/cache/{id}` | **Admin** | Delete Cache data |
# REST API

Generated from the routes in `backend/app/api/v1` (92 endpoints). Common prefix: `/api/v1`.

Successful responses take the form `data` / `meta`, and errors take the form `error` / `meta`; `/payment/ipn` alone returns VNPay's format. For request/response details, see `/docs` when running outside production.

The Permission column only records the check performed at the route level. Services may perform additional checks (data ownership, Pro plan, teacher of the class).

## health

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| GET | `/health` | Public | `health` |
| GET | `/config` | Public | `config` |

## auth

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | `register` |
| POST | `/auth/login` | Public | `login` |
| POST | `/auth/google` | Public | `login_google` |
| POST | `/auth/refresh` | Public | `refresh` |
| POST | `/auth/logout` | Logged in | `logout` |
| POST | `/auth/forgot-password` | Public | `forgot_password` |
| POST | `/auth/reset-password` | Public | `reset_password` |
| GET | `/auth/me` (deprecated) | Logged in | `me` |

## catalog

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| GET | `/categories` | Public | `list_categories` |
| GET | `/signs` | Public | `list_signs` |
| GET | `/signs/{sign_id}` | Public | `get_sign_detail` |
| GET | `/motions` | Public | `list_motion_manifest` |

## me

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| GET | `/me/entitlements` | Logged in | `get_entitlements` |
| GET | `/me` | Logged in | `get_me` |
| PATCH | `/me` | Logged in | `update_me` |
| GET | `/me/data-summary` | Logged in | `get_data_summary` |

## contributions

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| POST | `/contributions` | Logged in | `create_contribution` |
| GET | `/contributions` | Logged in | `list_history` |
| POST | `/contributions/{contrib_id}/media/presign` | Logged in | `get_media_presign` |
| POST | `/contributions/{contrib_id}/media/complete` | Logged in | `complete_media` |
| POST | `/contributions/{contrib_id}/consents` | Logged in | `update_consents` |
| GET | `/contributions/{contrib_id}/consents` | Logged in | `get_consents` |

## reviews

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| POST | `/contributions/{contrib_id}/reviews` | QA | `submit_review` |
| GET | `/reviews/queue` | QA | `get_review_queue` |
| GET | `/reviews/{contrib_id}/media` | QA | `review_media` |
| POST | `/reviews/{contrib_id}/reviews` (deprecated) | QA | `submit_review_legacy` |

## rewards

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| GET | `/rewards/balance` | Logged in | `read_balance` |
| POST | `/rewards/redeem` | Logged in | `redeem_reward` |

## learning

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| GET | `/learning/sentence-topics` | Logged in | `sentence_topics` |
| GET | `/learning/sentences` | Logged in | `sentence_lessons` |
| GET | `/learning/topics` | Logged in | `get_topics` |
| GET | `/learning/deck` | Logged in | `get_deck` |
| POST | `/learning/answers` | Logged in | `submit_answer` |
| POST | `/learning/reviews` | Logged in | `submit_review` |
| GET | `/learning/progress` | Logged in | `get_progress` |

## text_to_sign

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| POST | `/text-to-sign/sequence` | Public | `build_sequence` |

## recognition

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| POST | `/recognition/feedback` | Logged in | `submit_feedback` |

## translations

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| POST | `/translations/text-modes` | Logged in | `text_modes` |
| POST | `/translations/resolve` | Logged in | `translate` |
| GET | `/translations/history` | Logged in | `history` |
| GET | `/translations/my-stats` | Logged in | `my_stats` |
| GET | `/translations/analytics` | QA, admin | `aggregate_analytics` |
| GET | `/translations/history/{history_id}/proposals` | Logged in | `proposals` |
| POST | `/translations/history/{history_id}/corrections` | Logged in | `correct` |
| POST | `/translations/proposals/{proposal_id}/vote` | Logged in | `vote` |
| DELETE | `/translations/history/{history_id}` | Logged in | `delete_history` |
| DELETE | `/translations/my-data` | Logged in | `delete_my_data` |

## payment

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| GET | `/payment/plans` | Public | `list_plans` |
| POST | `/payment/create` | Logged in | `create_payment_url` |
| GET | `/payment/status/{order_id}` | Logged in | `payment_status` |
| GET | `/payment/ipn` | VNPay (signature verification) | `vnpay_ipn` |
| POST | `/payment/confirm` | Logged in, order owner, VNPay signature | `confirm_payment` |

## policies

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| GET | `/policies/contribution` | Public | `contribution_notice` |

## motion_jobs

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| GET | `/admin/contributions` | System admin | `videos` |
| GET | `/admin/contributions/{contribution_id}/media` | System admin | `video_preview` |
| POST | `/admin/contributions/{contribution_id}/review` | System admin | `admin_review` |
| POST | `/admin/motion-jobs` | System admin | `queue` |
| GET | `/admin/motion-jobs` | System admin | `jobs` |
| POST | `/admin/motion-jobs/{job_id}/retry` | System admin | `retry` |
| GET | `/admin/motion-jobs/{job_id}/preview` | System admin | `preview` |
| POST | `/admin/motion-jobs/{job_id}/publish` | System admin | `publish` |
| POST | `/admin/motion-jobs/{job_id}/cancel` | System admin | `cancel` |
| GET | `/admin/organizations` | System admin | `organization_list` |
| GET | `/admin/organizations/{organization_id}/subscriptions` | System admin | `organization_subscriptions` |

## translation_review

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| GET | `/review/translation-proposals` | QA, admin | `proposals` |
| POST | `/review/translation-proposals/{proposal_id}/review` | QA, admin | `decide` |

## organizations

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| POST | `/organizations` | Logged in | `create_organization` |
| GET | `/organizations/me` | Logged in | `get_my_organization` |
| POST | `/admin/organizations/{org_id}/subscriptions` | System admin | `admin_create_subscription` |

## org_roster

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| POST | `/organizations/invitations/accept` | Logged in | `accept_invitation` |
| GET | `/organizations/{org_id}/seats` | Organization: owner | `get_seats` |
| POST | `/organizations/{org_id}/teachers/invitations` | Organization: owner | `invite_teacher` |
| POST | `/organizations/{org_id}/learners` | Organization: owner | `add_learner` |
| POST | `/organizations/{org_id}/members/{member_id}/invitation` | Organization: owner | `resend_invitation` |
| GET | `/organizations/{org_id}/members` | Organization: owner, teacher | `list_members` |
| DELETE | `/organizations/{org_id}/members/{member_id}` | Organization: owner | `deactivate_member` |
| POST | `/organizations/{org_id}/members/{member_id}/reactivate` | Organization: owner | `reactivate_member` |

## classes

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| GET | `/organizations/{org_id}/classes` | Organization: owner, teacher | `list_classes` |
| POST | `/organizations/{org_id}/classes` | Organization: owner, teacher | `create_class` |
| PATCH | `/organizations/{org_id}/classes/{class_id}` | Organization: owner | `change_teacher` |
| GET | `/organizations/{org_id}/classes/{class_id}/enrollments` | Organization: owner, teacher | `list_enrollments` |
| POST | `/organizations/{org_id}/classes/{class_id}/enrollments` | Organization: owner, teacher | `enroll` |
| DELETE | `/organizations/{org_id}/classes/{class_id}/enrollments/{member_id}` | Organization: owner, teacher | `unenroll` |
| POST | `/organizations/{org_id}/classes/{class_id}/assignments` | Organization: teacher | `create_assignment` |
| GET | `/organizations/{org_id}/classes/{class_id}/results` | Organization: teacher | `class_results` |
| GET | `/organizations/{org_id}/progress` | Organization: owner | `progress` |

## me_classroom

| Method | Endpoint | Permission | Handler |
| --- | --- | --- | --- |
| GET | `/me/classes` | Organization learner | `my_classes` |
| GET | `/me/assignments` | Organization learner | `my_assignments` |
| GET | `/me/assignments/{assignment_id}` | Organization learner | `open_assignment` |
| POST | `/me/assignments/{assignment_id}/submission` | Organization learner | `submit` |
| GET | `/me/results` | Organization learner | `my_results` |