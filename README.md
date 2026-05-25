<div align="center">

# PraYas — AI Mock Interview Platform

**Practice smarter. Interview better.**

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.x-000000?style=for-the-badge&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![Google Gemini](https://img.shields.io/badge/Gemini-2.5_Flash-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
[![SQLite](https://img.shields.io/badge/SQLite-Database-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

PraYas is a full-stack, AI-powered mock interview platform built for students and job seekers. It conducts live, personalised interview sessions — generating smart questions from your resume, analysing your facial expressions and posture in real-time, and producing a detailed, scored feedback report when you are done.

</div>

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Directory Structure](#directory-structure)
- [Prerequisites](#prerequisites)
- [Local Setup](#local-setup)
- [Environment Variables](#environment-variables)
- [Database Schema](#database-schema)
- [Key Modules & Algorithms](#key-modules--algorithms)
- [Screenshots](#screenshots)
- [Contributing](#contributing)
- [License](#license)

---

## Features

| Feature | Description |
|---|---|
| 🤖 **AI Interview Engine** | Generates contextually relevant questions using Google Gemini 2.5 Flash, adapting to your role, company, difficulty, and resume. |
| 📹 **Real-time Emotion & Posture Analysis** | Analyses 468 facial landmark points per frame via MediaPipe FaceMesh to provide live demeanor tips. |
| 🎤 **Voice Interaction** | Speak your answers naturally using the browser's Web Speech API; the AI reads questions aloud via Text-to-Speech. |
| 📊 **Analytics Dashboard** | Tracks score trends, domain performance, and improvement rates across all your sessions with interactive Chart.js visualisations. |
| 📄 **PDF & Excel Reports** | Generates a comprehensive, scored feedback report after every interview, exportable to Excel. |
| 🌐 **Multilingual Support** | Interviews can be conducted in multiple languages. |
| 🔐 **Dual Authentication** | Secure login via OTP-based email verification (SMTP) and Google OAuth 2.0. |
| 🧠 **PraYas Chatbot** | An integrated AI assistant for interview coaching and preparation between sessions. |
| 📚 **Prep Materials & Quizzes** | Built-in quizzes and curated resources to warm up before your interview. |
| 🗓️ **Interview Scheduler** | Schedule future practice sessions directly from your dashboard. |

---

## Tech Stack

**Backend**
- Python 3.10+, Flask, Flask-SQLAlchemy, Flask-Login, Werkzeug, Gunicorn

**AI & Machine Learning**
- Google Generative AI (`gemini-2.5-flash`) — Question generation & answer analysis
- OpenCV (`opencv-python`) — Webcam capture
- MediaPipe — Real-time facial landmark detection

**Frontend**
- HTML5, Vanilla CSS, Vanilla JavaScript
- Web Speech API — Speech-to-Text & Text-to-Speech
- Chart.js — Analytics visualisations

**Database**
- SQLite (local development) / PostgreSQL-compatible via SQLAlchemy

**File Handling & Reporting**
- PyPDF2 — Resume parsing
- ReportLab — PDF generation
- Pandas + Openpyxl — Excel export

**Authentication**
- SMTP (OTP via email)
- Google OAuth 2.0 (`google-auth-oauthlib`)

---

## Directory Structure

```
AI-Interview-platform/
│
├── app.py                          # Core Flask application — all routes, DB models, AI helpers
├── extensions.py                   # Flask extension instances (db, login_manager, etc.)
├── init_db.py                      # One-time script to initialise the SQLite database
├── otp_model.py                    # OTP generation, hashing, and verification logic
│
├── requirements.txt                # Python package dependencies
├── runtime.txt                     # Python runtime version (for deployment platforms)
├── Procfile                        # Process file for Heroku / Render deployment
│
├── .env                            # 🔒 Secret config (git-ignored — see Environment Variables)
├── .gitignore                      # Files and directories excluded from version control
│
├── static/                         # Public static assets served by Flask
│   ├── css/
│   │   ├── style.css               # Main application stylesheet
│   │   ├── landing_style.css       # Landing page styles
│   │   ├── auth.css                # Login / registration styles
│   │   ├── admin_style.css         # Admin panel styles
│   │   └── prepare.css             # Preparation page styles
│   └── js/
│       ├── interview.js            # Interview room logic (speech, webcam, AI interaction)
│       ├── analytics.js            # Chart.js analytics dashboard
│       ├── landing_script.js       # Landing page animations and interactions
│       ├── prepare.js              # Preparation materials page logic
│       └── quiz.js                 # Quiz engine logic
│
├── templates/                      # Jinja2 HTML templates
│   ├── landing.html                # Public landing / marketing page
│   ├── index.html                  # Authenticated home page
│   ├── dashboard.html              # User dashboard (history, stats)
│   ├── interview_setup.html        # Interview configuration (role, domain, difficulty)
│   ├── interview_room.html         # Live interview interface (camera + AI Q&A)
│   ├── feedback.html               # Post-interview feedback & score breakdown
│   ├── analytics.html              # Analytics dashboard (charts & trends)
│   ├── prep_materials.html         # Curated preparation resources
│   ├── prepare.html                # Pre-interview preparation hub
│   ├── quiz.html                   # In-app quiz interface
│   ├── quiz_results.html           # Quiz score results
│   ├── schedule.html               # Interview scheduler
│   ├── chatbot.html                # PraYas AI chatbot interface
│   ├── profile.html                # User profile management
│   ├── settings.html               # Account settings
│   ├── login.html                  # Login page
│   ├── register.html               # Registration page
│   ├── verify_otp.html             # OTP verification page
│   ├── forgot_password.html        # Password recovery (step 1)
│   ├── reset_password.html         # Password recovery (step 2)
│   ├── admin.html                  # Admin panel (user management)
│   ├── admin_base.html             # Admin panel base layout
│   ├── user_activity.html          # Admin — individual user activity view
│   ├── about.html                  # About page
│   ├── contact.html                # Contact page
│   ├── pricing.html                # Pricing page
│   ├── privacy.html                # Privacy policy
│   └── terms.html                  # Terms of service
│
├── instance/
│   └── site.db                     # 🔒 SQLite database file (git-ignored)
│
├── uploads/                        # 🔒 User-uploaded resumes (git-ignored)
├── logos/                          # Brand logos and image assets
│
├── DATABASE_SCHEMA.md              # Full database schema documentation
├── ANALYTICS_README.md             # Analytics module documentation
├── Project_Details_Report.md       # Detailed project report (algorithms, flowcharts)
├── PraYas_Complete_Documentation.md# Full technical documentation
└── LICENSE                         # MIT License
```

---

## Prerequisites

Before you begin, make sure you have the following installed and ready:

- **Python 3.10+** — [Download](https://www.python.org/downloads/)
- **pip** — Comes bundled with Python
- **Git** — [Download](https://git-scm.com/)
- A **Google Cloud project** with the Generative Language API enabled — [Google AI Studio](https://aistudio.google.com/)
- A **Gmail account** with an App Password enabled (for OTP email delivery)
- *(Optional)* A Google Cloud OAuth 2.0 Client ID for Google Login

---

## Local Setup

Follow these steps to get the project running on your machine.

**1. Clone the repository**
```bash
git clone https://github.com/your-username/AI-Interview-platform.git
cd "AI-Interview-platform"
```

**2. Create and activate a virtual environment**
```bash
# Create the environment
python -m venv venv

# Activate on Windows
venv\Scripts\activate

# Activate on macOS / Linux
source venv/bin/activate
```

**3. Install dependencies**
```bash
pip install -r requirements.txt
```

**4. Configure environment variables**

Create a `.env` file in the project root. See the [Environment Variables](#environment-variables) section below for a full reference.

**5. (Optional) Set up Google OAuth**

Download your `client_secret.json` from the [Google Cloud Console](https://console.cloud.google.com/) (OAuth 2.0 Client ID) and place it in the project root. Without this file, only email/OTP login will be available.

**6. Initialise the database**
```bash
python init_db.py
```
This creates the `instance/site.db` SQLite file with all required tables.

**7. Run the development server**
```bash
python app.py
```

**8. Open in your browser**

Navigate to `http://localhost:5000` to start using PraYas.

---

## Environment Variables

Create a `.env` file in the project root with the following keys. This file is listed in `.gitignore` and must **never** be committed to version control.

```env
# Flask
SECRET_KEY=your_long_random_secret_key

# Google Generative AI (Gemini)
GEMINI_API_KEY=your_gemini_api_key

# Email / OTP (Gmail SMTP)
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USE_TLS=True
MAIL_USERNAME=your_email@gmail.com
MAIL_PASSWORD=your_gmail_app_password

# Application
FLASK_ENV=development
```

> **Note:** Generate a secure `SECRET_KEY` with `python -c "import secrets; print(secrets.token_hex(32))"`.
> For `MAIL_PASSWORD`, use a **Gmail App Password**, not your account password. Enable it under Google Account → Security → 2-Step Verification → App Passwords.

---

## Database Schema

The application uses SQLAlchemy to manage 8 interconnected database tables:

| Table | Purpose |
|---|---|
| `User` | Core user account (email, password hash, role) |
| `Profile` | Extended profile info (name, target role, experience) |
| `Interview` | Interview session records (config, transcript, score, feedback JSON) |
| `Schedule` | Scheduled future interview sessions |
| `OTP` | Temporary OTP records for email verification |
| `QuizAttempt` | Completed quiz attempts and scores |
| `ChatMessage` | Chatbot conversation history |
| `AdminLog` | Admin action audit trail |

For the complete schema with column-level detail, see [`DATABASE_SCHEMA.md`](DATABASE_SCHEMA.md).

---

## Key Modules & Algorithms

### AI Question Generation (`get_ai_question`)
Constructs a structured prompt from the user's role, target company, difficulty level, resume text, and full conversation history. Sends this context to Gemini 2.5 Flash and returns the next interview question, ensuring natural conversational flow and no repeated questions.

### Answer Analysis (`analyze_answer_with_ai`)
Submits the user's answer alongside the original question and conversation context to Gemini. Returns structured feedback covering technical accuracy, communication quality, and specific improvement suggestions.

### Comprehensive Report Generation (`generate_comprehensive_feedback`)
After all questions are answered, synthesises the entire transcript into a scored JSON report with:
- Overall score (0–100)
- Technical accuracy score (0–100)
- Communication score (0–10)
- Identified strengths and improvement areas
- Question-by-question breakdown with targeted feedback

### Facial Landmark Analysis (MediaPipe FaceMesh)
Tracks 468 facial landmarks per video frame in real-time. Calculates spatial ratios to detect:
- **Eye contact** — nose-tip position relative to frame centre
- **Smile detection** — mouth corner distance ratios
- **Head posture** — face bounding box alignment

Live tips ("Centre your face", "Smile more naturally") are displayed as overlay prompts during the interview.

### Speech Processing
Uses the browser-native **Web Speech API** for zero-latency Speech-to-Text transcription and Text-to-Speech playback of AI-generated questions.

---

## Contributing

Contributions are welcome. To get started:

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/your-feature-name`
3. Commit your changes: `git commit -m 'Add: brief description of change'`
4. Push to your branch: `git push origin feature/your-feature-name`
5. Open a Pull Request against the `main` branch.

Please keep commits focused and write clear PR descriptions.

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

Built with ❤️ by **Yash** — *Keep practising, keep growing.*

</div>
