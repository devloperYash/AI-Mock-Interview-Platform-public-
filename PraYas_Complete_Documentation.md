# PraYas – AI Mock Interview Platform
## 📋 Complete Project Documentation
### (Ek bhi sawaal bahar nahi jaana chahiye)

---

## 📌 Table of Contents
1. [Project Overview](#1-project-overview)
2. [Tech Stack — Full Detail](#2-tech-stack--full-detail)
3. [Project File Structure](#3-project-file-structure)
4. [Database — All 8 Tables](#4-database--all-8-tables)
5. [User Roles & Permissions](#5-user-roles--permissions)
6. [All Pages (23 Templates)](#6-all-pages-23-templates)
7. [All Routes & API Endpoints](#7-all-routes--api-endpoints)
8. [AI Functions & Prompts](#8-ai-functions--prompts)
9. [Complete Application Flows](#9-complete-application-flows)
   - [Authentication Flow](#91-authentication-flow)
   - [Interview Flow](#92-interview-flow-core-feature)
   - [Feedback & Report Flow](#93-feedback--report-flow)
   - [Analytics Flow](#94-analytics-flow)
   - [PraYas Chatbot Flow](#95-prayas-chatbot-flow)
   - [Quiz Flow](#96-quiz-flow)
   - [Scheduling Flow](#97-human-interview-scheduling-flow)
   - [Admin Flow](#98-admin-flow)
10. [Live Camera & Face Analysis](#10-live-camera--face-analysis)
11. [Code Execution Engine](#11-code-execution-engine)
12. [Frontend Assets](#12-frontend-assets)
13. [Deployment & Environment](#13-deployment--environment)
14. [Security Model](#14-security-model)
15. [ERD Diagram (Text)](#15-erd-entity-relationship-diagram)

---

## 1. Project Overview

**Project Name:** PraYas  
**Type:** AI-powered Mock Interview Platform  
**Target Users:** Students, freshers, job seekers who want to practice technical + HR interviews  
**Core Idea:** User fills out interview details → AI (Gemini) asks relevant questions → User answers (text/voice) → AI evaluates and gives a scored report with feedback, strengths, and improvement areas  

**Key USPs:**
- Real-time webcam + face/emotion analysis during interview
- AI question generation customized by role, company, domain, difficulty, language
- Multilingual support (interview can be conducted in any language)
- Resume parsing (PDF upload → extracted text passed to AI for context)
- PraYas chatbot for interview prep coaching
- MCQ quiz on any topic with AI-explained answers
- Human interview scheduling (interviewer posts slot, student books it)
- Complete analytics dashboard with score trends, domain performance
- Downloadable Excel reports
- Admin panel for user management and platform analytics
- OTP-based email verification + Google OAuth login

---

## 2. Tech Stack — Full Detail

### Backend
| Library/Tool | Version (approx) | Purpose |
|---|---|---|
| **Python** | 3.x | Core programming language |
| **Flask** | Latest | Web framework — routing, sessions, responses |
| **Flask-SQLAlchemy** | Latest | ORM — Python models map to DB tables |
| **Flask-Login** | Latest | Session management, `current_user`, `@login_required` |
| **Werkzeug** | Latest | Password hashing (`pbkdf2:sha256`), secure file handling |
| **Jinja2** | Latest | HTML templating engine (comes with Flask) |
| **python-dotenv** | Latest | Load `.env` file into `os.environ` |
| **itsdangerous** | Latest | Secure token signing (for password reset) |
| **gunicorn** | Latest | Production WSGI server for deployment on Render |

### AI & ML
| Library | Purpose |
|---|---|
| **google-generativeai 0.8.0** | Gemini API — question generation, answer analysis, chatbot, quiz |
| **Gemini 2.5 Flash** | The actual model being used (configured via `.env` `GEMINI_MODEL`) |
| **opencv-python (cv2)** | Webcam capture, frame processing, JPEG encoding |
| **mediapipe** | Face mesh detection — 468 facial landmark points per frame |
| **numpy** | Array operations for frame processing |

### Authentication & OAuth
| Library | Purpose |
|---|---|
| **google-auth** | Google token verification |
| **google-auth-oauthlib** | OAuth 2.0 flow for "Sign in with Google" |
| **google-auth-httplib2** | HTTP transport for Google auth |

### File Handling & Export
| Library | Purpose |
|---|---|
| **PyPDF2** | Parse resume PDFs — extract text page by page |
| **reportlab** | PDF generation (available but report export uses Excel) |
| **pandas** | Excel report creation via `pd.ExcelWriter + openpyxl` |
| **dataclasses-json 0.6.7** | JSON serialization helpers |

### Email / OTP
| Library | Purpose |
|---|---|
| **smtplib** (stdlib) | Connect to Gmail SMTP server |
| **email.mime** (stdlib) | Construct MIME email messages |
| **random** (stdlib) | Generate 6-digit OTP: `random.randint(100000, 999999)` |

### Frontend
| Technology | Purpose |
|---|---|
| **HTML5** | Structure for all 23 pages |
| **Vanilla CSS** | All styling (no Bootstrap/Tailwind) |
| **Vanilla JavaScript** | All interactivity |
| **Web Speech API** (browser built-in) | Speech Recognition (answer via voice) + TTS (question read aloud) |
| **Chart.js** (CDN) | Analytics charts — line, bar, doughnut |
| **MediaRecorder API** (browser) | Audio chunk recording during interview |

### Dev & Deployment
| Tool | Purpose |
|---|---|
| **ngrok.exe** | Tunnel local server to public URL (for Google OAuth testing) |
| **Render.com** | Cloud deployment (using `Procfile: web: gunicorn app:app`) |
| **SQLite** | Default local database (`instance/site.db`) |
| **PostgreSQL/MySQL** | Compatible for production (just change `SQLALCHEMY_DATABASE_URI`) |

---

## 3. Project File Structure

```
AI-Interview-platform/
│
├── app.py                    ← MAIN FILE — 2456 lines
│                               Contains: all DB models, all routes, all AI helper functions,
│                               video streaming, code execution engine, OTP logic, email sender
│
├── extensions.py             ← Single line: db = SQLAlchemy()
│                               (Separate file to avoid circular imports)
│
├── otp_model.py              ← OTP SQLAlchemy model
│                               Contains: OTP table definition + is_expired() method
│                               OTP expires 10 minutes after creation
│
├── init_db.py                ← CLI script: flask init-db → creates all tables
│
├── requirements.txt          ← All pip dependencies (19 packages)
│
├── .env                      ← Secret environment variables (NOT committed to git)
│                               GEMINI_API_KEY, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET,
│                               SMTP_SERVER, SMTP_PORT, SMTP_USERNAME, SMTP_PASSWORD
│
├── Procfile                  ← Render.com: "web: gunicorn app:app"
├── runtime.txt               ← Specifies Python version for Render
├── client_secret.json        ← Google OAuth config (auto-generated from .env values)
├── ngrok.exe                 ← Tunneling tool (48 MB binary)
├── LICENSE                   ← Project license
├── ANALYTICS_README.md       ← Analytics feature documentation
├── DATABASE_SCHEMA.md        ← DB schema with Mermaid ERD
│
├── instance/
│   └── site.db               ← SQLite database file (auto-created)
│
├── templates/                ← 23 Jinja2 HTML templates
│   ├── landing.html          (32 KB) Public homepage
│   ├── login.html            (6 KB)  Login page
│   ├── register.html         (13 KB) Registration page
│   ├── verify_otp.html       (5 KB)  OTP verification
│   ├── forgot_password.html  (1 KB)  Password reset request
│   ├── reset_password.html   (1 KB)  Password reset form
│   ├── dashboard.html        (32 KB) User home/stats
│   ├── interview_setup.html  (34 KB) Interview configuration form
│   ├── interview_room.html   (11 KB) Live interview page
│   ├── feedback.html         (17 KB) Post-interview report
│   ├── analytics.html        (24 KB) Charts + stats (shared: user + admin)
│   ├── profile.html          (8 KB)  User profile editor
│   ├── schedule.html         (17 KB) Interview scheduling
│   ├── prep_materials.html   (41 KB) Study resources
│   ├── prepare.html          (8 KB)  AI coaching prep page
│   ├── chatbot.html          (2 KB)  Floating chatbot
│   ├── quiz.html             (8 KB)  MCQ quiz page
│   ├── quiz_results.html     (7 KB)  Quiz result breakdown
│   ├── admin.html            (11 KB) Admin user management
│   ├── admin_base.html       (9 KB)  Admin layout base template
│   ├── settings.html         (1 KB)  Admin settings (placeholder)
│   ├── user_activity.html    (3 KB)  Per-user activity log (admin)
│   └── index.html            (18 KB) (Legacy/alternate landing)
│
├── static/
│   ├── css/
│   │   ├── style.css         (42 KB) Main app styles — dark neon aurora theme
│   │   ├── auth.css          (7 KB)  Auth pages (login/register) split layout
│   │   ├── landing_style.css (81 KB) Landing page — premium SaaS design
│   │   ├── admin_style.css   (8 KB)  Admin panel styles
│   │   └── prepare.css       (4 KB)  Prepare/chatbot page styles
│   └── js/
│       ├── interview.js      (11 KB) Interview room — speech, webcam, question flow
│       ├── analytics.js      (19 KB) Charts rendering using Chart.js
│       ├── landing_script.js (53 KB) Landing page animations, user counter
│       └── prepare.js        (9 KB)  PraYas chatbot + session history
│
└── uploads/                  ← User-uploaded files
    ├── *.pdf                 ← Resume files
    └── audio/
        └── <session_id>/     ← Audio chunks recorded during interview
            └── chunk_*.webm  ← WebM audio chunks (15s each)
```

---

## 4. Database — All 8 Tables

**Engine:** SQLite (local) | Compatible with PostgreSQL / MySQL  
**ORM:** SQLAlchemy  
**DB File:** `instance/site.db`  
**DB URI:** `sqlite:///site.db`

---

### Table 1: `User`
The central entity. Everything links back to this.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | Integer | Primary Key, Auto | Unique user identifier |
| `email` | String(120) | Unique, Not Null | Login identifier |
| `password` | String(255) | Nullable | Hashed with `pbkdf2:sha256`. NULL for Google OAuth users |
| `name` | String(100) | Nullable | Display name |
| `role` | String(20) | Not Null, Default='student' | Values: `student`, `interviewer`, `admin` |
| `last_seen` | DateTime | Default=utcnow | Updated on every request via `@app.before_request` |
| `is_verified` | Boolean | Not Null, Default=False | True after OTP verification |
| `password_reset_token` | String(255) | Nullable | Secure token for password reset link |
| `password_reset_expiration` | DateTime | Nullable | Expiry for password reset token |

**Computed Properties:**
- `is_restricted` → checks `UserRestriction` table for active ban
- `is_online` → True if `last_seen` within last 5 minutes

**Relationships:**
- `interviews` → List of Interview objects (backref: `candidate`)
- `profile` → Single Profile object (uselist=False, one-to-one)

---

### Table 2: `Profile`
Extended info linked 1-to-1 with User.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | Integer | Primary Key | Auto ID |
| `skills` | String(500) | Nullable | Comma-separated skill tags |
| `resume_filename` | String(100) | Nullable | Filename in `/uploads/` directory |
| `user_id` | Integer | ForeignKey(user.id), Not Null | Links to User |

**Created automatically** when a user registers (with empty skills/resume).

---

### Table 3: `Interview`
One record per completed mock interview session.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | Integer | Primary Key | Auto ID |
| `role` | String(100) | Not Null | Job role (e.g., "Software Engineer") |
| `company` | String(100) | Not Null | Target company (e.g., "Google") |
| `domain` | String(100) | Not Null | Tech domain (e.g., "Python", "System Design") |
| `difficulty` | String(20) | Not Null, Default='Medium' | Easy / Medium / Hard |
| `experience` | String(20) | Not Null, Default='Fresher' | Fresher / 1-2 yrs / 3-5 yrs etc. |
| `interview_type` | String(50) | Not Null, Default='AI Interview' | AI Interview / HR / Coding / DSA etc. |
| `language` | String(50) | Not Null, Default='English' | Language of interview |
| `date_taken` | DateTime | Not Null, Default=utcnow | When the interview was completed |
| `report_json` | Text | Not Null | Full AI evaluation as JSON string (see below) |
| `user_id` | Integer | ForeignKey(user.id), Not Null | Links to User |

**`report_json` structure (JSON keys):**
```json
{
  "overall_score": 78,              // 0–100 integer
  "technical_accuracy": 80,         // 0–100 integer
  "communication_score": 7,         // 0–10 integer
  "overall_summary": "...",         // Text summary
  "soft_skills_feedback": "...",    // Soft skills eval
  "demeanor_feedback": "...",       // Based on camera gesture tips
  "strengths": ["...", "..."],      // String array
  "improvement_areas": ["...", "..."],  // String array
  "question_breakdown": [           // Per-question analysis
    {
      "question": "What is...",
      "answer": "I think...",
      "feedback": "Good answer but..."
    }
  ]
}
```

---

### Table 4: `Schedule`
For human-to-human interview scheduling. References User twice.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | Integer | Primary Key | Auto ID |
| `interviewer_id` | Integer | ForeignKey(user.id), Not Null | Interviewer who created the slot |
| `student_id` | Integer | ForeignKey(user.id), Nullable | Student who booked it (NULL if not yet booked) |
| `slot` | DateTime | Not Null | Scheduled date and time |
| `status` | String(20) | Not Null, Default='available' | `available` or `booked` |

**Relationships:**
- `interviewer` → User (via `interviewer_id`)
- `student` → User (via `student_id`)

---

### Table 5: `UserRestriction`
Tracks bans/restrictions applied by admins. References User twice.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | Integer | Primary Key | Auto ID |
| `user_id` | Integer | ForeignKey(user.id), Not Null | The user being banned |
| `restricted_by` | Integer | ForeignKey(user.id), Not Null | Admin who applied the ban |
| `reason` | String(255) | Not Null | Reason for restriction |
| `timestamp` | DateTime | Default=utcnow | When restriction was applied |
| `is_active` | Boolean | Default=True | False = restriction lifted |

**Relationships:**
- `user` → User (the banned user)
- `restricter` → User (the admin)

---

### Table 6: `ChatHistory`
Stores PraYas chatbot conversation history.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | Integer | Primary Key | Auto ID |
| `user_id` | Integer | ForeignKey(user.id), Not Null | Owner of the chat |
| `conversation` | Text | Not Null | JSON array of `{sender, text}` message objects |
| `timestamp` | DateTime | Default=utcnow | When chat session was saved |

**Relationship:** `user` → User (backref: `chat_history`)

---

### Table 7: `UserActivity`
Audit log — every significant action a user performs.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | Integer | Primary Key | Auto ID |
| `user_id` | Integer | ForeignKey(user.id), Not Null | Who performed the action |
| `action` | String(100) | Not Null | E.g., "Login", "Google Login", "Logout", "viewed preparation page" |
| `ip_address` | String(45) | Nullable | Client IP address at time of action |
| `timestamp` | DateTime | Default=utcnow | When the action occurred |

**Relationship:** `user` → User (backref: `activities`)

---

### Table 8: `OTP` (in `otp_model.py`)
Stores One-Time Passwords for email verification.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | Integer | Primary Key | Auto ID |
| `user_id` | Integer | ForeignKey(user.id), Not Null | Who requested the OTP |
| `otp_code` | String(6) | Not Null | 6-digit numeric code |
| `created_at` | DateTime | Not Null, Default=utcnow(UTC) | Timezone-aware creation time |
| `expires_at` | DateTime | Not Null | Auto-set to `created_at + 10 minutes` |
| `is_verified` | Boolean | Default=False | True once user successfully verifies |

**Method:** `is_expired()` → compares `datetime.now(UTC)` against `expires_at`

---

### Table Relationships Summary

```
User (1) ──── (1) Profile          [user_id FK]
User (1) ──── (∞) Interview        [user_id FK]
User (1) ──── (∞) Schedule         [interviewer_id FK]
User (1) ──── (∞) Schedule         [student_id FK]
User (1) ──── (∞) UserRestriction  [user_id FK — banned user]
User (1) ──── (∞) UserRestriction  [restricted_by FK — admin]
User (1) ──── (∞) ChatHistory      [user_id FK]
User (1) ──── (∞) UserActivity     [user_id FK]
User (1) ──── (∞) OTP              [user_id FK]
```

---

## 5. User Roles & Permissions

| Role | How Assigned | Permissions |
|---|---|---|
| `student` | Default on register | Take AI interviews, view own dashboard/analytics, use chatbot, take quizzes, book interview slots, manage profile |
| `interviewer` | Selected during registration | Everything student can do + **create interview time slots** on schedule page |
| `admin` | First registered user OR hardcoded email `yashlawankar@gmail.com` | Everything + **Admin Panel**: view all users, restrict/unrestrict users, view user activity logs, platform-wide analytics |

**Admin Check:**  
```python
def admin_required(f):
    if not current_user.is_authenticated or current_user.email != 'yashlawankar@gmail.com':
        flash('You do not have permission...', 'danger')
        return redirect(url_for('dashboard'))
```
> Note: Admin is email-based (`yashlawankar@gmail.com`) OR first registered user gets `role='admin'`.

**Restriction Check (on login):**  
```python
if user and user.is_restricted:
    flash('Your account has been restricted...', 'danger')
    return redirect(url_for('login'))
```

---

## 6. All Pages (23 Templates)

| Page | Route | Auth? | Description |
|---|---|---|---|
| Landing | `/` | Public | Hero section, features, stats, live user counter |
| Login | `/login` | Public | Email+password + OTP login + Google OAuth |
| Register | `/register` | Public | Name, email, password, role selection |
| OTP Verify | `/verify_otp` | Public | Enter 6-digit OTP sent to email |
| Forgot Password | `/forgot_password` | Public | Request password reset link |
| Reset Password | `/reset_password` | Public | Set new password using token |
| Dashboard | `/dashboard` | ✅ | Total/recent interviews, streak, weak areas, last interview card |
| Interview Setup | `/setup` | ✅ | Configure role, company, domain, difficulty, experience, language, interview type, resume upload |
| Interview Room | `/interview` | ✅ | Live webcam, AI questions, answer input (text/voice), real-time tip overlay |
| Feedback | `/feedback` | ✅ | AI report: scores, summary, strengths, improvements, Q&A breakdown |
| Analytics | `/analytics` | ✅ | Score trend chart, domain distribution, improvement rate, recommendations |
| Profile | `/profile` | ✅ | Update name, skills, upload new resume PDF |
| Schedule | `/schedule` | ✅ | Interviewers post slots, students see and book available slots |
| Prep Materials | `/prep` | ✅ | Curated study resources by topic |
| Prepare | `/prepare` | ✅ | Chat with PraYas AI for mock Q&A practice |
| Chatbot | `/chatbot` | ✅ | Floating PraYas chat bubble |
| Quiz | `/quiz` | ✅ | Enter topic → get 10 MCQ questions |
| Quiz Results | `(via JS)` | ✅ | Score, per-question breakdown, AI explanations |
| Admin Panel | `/admin` | 🔐 Admin | User list with search, restrict/unrestrict buttons |
| Admin Analytics | `/admin/analytics` | 🔐 Admin | Platform stats: total users, interviews, daily chart, domain popularity |
| User Activity | `/admin/user_activity/<id>` | 🔐 Admin | Paginated activity log for any user |
| Admin Settings | `/admin/settings` | 🔐 Admin | Settings page (placeholder currently) |
| Index | `/` → `landing.html` | Public | Main entry point |

---

## 7. All Routes & API Endpoints

### Public Routes
| Method | Route | Function | Description |
|---|---|---|---|
| GET | `/` | `index()` | Landing page |
| GET/POST | `/login` | `login()` | Email login |
| GET/POST | `/register` | `register()` | User registration |
| GET/POST | `/verify_otp` | `verify_otp()` | OTP verification |
| POST | `/send-otp` | `send_otp()` | Request OTP for login |
| POST | `/resend_otp` | `resend_otp()` | Resend OTP |
| GET/POST | `/forgot_password` | `forgot_password()` | Password reset request |
| GET | `/google-login` | `google_login()` | Initiate Google OAuth |
| GET | `/google-callback` | `google_callback()` | Handle Google OAuth response |
| GET | `/api/user-count` | `get_user_count()` | Live user count for landing page |

### Authenticated User Routes
| Method | Route | Function | Description |
|---|---|---|---|
| GET | `/logout` | `logout()` | Logout user |
| GET | `/dashboard` | `dashboard()` | User dashboard |
| GET/POST | `/profile` | `profile()` | View/update profile |
| GET/POST | `/setup` | `setup()` | Interview setup form |
| GET | `/interview` | `interview_room()` | Interview room |
| GET | `/feedback` | `feedback()` | Post-interview report |
| GET | `/report/<id>` | `view_report()` | View specific past report |
| GET | `/analytics` | `analytics()` | User analytics |
| GET | `/schedule` | `schedule()` | View schedule |
| POST | `/schedule` | `schedule()` | Create slot (interviewers only) |
| GET | `/book/<slot_id>` | `book_slot()` | Book an available slot |
| GET | `/prep` | `prep_materials()` | Study resources |
| GET | `/prepare` | `prepare()` | AI coaching page |
| GET | `/chatbot` | `chatbot()` | Chatbot page |
| GET | `/quiz` | `quiz()` | Quiz page |
| GET | `/download-report/<id>` | `download_report()` | Download single Excel report |
| GET | `/download-all-reports` | `download_all_reports()` | Download all reports as Excel |

### Camera Routes
| Method | Route | Function | Description |
|---|---|---|---|
| GET | `/video_feed` | `video_feed()` | MJPEG webcam stream |
| GET | `/init_camera` | `init_camera()` | Initialize camera |
| GET | `/test_camera` | `test_camera()` | Test camera (returns JPEG frame) |
| GET | `/camera_debug` | `camera_debug()` | Debug camera status JSON |

### Admin Routes
| Method | Route | Function | Description |
|---|---|---|---|
| GET | `/admin` | `admin_panel()` | Admin user list |
| GET | `/admin/dashboard` | `admin_dashboard()` | Paginated user list with search |
| POST | `/admin/restrict/<id>` | `restrict_user()` | Ban a user with reason |
| POST | `/admin/unrestrict/<id>` | `unrestrict_user()` | Unban a user |
| GET | `/admin/user_activity/<id>` | `view_user_activity()` | User activity log |
| GET | `/admin/analytics` | `admin_analytics()` | Platform-wide analytics |
| GET | `/admin/settings` | `admin_settings()` | Admin settings |

### API Endpoints (JSON)
| Method | Route | Function | Description |
|---|---|---|---|
| POST | `/api/next_question` | `next_question()` | Get next AI interview question (legacy) |
| POST | `/api/analyze_answer` | `analyze_answer()` | Get AI feedback on an answer |
| POST | `/api/interview/next_question` | `interview_next_question()` | Conversational question flow (v2) |
| POST | `/api/interview/end` | `interview_end()` | End interview, generate report, save to DB |
| GET | `/api/analytics-data` | `get_analytics_data()` | JSON analytics for charts |
| POST | `/api/prepare/chat` | `prepare_chat()` | PraYas chatbot API |
| POST | `/api/chatbot` | `PraYas_chatbot()` | Chatbot API (alternate endpoint) |
| GET | `/api/prepare/history` | `get_chat_history()` | All chat sessions for user |
| GET | `/api/prepare/history/<id>` | `get_chat_history_by_id()` | Specific chat session |
| POST | `/api/prepare/start-interview` | `start_interview()` | Start mock interview in prep mode |
| POST | `/api/quiz` | `get_quiz()` | Generate 10 MCQs on a topic |
| POST | `/api/submit_quiz` | `submit_quiz()` | Submit quiz answers, get results |
| POST | `/api/execute-code` | `execute_code()` | Execute code in sandbox environment |
| GET | `/api/supported-languages` | `get_supported_languages()` | List supported coding languages |
| POST | `/api/ask-ai` | `ask_ai()` | Ask Gemini a quick question |
| POST | `/api/upload-audio` | `upload_audio_chunk()` | Upload audio chunk from interview |

---

## 8. AI Functions & Prompts

All AI calls go through **Google Gemini 2.5 Flash** (`google-generativeai==0.8.0`).  
Model is initialized once at app start:
```python
api_key = os.environ.get("GEMINI_API_KEY")
genai.configure(api_key=api_key)
model_name = os.getenv('GEMINI_MODEL', 'gemini-2.5-flash')
model = genai.GenerativeModel(model_name)
```

---

### Function 1: `get_ai_question()`
**Called by:** `/api/next_question`, `/api/interview/next_question`, `/api/prepare/start-interview`  
**Parameters:** `domain, company, role, skills, interview_type, difficulty, language, experience, conversation_context`

**Prompt logic:**
- For DSA/Coding rounds → asks code implementation question with 2 sample test cases
- For technical rounds → problem-solving and design questions
- For HR/behavioral → soft skill, situation-based questions, NO code
- Passes full conversation context so AI doesn't repeat questions
- Entire interview can be conducted in any specified language

---

### Function 2: `analyze_answer_with_ai()`
**Called by:** `/api/analyze_answer`  
**Purpose:** Real-time per-answer feedback during interview

**Prompt:** "As an expert interview coach for a `{role}` in `{domain}`, critique this answer for question `{question}`: `{answer}`. Provide 2-3 sentences of concise feedback in `{language}`."

---

### Function 3: `generate_comprehensive_feedback()`
**Called by:** `/api/interview/end`  
**Purpose:** Generate final comprehensive JSON report after interview ends

**Returns JSON with keys:**
- `overall_score` (0–100)
- `technical_accuracy` (0–100)
- `communication_score` (0–10)
- `overall_summary`
- `soft_skills_feedback`
- `demeanor_feedback` (generated from camera gesture tips collected during interview)
- `strengths` (array)
- `improvement_areas` (array)
- `question_breakdown` (array of question/answer/feedback objects)

---

### Function 4: `ask_PraYas_bot()`
**Called by:** `/api/prepare/chat`, `/api/chatbot`  
**Purpose:** PraYas is the AI coaching assistant

**System persona:** "You are PraYas, an expert AI interview coach. Your response should be helpful, concise, and encouraging. Use markdown formatting for lists and bold key terms."

Maintains conversation history passed from frontend for contextual responses.

---

### Function 5: `generate_quiz_questions()`
**Called by:** `/api/quiz`  
**Purpose:** Generate 10 MCQs on any topic

**Output format:**
```json
[
  {
    "question": "What is...",
    "options": ["A option", "B option", "C option", "D option"],
    "answer": "B"
  }
]
```

---

### Function 6: `evaluate_quiz()`
**Called by:** `/api/submit_quiz`  
**Purpose:** Grade quiz, generate AI explanation for each question, give overall feedback

**Steps:**
1. Calculate score (correct_count / total * 100)
2. For each question: call Gemini to explain why the correct answer is correct (2-3 sentences)
3. Call Gemini for overall encouraging performance summary

**Returns:**
```json
{
  "score": 70,
  "correct_count": 7,
  "total_questions": 10,
  "feedback": "Great job! Focus on...",
  "results": [
    {
      "question": "...",
      "options": [...],
      "user_answer": "A",
      "correct_answer": "B",
      "is_correct": false,
      "explanation": "The correct answer is B because..."
    }
  ]
}
```

---

## 9. Complete Application Flows

### 9.1 Authentication Flow

```
[REGISTRATION]
User visits /register
  → Fills: Name, Email, Password, Role (student/interviewer)
  → Validation: email regex, password length, unique email check
  → If 1st user ever → role = 'admin'
  → Password hashed with pbkdf2:sha256
  → User + Profile records created in DB
  → 6-digit OTP generated (random.randint)
  → OTP stored in DB (expires in 10 min)
  → OTP emailed via Gmail SMTP
  → session['otp_email'] + session['otp_user_id'] set
  → Redirect to /verify_otp

/verify_otp (GET)
  → Shows form with user's email pre-filled

/verify_otp (POST)
  → Gets latest unverified OTP for user
  → Checks is_expired() — blocks if expired
  → Checks otp_code match — blocks if wrong
  → Marks OTP as verified
  → login_user(user)
  → Redirect to /dashboard

──────────────────────────────

[LOGIN — Email/Password]
User visits /login
  → Email + Password submitted
  → Checks if account exists
  → Checks if restricted → blocks with message
  → Checks if password is null (Google user) → suggests Google login
  → check_password_hash() → login if correct
  → login_user(user, remember=True)
  → Redirect to /dashboard

──────────────────────────────

[LOGIN — OTP]
User enters email on login page → clicks "Login with OTP"
  → POST /send-otp
  → Finds user by email
  → Checks restriction
  → Generates OTP, saves to DB, emails it
  → session['otp_email'] + session['otp_user_id'] set
  → Redirect to /verify_otp

──────────────────────────────

[LOGIN — Google OAuth]
User clicks "Continue with Google"
  → GET /google-login
  → Reads GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET from env
  → Creates OAuth Flow with scopes: profile, email, openid
  → Redirects to Google consent screen
  
Google returns to /google-callback
  → Fetches token from Google
  → Verifies id_token against GOOGLE_CLIENT_ID
  → Extracts email + name from token
  → Checks restriction
  → If user doesn't exist → creates User + Profile (no password set)
  → login_user()
  → Saves "Google Login" to UserActivity
  → Redirect to /dashboard

──────────────────────────────

[LOGOUT]
GET /logout
  → Saves "Logout" to UserActivity
  → logout_user()
  → Redirect to /

──────────────────────────────

[BEFORE EVERY REQUEST]
@app.before_request → current_user.last_seen = utcnow() (for online status)
```

---

### 9.2 Interview Flow (Core Feature)

```
STEP 1: Setup — GET /setup
  → User fills form:
      Role: "Software Engineer"
      Company: "Google"
      Domain: "Python / System Design / DSA..."
      Interview Type: "AI Interview / HR / Coding Round / DSA..."
      Difficulty: Easy / Medium / Hard
      Experience: Fresher / 1-2 yrs / 3-5 yrs / 5+ yrs
      Language: English / Hindi / Marathi...
      Resume: (optional PDF upload)
  → PDF upload → PyPDF2 extracts text → first 5000 chars stored as resume_text
  → All details saved to session['interview_details']
  → POST → redirect to /interview

STEP 2: Interview Room — GET /interview
  → Reads session['interview_details']
  → If no details → redirect to /setup
  → Generates unique interview_session_id (UUID) → stored in session
  → session['interview_history'] = [] initialized
  → Renders interview_room.html with all config params

  On page load (JavaScript — interview.js):
    → Requests /init_camera → camera initialized (cv2.VideoCapture(0))
    → <img src="/video_feed"> → starts MJPEG stream
    → Webcam frames analyzed by MediaPipe FaceMesh:
        - 468 landmarks detected per face
        - Nose tip (landmark 1): if x < 0.3 or x > 0.7 → "Look at camera"
        - Nose tip: if y < 0.3 or y > 0.7 → "Keep head centered"
        - Mouth corners (61, 291) vs face width (234, 454) ratio > 0.5 → "Happy"
        - No face detected → "Ensure face is visible"
        - Tips overlaid on frame as yellow text
        - Tips collected in session['gesture_tips']
    → JS calls POST /api/interview/next_question with context="INTRODUCTION"
    → AI introduces itself and asks first question
    → Question displayed as text + read aloud via Web Speech API (TTS)

  User answers:
    → Clicks mic button → Web Speech API SpeechRecognition captures voice
    → Transcript fills text box
    → OR user types directly
    → Clicks "Submit Answer"
    → JS sends answer + full context to POST /api/interview/next_question
    → Answer saved to session['conversation_history']
    → AI generates next question based on previous conversation
    → New question displayed + read aloud

  After 5 questions answered:
    → Backend returns {"done": True}
    → JS calls POST /api/interview/end

STEP 3: End Interview — POST /api/interview/end
  → Reads session['conversation_history'] + session['interview_details'] + session['gesture_tips']
  → Pairs messages: interviewer questions ↔ user answers
  → Calls generate_comprehensive_feedback(history, difficulty, language, gesture_tips)
  → Gemini returns JSON report (score, summary, strengths, improvements, Q&A breakdown, demeanor)
  → New Interview record created in DB with report_json
  → session['last_interview_id'] = new_interview.id
  → Session data cleared: conversation_history, interview_details, gesture_tips
  → Returns redirect URL to /feedback

Audio Recording (parallel):
  → MediaRecorder API records audio in 15-second chunks
  → Each chunk uploaded via POST /api/upload-audio
  → Saved to uploads/audio/<session_id>/chunk_*.webm
```

---

### 9.3 Feedback & Report Flow

```
GET /feedback
  → Pops session['last_interview_id']
  → If no ID → redirect to /dashboard
  → Fetches Interview from DB
  → Checks interview.user_id == current_user.id
  → Parses report_json
  → Renders feedback.html with full report data

GET /report/<interview_id>
  → Same as /feedback but for any past interview by ID

GET /download-report/<interview_id>
  → Checks authorization
  → Generates Excel (.xlsx) with:
      Sheet 1: Summary (Role, Company, Domain, Score, etc.)
      Sheet 2: Detailed Feedback (per-question)
      Sheet 3: Areas for Improvement
  → Returns as file download

GET /download-all-reports
  → Generates single Excel with "All Interviews" sheet
  → Columns: Date, Role, Company, Domain, Difficulty, Experience, Language, Scores
```

---

### 9.4 Analytics Flow

```
GET /analytics (User's own analytics)
  → Fetches all Interview records for current_user ordered by date ASC

  Calculations:
    - total_interviews: len of all interviews
    - scores[]: overall_score from each report_json
    - dates[]: formatted date for each interview
    - domain_counts{}: count interviews per domain
    - all_strengths[]: aggregate strengths from all reports
    - all_weaknesses[]: aggregate improvement areas

  Analysis:
    - average_score: mean of all scores
    - progress_delta: avg of last 3 scores vs avg of earlier scores
    - top_strengths: Counter().most_common(3) on all collected strengths
    - top_improvements: Counter().most_common(3) on all weaknesses
    - recommendations: personalized tips based on weak areas

  Template receives:
    interview_trend{date: score} → Line chart (Chart.js)
    domain_stats{domain: count} → Doughnut chart
    strengths[], improvement_areas[], recommendations[]

GET /api/analytics-data (JSON — used by Chart.js)
  → Returns:
    performance_over_time: last 10 interviews [{id, date, score, role, company, domain}]
    domain_performance: [{domain, avg_score, count}]
    difficulty_distribution: [{difficulty, count}]
    recent_activity: interviews in last 30 days count
    total_interviews, avg_score, best_domain, improvement_rate

GET /admin/analytics (Admin — platform-wide)
  → total_users: User.query.count()
  → total_interviews: Interview.query.count()
  → daily_interviews: last 7 days grouped by date
  → domain_stats: interview count per domain
```

---

### 9.5 PraYas Chatbot Flow

```
GET /prepare → renders prepare.html
GET /chatbot → renders chatbot.html (floating UI)

On page load (prepare.js):
  → GET /api/prepare/history → loads list of past chat sessions
  → User can click any session to restore conversation

Chat Flow:
  User types message → Submit
    → POST /api/prepare/chat with {message, history: [...], interview_params: optional}
    → If interview_params present → AI asks interview questions (mock mode)
    → If no interview_params → standard coaching chat
    → ask_PraYas_bot(message, history) called
    → Gemini responds as "PraYas — expert AI interview coach"
    → Full conversation (history + new exchange) saved to ChatHistory DB table
    → Response returned to frontend

POST /api/chatbot → same logic (alternate endpoint for floating chatbot)
```

---

### 9.6 Quiz Flow

```
GET /quiz → renders quiz.html

User enters topic (e.g., "Data Structures") → clicks Generate
  → POST /api/quiz {topic: "Data Structures"}
  → generate_quiz_questions(topic) called
  → Gemini returns 10 MCQ JSON array
  → Session['quiz_questions'] = questions (stored server-side)
  → Questions returned to frontend → rendered as interactive quiz UI

User answers all 10 → clicks Submit
  → POST /api/submit_quiz {answers: {"0": "B", "1": "A", ...}}
  → Validates: all 10 questions answered
  → evaluate_quiz(questions, user_answers) called:
      1. Score calculated: (correct/10)*100
      2. For each question → Gemini explains why correct answer is right
      3. Gemini gives encouragement + improvement focus
  → session['quiz_questions'] cleared
  → Result JSON returned → quiz_results UI rendered

Result shows:
  - Score percentage + correct count
  - Overall AI feedback paragraph
  - Per-question: your answer vs correct answer, explanation
```

---

### 9.7 Human Interview Scheduling Flow

```
GET /schedule
  → available_slots = Schedule.query.filter_by(status='available')
  → my_slots = Schedule.query.filter(interviewer_id or student_id == current_user.id)
  → Renders schedule.html with both lists

Interviewer Posts Slot — POST /schedule
  → role must be 'interviewer'
  → Parses slot datetime from form
  → Creates Schedule(interviewer_id=current_user.id, slot=datetime, status='available')
  → Saved to DB

Student Books Slot — GET /book/<slot_id>
  → Fetches Schedule by ID
  → Checks: status == 'available' AND interviewer_id != current_user.id
  → Sets: slot.student_id = current_user.id, slot.status = 'booked'
  → Committed to DB
  → Flash confirmation with date/time
```

---

### 9.8 Admin Flow

```
GET /admin or /admin/dashboard
  → admin_required decorator checks email == 'yashlawankar@gmail.com'
  → Paginated user list (10 per page)
  → Search by name or email (ILIKE query)
  → For each user: shows login count from UserActivity table
  → Shows online_count (last_seen within 5 minutes)

POST /admin/restrict/<user_id>
  → Cannot restrict 'yashlawankar@gmail.com'
  → Reason required
  → Deactivates existing restrictions first
  → Creates new UserRestriction record
  → Restricted user blocked at next login attempt

POST /admin/unrestrict/<user_id>
  → Sets all UserRestriction.is_active = False for that user

GET /admin/user_activity/<user_id>
  → Paginated list of UserActivity records for that user (15 per page)
  → Shows: action, IP address, timestamp

GET /admin/analytics
  → total_users, total_interviews
  → daily_interviews last 7 days (chart data)
  → domain_stats (popularity)
```

---

## 10. Live Camera & Face Analysis

**Tech:** OpenCV (cv2) + MediaPipe FaceMesh  
**Stream type:** MJPEG (multipart/x-mixed-replace) over HTTP  

**Camera Initialization:**
```python
camera = cv2.VideoCapture(0)    # Camera index 0 (tries 1 if 0 fails)
camera.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
camera.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
camera.set(cv2.CAP_PROP_FPS, 30)
camera.set(cv2.CAP_PROP_BUFFERSIZE, 1)
```

**Frame Pipeline:**
1. `camera.read()` → BGR frame
2. `cv2.resize(frame, (640, 480))`
3. `cvtColor(BGR → RGB)` → passed to MediaPipe
4. `face_mesh.process(rgb_frame)` → returns 468 landmarks
5. Analysis:
   - `landmark[1]` (nose tip) → head direction
   - `landmark[61, 291, 234, 454]` → smile ratio
6. Tips overlaid via `cv2.putText()` in yellow
7. Emotion label overlaid (green for Happy, gray for Neutral)
8. Frame encoded as JPEG (quality=80) → streamed as bytes

**Fallback:** If MediaPipe not available → "Basic Mode — No Face Analysis"  
**No camera:** Shows placeholder frame with gradient + camera icon + error text

**Tip Collection:** Tips stored in `session['gesture_tips']` → passed to Gemini at interview end → included in demeanor_feedback

---

## 11. Code Execution Engine

For DSA/Coding interview rounds.

**Class:** `CodeExecutor`  
**Supported Languages:**

| Language | Command | Timeout | Flow |
|---|---|---|---|
| Python | `python` | 10s | Direct execution |
| JavaScript | `node` | 10s | Direct execution |
| Java | `javac` → `java` | 15s | Compile then run, filename must match class name |
| C++ | `g++ -o output file.cpp` → `./output` | 15s | Compile then run |
| C | `gcc -o output file.c` → `./output` | 15s | Compile then run |

**Execution Process:**
1. Create `tempfile.TemporaryDirectory()`
2. Write code to file (`code_<uuid>.<ext>`)
3. For Java: extract class name via regex to set correct filename
4. For compiled languages: compile first, check return code
5. Execute with `subprocess.run()` or `subprocess.Popen()` (for stdin input)
6. Timeout enforced (kills process if exceeded)
7. Returns `{success, error, output, execution_time}`

**Built-in Question Bank (2 problems):**
1. **Palindrome Check** — input one string, output `true`/`false`
2. **Factorial** — input N (0≤N≤12), output N!

Both have sample tests + hidden tests for evaluation.

**API Endpoint:** `POST /api/execute-code`
```json
Request: {"code": "...", "language": "python", "input": "racecar\n"}
Response: {"success": true, "output": "true\n", "execution_time": 0.045}
```

---

## 12. Frontend Assets

### CSS Files
| File | Size | Scope |
|---|---|---|
| `style.css` | 42 KB | Main app — dark neon aurora theme, all components |
| `auth.css` | 7 KB | Auth pages — split-screen layout, glass cards |
| `landing_style.css` | 81 KB | Landing page — full premium SaaS design |
| `admin_style.css` | 8 KB | Admin panel |
| `prepare.css` | 4 KB | Prepare/chatbot page |

**Design Theme:** Dark neon aurora — deep dark backgrounds, neon blue/purple accents, glassmorphism cards, gradient text, smooth animations

### JS Files
| File | Size | Responsibility |
|---|---|---|
| `interview.js` | 11 KB | Speech recognition, webcam init, question API calls, answer submission, audio recording |
| `analytics.js` | 19 KB | Chart.js rendering — line chart, doughnut, bar charts for analytics |
| `landing_script.js` | 53 KB | Landing page animations, scroll effects, live user counter polling |
| `prepare.js` | 9 KB | PraYas chatbot UI, chat history loading, message rendering |

### Third-party CDN Libraries (loaded in templates)
- **Chart.js** — analytics charts
- **Font Awesome** — icons
- Google Fonts (Inter/Outfit/Roboto)

---

## 13. Deployment & Environment

### Local Development
```bash
python app.py
# Runs on http://127.0.0.1:5000 (debug=True)
# SQLite DB auto-created at instance/site.db
```

### Production (Render.com)
```
Procfile: web: gunicorn app:app
runtime.txt: python-3.x
```

**Environment Variables required on Render:**
```
GEMINI_API_KEY=...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=yashlawankar@gmail.com
SMTP_PASSWORD=...
RENDER=true          ← triggers production Google OAuth redirect URI
SECRET_KEY=...
```

**Google OAuth Redirect URIs:**
- Local: `http://127.0.0.1:5000/google-callback`
- Production: `https://ai-mock-interview-qha3.onrender.com/google-callback`

### ngrok (For OAuth testing locally)
```
ngrok.exe http 5000
# Creates public URL → add to Google Cloud Console as authorized redirect URI
```

---

## 14. Security Model

| Concern | Implementation |
|---|---|
| **Password Storage** | `werkzeug.security.generate_password_hash(pwd, method='pbkdf2:sha256')` |
| **Password Verification** | `check_password_hash(stored_hash, input_password)` |
| **Session Security** | Flask `SECRET_KEY` encrypts session cookie |
| **Auth Guard** | `@login_required` on all protected routes |
| **Admin Guard** | `@admin_required` checks `current_user.email == 'yashlawankar@gmail.com'` |
| **File Upload Safety** | `werkzeug.utils.secure_filename()` sanitizes uploaded filenames |
| **OTP Expiry** | 6-digit OTP expires in 10 minutes, `is_expired()` checked on verify |
| **Google Token** | `id_token.verify_oauth2_token()` verifies authenticity of Google JWT |
| **Report Authorization** | `interview.user_id != current_user.id` check before showing any report |
| **Restriction Check** | `user.is_restricted` checked at both email login AND Google OAuth |
| **HTTPS** | Handled by Render.com in production |
| **SQL Injection** | SQLAlchemy ORM with parameterized queries (no raw SQL) |
| **Code Execution** | `tempfile.TemporaryDirectory()` (auto-cleaned), subprocess timeout, sandboxed |

---

## 15. ERD (Entity Relationship Diagram)

```
┌──────────────────────────────────┐
│              USER                │
│  id (PK)                         │
│  email (UNIQUE)                  │
│  password (nullable)             │
│  name                            │
│  role: student/interviewer/admin │
│  last_seen                       │
│  is_verified                     │
│  password_reset_token            │
│  password_reset_expiration       │
└───────────────┬──────────────────┘
                │
    ┌───────────┼─────────────────────────────────┐
    │           │           │           │          │
    ▼           ▼           ▼           ▼          ▼
┌────────┐ ┌────────────┐ ┌──────────┐ ┌────────────────┐ ┌──────────────┐
│PROFILE │ │ INTERVIEW  │ │ SCHEDULE │ │USERRESTRICTION │ │ CHATHISTORY  │
│id (PK) │ │id (PK)     │ │id (PK)   │ │id (PK)         │ │id (PK)       │
│skills  │ │role        │ │inter..id │ │user_id (FK)    │ │user_id (FK)  │
│resume  │ │company     │ │student_id│ │restricted_by   │ │conversation  │
│user_id │ │domain      │ │slot      │ │(FK→admin user) │ │timestamp     │
│(FK)    │ │difficulty  │ │status    │ │reason          │ └──────────────┘
└────────┘ │experience  │ │(FK×2)    │ │is_active       │
           │inter_type  │ └──────────┘ └────────────────┘
           │language    │
           │date_taken  │  ┌─────────────┐  ┌─────┐
           │report_json │  │USERACTIVITY │  │ OTP │
           │user_id(FK) │  │id (PK)      │  │id   │
           └────────────┘  │user_id (FK) │  │user_id (FK)│
                           │action       │  │otp_code    │
                           │ip_address   │  │created_at  │
                           │timestamp    │  │expires_at  │
                           └─────────────┘  │is_verified │
                                            └────────────┘
```

---

*Documentation generated: April 2026*  
*Total backend code: 2456 lines (app.py) + otp_model.py + extensions.py*  
*Total templates: 23 HTML files*  
*Total frontend: 4 JS files + 5 CSS files*  
*Database: 8 tables, SQLite local / PostgreSQL production*
