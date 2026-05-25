# PraYas – AI Mock Interview Platform: Project Details

## 1. Introduction
**PraYas** is a comprehensive, AI-powered Mock Interview Platform designed for students, freshers, and job seekers aiming to practice and perfect their technical and HR interviews. 

**Core Concept:** 
Users configure their interview parameters (role, company, domain, difficulty, etc.) and participate in a live, interactive mock interview session. The AI (powered by Google Gemini) asks contextually relevant questions, the user answers via text or voice, and the system evaluates the responses to generate a detailed, scored report with constructive feedback.

**Key Features:**
*   **Real-time Emotion & Posture Analysis:** Utilizes live webcam feed to track facial expressions and provide real-time demeanor tips.
*   **Dynamic AI Questioning:** Questions are customized based on the role, company, uploaded resume, and ongoing conversation context.
*   **Multilingual Support:** Interviews can be conducted in various languages.
*   **PraYas Chatbot:** An integrated AI assistant for interview preparation and coaching.
*   **Analytics Dashboard:** Visual representation of score trends, domain performance, and improvement rates.

## 2. Implementation Details
The project is structured as a full-stack web application with a robust AI backend.

### Tech Stack
*   **Backend:** Python 3.x, Flask, Flask-SQLAlchemy (ORM), Flask-Login (Session Management), Werkzeug.
*   **AI & Machine Learning:** `google-generativeai` (Gemini 2.5 Flash), `opencv-python` (Webcam capture), `mediapipe` (Face mesh detection).
*   **Frontend:** HTML5, Vanilla CSS, Vanilla JavaScript, Web Speech API (for Speech-to-Text and Text-to-Speech), Chart.js (for analytics).
*   **Database:** SQLite (local development) / PostgreSQL compatible, managed via SQLAlchemy with 8 interconnected tables (User, Profile, Interview, Schedule, etc.).
*   **File Handling:** PyPDF2 (Resume parsing), Pandas & Openpyxl (Excel report generation).
*   **Authentication:** OTP-based email verification (SMTP) and Google OAuth integration.

### File Structure Highlights
*   `app.py`: The core application file containing all routes, DB models, and AI helper functions.
*   `templates/` & `static/`: Contains 23 Jinja2 HTML templates and corresponding CSS/JS files.
*   `instance/site.db`: The SQLite database.

## 3. Algorithms & AI Models Used
The platform relies heavily on Generative AI and Computer Vision algorithms.

*   **Generative QA Algorithm (Gemini 2.5 Flash):**
    *   `get_ai_question()`: Dynamically generates the next question based on the user's domain, target company, difficulty, and the history of the current conversation to ensure natural flow and avoid repetition.
    *   `analyze_answer_with_ai()`: Provides real-time critique of user answers.
    *   `generate_comprehensive_feedback()`: Synthesizes the entire interview transcript to generate a structured JSON report scoring technical accuracy, communication, and soft skills.
*   **Facial Landmark Detection (MediaPipe FaceMesh):**
    *   Analyzes 468 facial landmark points per frame in real-time.
    *   Calculates spatial ratios (e.g., nose tip position for head centering, mouth corner ratios for smiling) to provide live gesture tips ("Look at camera", "Keep head centered").
*   **Speech Processing Algorithms:**
    *   Utilizes the browser's native **Web Speech API** for real-time transcription (Speech Recognition) and AI voice synthesis (Text-to-Speech).

## 4. Flowchart / System Workflow

**A. Interview Flow (Core System Loop)**
1.  **Setup Phase:** User inputs interview details and optionally uploads a resume (parsed via PyPDF2).
2.  **Initialization:** The interview room loads, initializing the webcam and MediaPipe script for facial analysis.
3.  **Q&A Loop (Repeats 5 times):**
    *   AI generates a context-aware question.
    *   System reads the question aloud (TTS) and displays the text.
    *   User responds via microphone (Speech-to-Text) or manual typing.
    *   Answer is submitted to the backend and added to the conversation context.
4.  **Completion:** After the final question, the full transcript and gesture logs are sent to the AI for final evaluation.

**B. Authentication Flow**
*   **Registration:** User signs up -> System generates a 6-digit OTP -> Emailed to user -> User verifies OTP -> Account created.
*   **Google OAuth:** User clicks Google Login -> Authenticated via Google APIs -> System extracts email/name -> Automatically logs user in.

## 5. Results & Output Generation
Upon completing an interview, the platform generates a comprehensive **Feedback Report**.

**Report Components (Stored as JSON & Visualized in UI):**
*   **Quantitative Scores:** Overall Score (0-100), Technical Accuracy (0-100), and Communication Score (0-10).
*   **Qualitative Feedback:** Overall summary, soft skills evaluation, and demeanor feedback (compiled from the real-time camera gesture tips).
*   **Actionable Insights:** Explicit lists of user *Strengths* and *Improvement Areas*.
*   **Detailed Breakdown:** A question-by-question review showing the exact question asked, the user's raw answer, and specific AI feedback on how to improve that specific response.
*   **Analytics Integration:** The results are instantly fed into the user's analytics dashboard, updating their progress charts and domain performance metrics. Users can also export these results to an Excel document.
