# Database Schema Documentation

This document provides a detailed overview of the database structure for the AI Interview Platform. It includes table counts, foreign key relationships, and a visualization of how tables are connected.

## Overview
- **Database Type**: SQLite (default), compatible with PostgreSQL/MySQL.
- **ORM**: SQLAlchemy.
- **Total Tables**: **8**

## Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    User ||--o{ Interview : "has many"
    User ||--|| Profile : "has one"
    User ||--o{ UserRestriction : "is restricted in"
    User ||--o{ UserRestriction : "created restriction"
    User ||--o{ Schedule : "interviewer for"
    User ||--o{ Schedule : "student in"
    User ||--o{ ChatHistory : "has chat history"
    User ||--o{ UserActivity : "performed"
    User ||--o{ OTP : "requested"

    User {
        int id PK
        string email
        string password
        string name
        string role
        datetime last_seen
        boolean is_verified
        string password_reset_token
        datetime password_reset_expiration
    }

    Profile {
        int id PK
        string skills
        string resume_filename
        int user_id FK
    }

    Interview {
        int id PK
        string role
        string company
        string domain
        string difficulty
        string experience
        string interview_type
        string language
        datetime date_taken
        text report_json
        int user_id FK
    }

    Schedule {
        int id PK
        int interviewer_id FK
        int student_id FK
        datetime slot
        string status
    }

    UserRestriction {
        int id PK
        int user_id FK
        int restricted_by FK
        string reason
        datetime timestamp
        boolean is_active
    }

    ChatHistory {
        int id PK
        int user_id FK
        text conversation
        datetime timestamp
    }

    UserActivity {
        int id PK
        int user_id FK
        string action
        string ip_address
        datetime timestamp
    }

    OTP {
        int id PK
        int user_id FK
        string otp_code
        datetime created_at
        datetime expires_at
        boolean is_verified
    }
```

## Detailed Table Breakdown

### 1. `User` Table
The central entity of the system. Almost all other tables link back to this one.
*   **Primary Key**: `id`
*   **Relationships**: Connects to `Interview`, `Profile`, `Schedule`, `UserRestriction`, `ChatHistory`, `UserActivity`, and `OTP`.

### 2. `Profile` Table
Stores extended information for a user.
*   **Join Condition**: `Profile.user_id` == `User.id`
*   **Relationship Type**: One-to-One (One User has one Profile).

### 3. `Interview` Table
Stores records of mock interviews.
*   **Join Condition**: `Interview.user_id` == `User.id`
*   **Relationship Type**: One-to-Many (One User can have many Interviews).

### 4. `Schedule` Table
Manages interview slots. It references the `User` table twice.
*   **Joins**:
    1.  **Interviewer**: `Schedule.interviewer_id` == `User.id` (The user conducting the interview).
    2.  **Student**: `Schedule.student_id` == `User.id` (The user being interviewed).
*   **Relationship Type**: Many-to-One for both fields.

### 5. `UserRestriction` Table
Tracks user restrictions/bans. It references the `User` table twice.
*   **Joins**:
    1.  **Restricted User**: `UserRestriction.user_id` == `User.id` (The user who is banned).
    2.  **Admin**: `UserRestriction.restricted_by` == `User.id` (The admin who performed the ban).

### 6. `ChatHistory` Table
Logs chat conversations.
*   **Join Condition**: `ChatHistory.user_id` == `User.id`
*   **Relationship Type**: One-to-Many.

### 7. `UserActivity` Table
Logs user actions for analytics/audit.
*   **Join Condition**: `UserActivity.user_id` == `User.id`
*   **Relationship Type**: One-to-Many.

### 8. `OTP` Table
Stores One-Time Passwords.
*   **Join Condition**: `OTP.user_id` == `User.id`
*   **Relationship Type**: One-to-Many.

## Summary of Joins
Use these join conditions when writing SQL queries:

| From Table | To Table | Join Condition | Description |
| :--- | :--- | :--- | :--- |
| `User` | `Profile` | `User.id = Profile.user_id` | Get user's profile details |
| `User` | `Interview` | `User.id = Interview.user_id` | Get all interviews for a user |
| `User` | `Schedule` (Interviewer) | `User.id = Schedule.interviewer_id` | Get schedules where user is interviewer |
| `User` | `Schedule` (Student) | `User.id = Schedule.student_id` | Get schedules where user is student |
| `User` | `UserRestriction` | `User.id = UserRestriction.user_id` | Check if user is restricted |
| `User` | `ChatHistory` | `User.id = ChatHistory.user_id` | Get user's chat history |
| `User` | `UserActivity` | `User.id = UserActivity.user_id` | Get user's activity logs |
| `User` | `OTP` | `User.id = OTP.user_id` | Get user's OTP verification attempts |
