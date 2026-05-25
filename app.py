import os
import json
import PyPDF2
from flask import Flask, render_template, request, redirect, url_for, Response, jsonify, session, flash, send_file
from flask_sqlalchemy import SQLAlchemy
from extensions import db
from sqlalchemy import or_, func
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
import cv2
import google.generativeai as genai
from dotenv import load_dotenv
try:
    import mediapipe as mp
except ImportError:
    mp = None
    print("mediapipe not available on this environment.")
import time
from datetime import datetime, timedelta
from functools import wraps
import click
from flask.cli import with_appcontext
from google_auth_oauthlib.flow import Flow
import google.auth.transport.requests
from google.oauth2 import id_token
import requests
import numpy as np
import re
import pandas as pd
from collections import Counter
import io
import subprocess
import tempfile
import uuid
import signal
import threading
import queue
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import random
from otp_model import OTP


load_dotenv()

app = Flask(__name__)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-secret-key')
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///site.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['UPLOAD_FOLDER'] = 'uploads'
login_manager = LoginManager(app)
login_manager.login_view = 'login'
db.init_app(app)

# --- Google OAuth Configuration ---
os.environ["OAUTHLIB_INSECURE_TRANSPORT"] = "1" # For development only
CLIENT_SECRETS_FILE = "client_secret.json" # This will be created dynamically
SCOPES = ["https://www.googleapis.com/auth/userinfo.profile", "https://www.googleapis.com/auth/userinfo.email", "openid"]


# Redirect URI set करणे (local vs render)
if os.environ.get("RENDER"):   # Render वर env var ठेवायचा
    redirect_uri = "https://ai-mock-interview-qha3.onrender.com/google-callback"
else:
    redirect_uri = "http://127.0.0.1:5000/google-callback"
    
# --- Role-based Access Decorator ---
def admin_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if not current_user.is_authenticated or current_user.email != 'yashlawankar@gmail.com':
            flash('You do not have permission to access this page.', 'danger')
            return redirect(url_for('dashboard'))
        return f(*args, **kwargs)
    return decorated_function

# --- Database Models ---
class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=True) # Nullable for Google users
    name = db.Column(db.String(100), nullable=True)
    role = db.Column(db.String(20), nullable=False, default='student')
    last_seen = db.Column(db.DateTime, default=datetime.utcnow)
    is_verified = db.Column(db.Boolean, nullable=False, default=False)
    password_reset_token = db.Column(db.String(255), nullable=True)
    password_reset_expiration = db.Column(db.DateTime, nullable=True)
    interviews = db.relationship('Interview', backref='candidate', lazy=True)
    profile = db.relationship('Profile', backref='user', uselist=False)

    @property
    def is_restricted(self):
        return UserRestriction.query.filter_by(user_id=self.id, is_active=True).first() is not None

    @property
    def is_online(self):
        return self.last_seen is not None and \
               (datetime.utcnow() - self.last_seen) < timedelta(minutes=5)

class Profile(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    skills = db.Column(db.String(500), nullable=True)
    resume_filename = db.Column(db.String(100), nullable=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

class Interview(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    role = db.Column(db.String(100), nullable=False)
    company = db.Column(db.String(100), nullable=False)
    domain = db.Column(db.String(100), nullable=False)
    difficulty = db.Column(db.String(20), nullable=False, default='Medium')
    experience = db.Column(db.String(20), nullable=False, default='Fresher')
    interview_type = db.Column(db.String(50), nullable=False, default='AI Interview')
    language = db.Column(db.String(50), nullable=False, default='English')
    date_taken = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    report_json = db.Column(db.Text, nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

class Schedule(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    interviewer_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    student_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True)
    slot = db.Column(db.DateTime, nullable=False)
    status = db.Column(db.String(20), nullable=False, default='available') # available, booked
    interviewer = db.relationship('User', foreign_keys=[interviewer_id])
    student = db.relationship('User', foreign_keys=[student_id])

class UserRestriction(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    restricted_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    reason = db.Column(db.String(255), nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    is_active = db.Column(db.Boolean, default=True)

    user = db.relationship('User', foreign_keys=[user_id], backref='restrictions')
    restricter = db.relationship('User', foreign_keys=[restricted_by])

class ChatHistory(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    conversation = db.Column(db.Text, nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    user = db.relationship('User', backref='chat_history')

class UserActivity(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    action = db.Column(db.String(100), nullable=False)
    ip_address = db.Column(db.String(45))
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship('User', backref='activities')

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# Ensure tables exist (Flask>=3 removed before_first_request)
try:
    with app.app_context():
        db.create_all()
except Exception as e:
    print(f"DB create_all failed: {e}")

@app.before_request
def before_request_callback():
    if current_user.is_authenticated:
        current_user.last_seen = datetime.utcnow()
        db.session.commit()

# --- MediaPipe & AI Model Configuration ---
if mp:
    try:
        mp_face_mesh = mp.solutions.face_mesh
        face_mesh = mp_face_mesh.FaceMesh(min_detection_confidence=0.5, min_tracking_confidence=0.5)
    except Exception as e:
        print(f"MediaPipe initialization failed: {e}")
        mp_face_mesh = None
        face_mesh = None
else:
    mp_face_mesh = None
    face_mesh = None



model = None
try:
    api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY") or os.environ.get("GENAI_API_KEY")
    if not api_key:
        raise ValueError("GEMINI_API_KEY not found in environment or .env file.")
    genai.configure(api_key=api_key)
    model_name = os.getenv('GEMINI_MODEL', 'gemini-2.5-flash')
    model = genai.GenerativeModel(model_name)
except Exception as e:
    print(f"Error configuring Generative AI: {e}")


# --- AI Helper Functions ---
def get_ai_question(domain, company, role, skills, interview_type, difficulty, language, experience, conversation_context=""):
    if not model: return "Error: AI model is not configured."

    context_prompt = f"The conversation so far:\n{conversation_context}\nBased on this, " if conversation_context else ""
    skills_prompt = f"The candidate's skills are: {skills}." if skills else ""

    prompt = (
        f"You are an AI interviewer for the company '{company}'. Your task is to conduct a '{difficulty}' level interview for the role of '{role}' in the domain '{domain}'. "
        f"The candidate has '{experience}' experience. This is a '{interview_type}' round. {skills_prompt}\n"
        f"The interview must be conducted entirely in {language}.\n"
        f"{context_prompt}"
        "Guidelines:\n"
        "- For 'DSA' or 'Coding' rounds: Ask a **code implementation question**. Always include at least **2 sample test cases** with input and expected output.\n"
        "- For other technical rounds (e.g., system design, low-level design): Ask about **problem-solving, design approaches, and logic**. Only request code if coding is relevant.\n"
        "- For HR, behavioral, or general rounds: Ask **soft-skill, situation-based, or personality-fit questions**. Do NOT ask for code in these rounds.\n"
        "- Do not repeat questions.\n"
        "- Do NOT include any explanations, introductions, or comments. Just state the interview question clearly and concisely."
    )


    try:
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        print(f"Error generating AI question: {e}")
        return "Error: Could not generate a question from the AI. Please check your API key and billing status."

def analyze_answer_with_ai(domain, question, answer, role, language):
    if not model: return "Error: AI model is not configured."
    if not answer: return "It seems you didn't provide an answer."
    prompt = f"As an expert interview coach for a '{role}' in '{domain}', critique this answer for the question '{question}': '{answer}'. Provide 2-3 sentences of concise feedback in {language}."
    try:
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        return "I had an issue analyzing that response."

def generate_comprehensive_feedback(history, difficulty, language, gesture_tips):
    if not model: return {"error": "AI model not configured."}

    formatted_history = "\n".join([f"Q: {item['question']}\nA: {item['answer']}" for item in history])

    demeanor_prompt = ""
    if gesture_tips:
        tips_summary = ", ".join(set(gesture_tips)) # Use unique tips
        demeanor_prompt = f'The system detected the following physical demeanor issues during the interview: {tips_summary}. Please provide a summary and improvement tips for this in a new JSON key called "demeanor_feedback".'

    prompt = f'You are an expert interview coach reviewing a transcript from a "{difficulty}" level interview conducted in {language}. The transcript is:\n{formatted_history}\n\n{demeanor_prompt}\n\nProvide a comprehensive analysis in JSON format with keys: "overall_score" (integer 0-100), "technical_accuracy" (integer 0-100), "communication_score" (integer 0-10), "overall_summary", "soft_skills_feedback", "demeanor_feedback", "strengths" (array), "improvement_areas" (array), and "question_breakdown" (array of objects with "question", "answer", "feedback"). All text in the JSON response must be in {language}. Generate only the raw JSON.'

    try:
        response = model.generate_content(prompt)
        clean_json_string = response.text.strip().replace('```json', '').replace('```', '')
        return json.loads(clean_json_string)
    except Exception as e:
        return {"error": "Failed to generate the final feedback report."}

def ask_PraYas_bot(message, history):
    if not model: return "Error: AI model is not configured."
    if not message: return "Please provide a message."

    history_prompt = ""
    if history:
        history_prompt = "Conversation History:\n" + "\n".join([f"{item['sender']}: {item['text']}" for item in history])


    prompt = f"""You are PraYas, an expert AI interview coach. A user is asking for help with interview preparation. 
    Your response should be helpful, concise, and encouraging. Use markdown for formatting if it improves readability (e.g., for lists, bolding key terms).
    
    Previous conversation:
    {''.join([f'{h["sender"]}: {h["text"]}\n' for h in history])}
    
    User's message: {message}
    
    PraYas:"""

    try:
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        print(f"Error from PraYas bot: {e}")
        return "Sorry, I'm having a little trouble thinking right now. Please try again in a moment."

def generate_quiz_questions(topic):
    if not model: return {"error": "AI model is not configured."}
    prompt = f"""
    Generate a 5-question multiple-choice quiz on the topic of '{topic}'.
    The questions should cover a range of difficulties.
    For each question, provide 4 options (A, B, C, D).
    The output must be a valid JSON array. Each object in the array should have the following keys: "question", "options" (an array of 4 strings), "answer" (the correct option letter, e.g., "A"), and "explanation" (a brief 1-2 sentence explanation of why the answer is correct).
    Example format:
    [
      {{
        "question": "What is a class in Python?",
        "options": ["A function", "A blueprint for creating objects", "A type of variable", "A module"],
        "answer": "B",
        "explanation": "A class in Python serves as a blueprint for creating objects, defining properties and behaviors that those objects will have."
      }}
    ]
    Generate only the raw JSON array.
    """
    try:
        response = model.generate_content(prompt)
        # Use regex to find the JSON array, making it more robust
        json_match = re.search(r'\[.*\]', response.text, re.DOTALL)
        if json_match:
            clean_json_string = json_match.group(0)
            return json.loads(clean_json_string)
        else:
            raise ValueError("No valid JSON array found in the AI response.")
    except Exception as e:
        print(f"Error generating quiz questions: {e}")
        return {"error": f"Failed to generate quiz questions. Details: {e}"}

def evaluate_quiz(questions, user_answers):
    if not model: return {"error": "AI model is not configured."}
    if not questions or not user_answers:
        return {"error": "Missing questions or answers for evaluation."}

    # First, calculate the score internally
    correct_count = 0
    results_breakdown = []
    for i, question_data in enumerate(questions):
        user_answer_option = user_answers.get(str(i))
        correct_answer_option = question_data.get('answer')
        is_correct = user_answer_option == correct_answer_option
        if is_correct:
            correct_count += 1
            
        # Get the actual answer text instead of just the option letter
        options = question_data.get('options', [])
        user_answer_text = ""
        correct_answer_text = ""
        
        if user_answer_option and len(options) >= 4:
            option_index = ord(user_answer_option) - ord('A')
            if 0 <= option_index < len(options):
                user_answer_text = options[option_index]
        
        if correct_answer_option and len(options) >= 4:
            option_index = ord(correct_answer_option) - ord('A')
            if 0 <= option_index < len(options):
                correct_answer_text = options[option_index]
        
        results_breakdown.append({
            "question": question_data.get('question'),
            "options": options,
            "user_answer": user_answer_option,
            "user_answer_text": user_answer_text,
            "correct_answer": correct_answer_option,
            "correct_answer_text": correct_answer_text,
            "is_correct": is_correct,
            "explanation": question_data.get('explanation', 'No explanation provided.')
        })

 

    score = (correct_count / len(questions)) * 100 if questions else 0



    # Now, get some personalized feedback from the AI
    prompt = f"""
    A user has completed a quiz. They scored {correct_count} out of {len(questions)}.
    The user's answers were: {json.dumps(user_answers)}
    The correct answers were: {json.dumps({str(i): q.get('answer') for i, q in enumerate(questions)})}

    Please provide a brief, encouraging summary (2-3 sentences) of their performance and one key area they should focus on for improvement based on the questions they got wrong.
    """
    try:
        response = model.generate_content(prompt)
        feedback = response.text.strip()
    except Exception as e:
        print(f"Error generating quiz feedback: {e}")
        feedback = "I had trouble generating detailed feedback, but great job completing the quiz!"

    return {
        "score": round(score),
        "correct_count": correct_count,
        "total_questions": len(questions),
        "feedback": feedback,
        "results": results_breakdown
    }

# --- Video Streaming & Face Analysis ---
camera = None
def analyze_face_and_gestures(frame):
    if face_mesh is None:
        return None, None
    
    try:
        frame.flags.setflags(write=False)
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = face_mesh.process(rgb_frame)
        frame.flags.setflags(write=True)

        tip = None
        emotion = "Neutral"

        if results.multi_face_landmarks:
            for face_landmarks in results.multi_face_landmarks:
                # Head orientation tips
                nose_tip = face_landmarks.landmark[1]
                if nose_tip.x < 0.3 or nose_tip.x > 0.7:
                    tip = "Look directly at the camera."
                elif nose_tip.y < 0.3 or nose_tip.y > 0.7:
                    tip = "Keep your head centered."

                # Smile detection using mouth-to-face width ratio
                # Mouth corners: 61 (left), 291 (right)
                # Face width proxy: 234 (left), 454 (right)
                left_mouth = face_landmarks.landmark[61]
                right_mouth = face_landmarks.landmark[291]
                left_face = face_landmarks.landmark[234]
                right_face = face_landmarks.landmark[454]

                mouth_width = ((left_mouth.x - right_mouth.x)**2 + (left_mouth.y - right_mouth.y)**2) ** 0.5
                face_width = ((left_face.x - right_face.x)**2 + (left_face.y - right_face.y)**2) ** 0.5

                if face_width > 0:
                    ratio = mouth_width / face_width
                    if ratio > 0.5:
                        emotion = "Happy"
        else:
            tip = "Ensure your face is well-lit and visible."

        if tip:
            if 'gesture_tips' in session:
                if not session['gesture_tips'] or session['gesture_tips'][-1] != tip:
                    session['gesture_tips'].append(tip)
                    session.modified = True
            tip = f"Tip: {tip}"
        
        return tip, emotion
    except Exception as e:
        print(f"Face analysis error: {e}")
        return None, None

def generate_frames():
    global camera
    
    print("Starting video stream generation...")
    
    # Check if camera is available
    if camera is None or not camera.isOpened():
        print("Error: Camera not available for streaming.")
        # Create a placeholder frame
        placeholder_frame = np.zeros((480, 640, 3), dtype=np.uint8)
        # Add gradient background
        for i in range(480):
            for j in range(640):
                placeholder_frame[i, j] = [int(50 + i/480 * 100), int(50 + j/640 * 100), int(100 + (i+j)/1100 * 100)]
        
        cv2.putText(placeholder_frame, "Camera Not Available", (120, 200), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)
        cv2.putText(placeholder_frame, "Please check camera permissions", (80, 240), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
        cv2.putText(placeholder_frame, "and ensure camera is connected", (90, 270), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
        
        # Add camera icon
        cv2.circle(placeholder_frame, (320, 120), 40, (255, 255, 255), 2)
        cv2.circle(placeholder_frame, (320, 120), 15, (255, 255, 255), -1)
        
        ret, buffer = cv2.imencode('.jpg', placeholder_frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
        frame_bytes = buffer.tobytes()
        
        while True:
            yield (b'--frame\r\nContent-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
            time.sleep(2)  # Update every 2 seconds for placeholder

    # Camera is available, stream frames
    print("Camera available, streaming frames...")
    frame_count = 0
    while True:
        try:
            success, frame = camera.read()
            if not success:
                print(f"Failed to read frame {frame_count} from camera")
                break

            frame_count += 1
            
            # Resize frame for better performance
            frame = cv2.resize(frame, (640, 480))
            
            # Analyze face and gestures
            tip, emotion = analyze_face_and_gestures(frame)
            if tip or emotion:
                # Add overlay area
                cv2.rectangle(frame, (5, 5), (420, 80), (0, 0, 0), -1)
                if tip:
                    cv2.putText(frame, tip, (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 255), 2)
                if emotion:
                    color = (0, 255, 0) if emotion == "Happy" else (200, 200, 200)
                    cv2.putText(frame, f"Emotion: {emotion}", (10, 60), cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)
            elif face_mesh is None:
                # Add basic mode indicator
                cv2.rectangle(frame, (5, 5), (300, 30), (0, 0, 0), -1)
                cv2.putText(frame, "Basic Mode - No Face Analysis", (10, 25), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)

            # Encode frame
            ret, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
            if ret:
                frame_bytes = buffer.tobytes()
                yield (b'--frame\r\nContent-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
            else:
                print(f"Failed to encode frame {frame_count}")
                break
                
        except Exception as e:
            print(f"Error in frame generation at frame {frame_count}: {e}")
            break

    print(f"Video stream ended after {frame_count} frames")

@app.route('/video_feed')
def video_feed():
    global camera
    # Ensure camera is initialized before starting stream
    if camera is None:
        try:
            print("Initializing camera for video feed...")
            camera = cv2.VideoCapture(0)
            if camera.isOpened():
                camera.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
                camera.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
                camera.set(cv2.CAP_PROP_FPS, 30)
                camera.set(cv2.CAP_PROP_BUFFERSIZE, 1)
                print("Camera initialized for video feed")
            else:
                print("Failed to initialize camera for video feed")
        except Exception as e:
            print(f"Error initializing camera for video feed: {e}")
    
    return Response(generate_frames(), mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route('/init_camera')
def init_camera():
    global camera
    try:
        if camera is None:
            print("Initializing camera from init_camera route...")
            camera = cv2.VideoCapture(0)
            if not camera.isOpened():
                print("Trying camera index 1...")
                camera = cv2.VideoCapture(1)
            
            if camera.isOpened():
                camera.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
                camera.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
                camera.set(cv2.CAP_PROP_FPS, 30)
                camera.set(cv2.CAP_PROP_BUFFERSIZE, 1)
                print("Camera initialized successfully from route")
                return jsonify({'success': True, 'message': 'Quiz submitted successfully!'})
            else:
                print("Failed to open camera from route")
                return jsonify({'status': 'error', 'message': 'Failed to open camera'})
        else:
            return jsonify({'status': 'success', 'message': 'Camera already initialized'})
    except Exception as e:
        print(f"Camera initialization error: {e}")
        return jsonify({'status': 'error', 'message': f'Camera initialization error: {str(e)}'})

@app.route('/test_camera')
def test_camera():
    """Test route to check if camera is working"""
    global camera
    try:
        if camera is None:
            camera = cv2.VideoCapture(0)
        
        if camera.isOpened():
            ret, frame = camera.read()
            if ret:
                # Convert frame to JPEG
                ret, buffer = cv2.imencode('.jpg', frame)
                if ret:
                    response = Response(buffer.tobytes(), mimetype='image/jpeg')
                    return response
                else:
                    return jsonify({'error': 'Failed to encode frame'})
            else:
                return jsonify({'error': 'Failed to read frame'})
        else:
            return jsonify({'error': 'Camera not opened'})
    except Exception as e:
        return jsonify({'error': f'Camera test error: {str(e)}'})

@app.route('/camera_debug')
def camera_debug():
    """Debug route to check camera status"""
    global camera
    debug_info = {
        'camera_initialized': camera is not None,
        'camera_opened': camera.isOpened() if camera else False,
        'opencv_version': cv2.__version__,
        'available_cameras': []
    }
    
    # Test different camera indices
    for i in range(3):
        try:
            test_cap = cv2.VideoCapture(i)
            if test_cap.isOpened():
                debug_info['available_cameras'].append(i)
                test_cap.release()
        except Exception as e:
            debug_info[f'camera_{i}_error'] = str(e)
    
    return jsonify(debug_info)

# --- Authentication Routes ---
@app.route('/')
def index():
    user_count = User.query.count()
    return render_template('landing.html', user_count=user_count)

@app.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    
    if request.method == 'POST':
        email = request.form.get('email', '').strip().lower()
        password = request.form.get('password', '')
        
        # Validation
        if not email or not password:
            flash('Please fill in all fields.', 'danger')
            return render_template('login.html')
        
        if not re.match(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$', email):
            flash('Please enter a valid email address.', 'danger')
            return render_template('login.html')
        
        # Check if user exists
        user = User.query.filter_by(email=email).first()

        if user and user.is_restricted:
            flash('Your account has been restricted. Please contact an administrator.', 'danger')
            return redirect(url_for('login'))
        
        if not user:
            flash('No account found with this email address. Please register first.', 'danger')
            return render_template('login.html')
        
        # Check if user has password (Google users might not have password)
        if not user.password:
            flash('This account was created with Google. Please use Google login.', 'danger')
            return render_template('login.html')
        
        # Verify password
        if check_password_hash(user.password, password):
            login_user(user, remember=True)
            flash(f'Welcome back, {user.name or user.email}!', 'success')
            return redirect(url_for('dashboard'))
        else:
            flash('Incorrect password. Please try again.', 'danger')
            return render_template('login.html')
    
    return render_template('login.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    
    if request.method == 'POST':
        name = request.form.get('name', '').strip()
        email = request.form.get('email', '').strip().lower()
        password = request.form.get('password', '')
        role = request.form.get('role', 'student')
        
        print(f"Registration attempt - Name: {name}, Email: {email}, Role: {role}")
        print(f"Form data received: {dict(request.form)}")
        
        # Validation
        if not name or not email or not password:
            flash('Please fill in all fields.', 'danger')
            return render_template('register.html')
        
        if len(name) < 2:
            flash('Name must be at least 2 characters long.', 'danger')
            return render_template('register.html')
        
        if not re.match(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$', email):
            flash('Please enter a valid email address.', 'danger')
            return render_template('register.html')
        
        if len(password) < 6:
            flash('Password must be at least 6 characters long.', 'danger')
            return render_template('register.html')
        
        # Check for strong password (optional but recommended)
        if not re.search(r'[A-Z]', password) or not re.search(r'[a-z]', password) or not re.search(r'\d', password):
            flash('Password should contain at least one uppercase letter, one lowercase letter, and one number.', 'warning')
        
        # Check if email already exists
        existing_user = User.query.filter_by(email=email).first()
        if existing_user:
            flash('An account with this email already exists. Please log in instead.', 'danger')
            return redirect(url_for('login'))
        
        # Determine user role
        if User.query.count() == 0:
            user_role = 'admin'
            flash('First user registered! You have been assigned admin privileges.', 'info')
        else:
            user_role = role if role in ['student', 'interviewer'] else 'student'
        
        try:
            # Create user
            hashed_password = generate_password_hash(password, method='pbkdf2:sha256')
            user = User(
                email=email, 
                password=hashed_password, 
                name=name, 
                role=user_role
            )
            db.session.add(user)
            db.session.flush()  # Flush to get user.id without committing
            
            # Create user profile
            profile = Profile(user_id=user.id)
            db.session.add(profile)
            db.session.commit()
            
            # Send OTP for quick login/verification
            try:
                otp_code = f"{random.randint(100000, 999999)}"
                otp_entry = OTP(user_id=user.id, otp_code=otp_code)
                db.session.add(otp_entry)
                db.session.commit()

                # Send OTP email
                _send_email(
                    to_email=email,
                    subject="Your PraYas OTP Code",
                    body=f"Hello {name or ''},\n\nYour OTP code is: {otp_code}. It will expire in 10 minutes.\n\nIf you didn't request this, please ignore this email.".strip()
                )
                session['otp_email'] = email
                session['otp_user_id'] = user.id
                flash(f'Account created! We sent an OTP to {email}.', 'success')
                return redirect(url_for('verify_otp'))
            except Exception as e:
                print(f"OTP send failed after registration: {e}")
                flash(f'Account created successfully! Welcome to PraYas, {name}!', 'success')
                return redirect(url_for('login'))
            
        except Exception as e:
            db.session.rollback()
            print(f"Registration error details: {str(e)}")
            print(f"Error type: {type(e).__name__}")
            import traceback
            traceback.print_exc()
            
            # Provide more specific error messages
            error_message = 'An error occurred while creating your account. Please try again.'
            if 'UNIQUE constraint failed' in str(e):
                error_message = 'An account with this email already exists. Please use a different email or try logging in.'
            elif 'NOT NULL constraint failed' in str(e):
                error_message = 'Please fill in all required fields.'
            
            flash(error_message, 'danger')
            return render_template('register.html')
    
    return render_template('register.html')



@app.route('/google-login')
def google_login():
    client_id = (os.getenv("GOOGLE_CLIENT_ID") or "").strip()
    client_secret = (os.getenv("GOOGLE_CLIENT_SECRET") or "").strip()
    client_config = None
    if not client_id or not client_secret:
        try:
            with open(CLIENT_SECRETS_FILE, 'r') as f:
                existing = json.load(f)
            client_id = (existing.get("web", {}).get("client_id") or "").strip()
            client_secret = (existing.get("web", {}).get("client_secret") or "").strip()
            client_config = existing
        except Exception:
            client_config = None
    if not client_id or not client_secret:
        flash('Google OAuth is not configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or provide a valid client_secret.json.', 'danger')
        return redirect(url_for('login'))

    if client_config is None:
        client_config = {
            "web": {
                "client_id": client_id,
                "client_secret": client_secret,
                "redirect_uris": [redirect_uri],
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token"
            }
        }
        with open(CLIENT_SECRETS_FILE, 'w') as f:
            json.dump(client_config, f)

    flow = Flow.from_client_secrets_file(
        CLIENT_SECRETS_FILE,
        scopes=SCOPES,
        redirect_uri=redirect_uri
    )
    authorization_url, state = flow.authorization_url(
        access_type='offline',
        include_granted_scopes='true'
    )
    session['state'] = state
    return redirect(authorization_url)

@app.route('/api/user-count')
def get_user_count():
    user_count = User.query.count()
    return jsonify({'count': user_count})

@app.route('/google-callback')
def google_callback():
    try:
        state = session.get('state')
        if not state:
            flash('Invalid state parameter. Please try logging in again.', 'danger')
            return redirect(url_for('login'))
        
        flow = Flow.from_client_secrets_file(
            CLIENT_SECRETS_FILE,
            scopes=SCOPES,
            state=state,
            redirect_uri=redirect_uri
        )
        flow.fetch_token(authorization_response=request.url)
        credentials = flow.credentials

        request_session = requests.session()
        token_request = google.auth.transport.requests.Request(session=request_session)

        aud = (os.getenv("GOOGLE_CLIENT_ID") or "").strip()
        if not aud:
            try:
                with open(CLIENT_SECRETS_FILE, 'r') as f:
                    existing = json.load(f)
                aud = (existing.get("web", {}).get("client_id") or "").strip()
            except Exception:
                aud = ""
        if not aud:
            flash('Google OAuth client ID missing for token verification. Please configure OAuth and try again.', 'danger')
            return redirect(url_for('login'))

        user_info = id_token.verify_oauth2_token(
            id_token=credentials.id_token,
            request=token_request,
            audience=aud
        )

        email = user_info.get('email', '').lower()
        name = user_info.get('name', '')
        
        if not email:
            flash('Could not retrieve email from Google. Please try again.', 'danger')
            return redirect(url_for('login'))

        user = User.query.filter_by(email=email).first()

        if user and user.is_restricted:
            flash('Your account has been restricted. Please contact an administrator.', 'danger')
            return redirect(url_for('login'))

        if not user:
            if User.query.count() == 0:
                user_role = 'admin'
                flash('First user registered! You have been assigned admin privileges.', 'info')
            else:
                user_role = 'student'
            
            try:
                user = User(email=email, name=name, role=user_role)
                db.session.add(user)
                db.session.commit()
                
                profile = Profile(user_id=user.id)
                db.session.add(profile)
                db.session.commit()
                
                flash(f'Welcome to PraYas PraYas, {name}!', 'success')
            except Exception as e:
                db.session.rollback()
                flash('An error occurred while creating your account. Please try again.', 'danger')
                print(f"Google registration error: {e}")
                return redirect(url_for('login'))
        else:
            flash(f'Welcome back, {user.name or user.email}!', 'success')

        login_user(user)
        activity = UserActivity(user_id=user.id, action='Google Login', ip_address=request.remote_addr)
        db.session.add(activity)
        db.session.commit()
        return redirect(url_for('dashboard'))
        
    except Exception as e:
        flash('An error occurred during Google login. Please try again.', 'danger')
        print(f"Google callback error: {e}")
        return redirect(url_for('login'))


@app.route('/logout')
@login_required
def logout():
    if current_user.is_authenticated:
        activity = UserActivity(user_id=current_user.id, action='Logout', ip_address=request.remote_addr)
        db.session.add(activity)
        db.session.commit()
    logout_user()
    flash('You have been logged out.', 'success')
    return redirect(url_for('index'))


# --- OTP Authentication Helpers & Routes ---
def _send_email(to_email: str, subject: str, body: str):
    smtp_server = os.getenv('SMTP_SERVER')
    smtp_port = int(os.getenv('SMTP_PORT', '587'))
    smtp_username = os.getenv('SMTP_USERNAME')
    smtp_password = os.getenv('SMTP_PASSWORD')

    # Normalize common formatting issues
    if smtp_password:
        smtp_password = smtp_password.replace(' ', '')

    if not (smtp_server and smtp_port and smtp_username and smtp_password):
        print("SMTP configuration missing. Skipping email send.")
        return False

    try:
        msg = MIMEMultipart()
        msg['From'] = smtp_username
        msg['To'] = to_email
        msg['Subject'] = subject
        msg.attach(MIMEText(body, 'plain'))

        with smtplib.SMTP(smtp_server, smtp_port) as server:
            server.starttls()
            server.login(smtp_username, smtp_password)
            server.sendmail(smtp_username, to_email, msg.as_string())
        return True
    except Exception as e:
        print(f"Error sending email: {e}")
        return False


@app.route('/send-otp', methods=['POST'])
def send_otp():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))

    email = request.form.get('email', '').strip().lower()
    if not email:
        flash('Please enter your email to receive OTP.', 'danger')
        return redirect(url_for('login'))

    user = User.query.filter_by(email=email).first()
    if not user:
        flash('No account found with this email address. Please register first.', 'danger')
        return redirect(url_for('register'))

    if user.is_restricted:
        flash('Your account has been restricted. Please contact an administrator.', 'danger')
        return redirect(url_for('login'))

    try:
        code = f"{random.randint(100000, 999999)}"
        otp_entry = OTP(user_id=user.id, otp_code=code)
        db.session.add(otp_entry)
        db.session.commit()

        _send_email(
            to_email=email,
            subject="Your PraYas OTP Code",
            body=f"Your OTP code is: {code}. It expires in 10 minutes."
        )
        session['otp_email'] = email
        session['otp_user_id'] = user.id
        flash(f'OTP sent to {email}.', 'success')
        return redirect(url_for('verify_otp'))
    except Exception as e:
        db.session.rollback()
        print(f"Error generating/sending OTP: {e}")
        flash('Could not send OTP. Please try again.', 'danger')
        return redirect(url_for('login'))


@app.route('/verify_otp', methods=['GET', 'POST'])
def verify_otp():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))

    email = session.get('otp_email')
    user_id = session.get('otp_user_id')

    if request.method == 'POST':
        code = request.form.get('otp', '').strip()
        if not (email and user_id and code):
            flash('Invalid request. Please request a new OTP.', 'danger')
            return redirect(url_for('login'))

        user = User.query.get(user_id)
        if not user:
            flash('User not found.', 'danger')
            return redirect(url_for('login'))

        otp_entry = OTP.query.filter_by(user_id=user.id, is_verified=False).order_by(OTP.created_at.desc()).first()
        if not otp_entry:
            flash('No OTP found. Please request a new one.', 'danger')
            return redirect(url_for('login'))

        if otp_entry.is_expired():
            flash('OTP has expired. Please request a new one.', 'danger')
            return redirect(url_for('login'))

        if otp_entry.otp_code != code:
            flash('Invalid OTP. Please try again.', 'danger')
            return render_template('verify_otp.html', email=email)

        # Mark OTP as verified and log the user in
        otp_entry.is_verified = True
        db.session.commit()
        login_user(user, remember=True)
        flash(f'Welcome, {user.name or user.email}!', 'success')
        return redirect(url_for('dashboard'))

    # GET request
    if not email:
        flash('Please request an OTP to continue.', 'info')
        return redirect(url_for('login'))
    return render_template('verify_otp.html', email=email)


@app.route('/resend_otp', methods=['POST'])
def resend_otp():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))

    email = session.get('otp_email')
    user_id = session.get('otp_user_id')
    if not (email and user_id):
        flash('Please request an OTP to continue.', 'info')
        return redirect(url_for('login'))

    user = User.query.get(user_id)
    if not user:
        flash('User not found.', 'danger')
        return redirect(url_for('login'))

    try:
        code = f"{random.randint(100000, 999999)}"
        otp_entry = OTP(user_id=user.id, otp_code=code)
        db.session.add(otp_entry)
        db.session.commit()

        _send_email(
            to_email=email,
            subject="Your PraYas OTP Code",
            body=f"Your OTP code is: {code}. It expires in 10 minutes."
        )
        flash(f'New OTP sent to {email}.', 'success')
        return redirect(url_for('verify_otp'))
    except Exception as e:
        db.session.rollback()
        print(f"Error resending OTP: {e}")
        flash('Could not resend OTP. Please try again.', 'danger')
        return redirect(url_for('login'))

@app.route('/forgot_password', methods=['GET', 'POST'])
def forgot_password():
    if request.method == 'POST':
        email = request.form.get('email')
        user = User.query.filter_by(email=email).first()
        if user:
            # Logic to generate and send a password reset token will be added here.
            flash('A password reset link has been sent to your email.', 'info')
            return redirect(url_for('login'))
        else:
            flash('Email address not found.', 'danger')
    return render_template('forgot_password.html')

# --- Admin Routes ---
@app.route('/admin/dashboard')
@login_required
@admin_required
def admin_dashboard():
    page = request.args.get('page', 1, type=int)
    search_query = request.args.get('search', '')

    if search_query:
        search_term = f"%{search_query}%"
        users_query = User.query.filter(
            or_(User.name.ilike(search_term), User.email.ilike(search_term))
        )
    else:
        users_query = User.query

    users_pagination = users_query.paginate(page=page, per_page=10)
    user_count = users_query.count()

    # Get login counts for the users on the current page
    user_ids = [user.id for user in users_pagination.items]
    login_counts = dict(db.session.query(
        UserActivity.user_id,
        func.count(UserActivity.id)
    ).filter(
        UserActivity.user_id.in_(user_ids),
        or_(UserActivity.action == 'Login', UserActivity.action == 'Google Login')
    ).group_by(UserActivity.user_id).all())

    return render_template('admin.html', users=users_pagination, user_count=user_count, search_query=search_query, login_counts=login_counts)


@app.route('/admin/restrict/<int:user_id>', methods=['POST'])
@login_required
@admin_required
def restrict_user(user_id):
    user_to_restrict = User.query.get_or_404(user_id)
    if user_to_restrict.email == 'yashlawankar@gmail.com':
        flash('You cannot restrict the main admin account.', 'danger')
        return redirect(url_for('admin_dashboard'))

    reason = request.form.get('reason')
    if not reason:
        flash('A reason is required to restrict a user.', 'warning')
        return redirect(url_for('admin_dashboard'))

    # Deactivate any existing restrictions first
    UserRestriction.query.filter_by(user_id=user_id, is_active=True).update({'is_active': False})

    new_restriction = UserRestriction(
        user_id=user_id,
        restricted_by=current_user.id,
        reason=reason
    )
    db.session.add(new_restriction)
    db.session.commit()
    flash(f'User {user_to_restrict.email} has been restricted.', 'success')
    return redirect(url_for('admin_dashboard'))


@app.route('/admin/unrestrict/<int:user_id>', methods=['POST'])
@login_required
@admin_required
def unrestrict_user(user_id):
    user_to_unrestrict = User.query.get_or_404(user_id)
    UserRestriction.query.filter_by(user_id=user_id, is_active=True).update({'is_active': False})
    db.session.commit()
    flash(f'User {user_to_unrestrict.email} has been unrestricted.', 'success')
    return redirect(url_for('admin_dashboard'))


@app.route('/admin/user_activity/<int:user_id>')
@login_required
@admin_required
def view_user_activity(user_id):
    user = User.query.get_or_404(user_id)
    page = request.args.get('page', 1, type=int)
    activities = UserActivity.query.filter_by(user_id=user.id).order_by(UserActivity.timestamp.desc()).paginate(page=page, per_page=15)
    return render_template('user_activity.html', user=user, activities=activities)


@app.route('/admin/analytics')
@login_required
@admin_required
def admin_analytics():
    # Calculate key metrics
    total_users = User.query.count()
    total_interviews = Interview.query.count()
    
    # Interviews over time (last 7 days)
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=7)
    
    daily_interviews = db.session.query(
        func.date(Interview.date_taken), 
        func.count(Interview.id)
    ).filter(
        Interview.date_taken >= start_date
    ).group_by(
        func.date(Interview.date_taken)
    ).all()
    
    # Convert to dictionary for easy template usage
    dates = [(start_date + timedelta(days=i)).strftime('%Y-%m-%d') for i in range(8)]
    interview_counts = {date: 0 for date in dates}
    for date_str, count in daily_interviews:
        if date_str in interview_counts:
            interview_counts[date_str] = count
            
    # Domain popularity
    domain_stats = db.session.query(
        Interview.domain,
        func.count(Interview.id)
    ).group_by(
        Interview.domain
    ).all()
    
    return render_template('analytics.html', 
                         total_users=total_users,
                         total_interviews=total_interviews,
                         interview_trend=interview_counts,
                         domain_stats=dict(domain_stats))


@app.route('/admin/settings')
@login_required
@admin_required
def admin_settings():
    return render_template('settings.html')


# --- CLI Commands ---
@click.command('init-db')
@with_appcontext
def init_db_command():
    """Clear existing data and create new tables."""
    db.create_all()
    click.echo('Initialized the database.')

app.cli.add_command(init_db_command)

# --- Main Application Routes ---
@app.route('/home')
@login_required
def home():
    return redirect(url_for('dashboard'))
    
@app.route('/dashboard')
@login_required
def dashboard():
    interviews = Interview.query.filter_by(user_id=current_user.id).order_by(Interview.date_taken.desc()).all()
    
    # Calculate recent interviews (last 30 days)
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    recent_interviews = [i for i in interviews if i.date_taken >= thirty_days_ago]
    
    # Last interview for "Continue" card
    last_interview = interviews[0] if interviews else None
    
    # Streak: count distinct calendar days with interviews
    interview_days = set(i.date_taken.date() for i in interviews)
    days_practiced = len(interview_days)
    
    # Weak areas from recent reports (top 2)
    weak_areas = []
    for interview in interviews[:10]:
        try:
            report = json.loads(interview.report_json)
            for area in report.get('improvement_areas', []):
                if isinstance(area, str):
                    weak_areas.append(area)
                elif isinstance(area, dict) and 'area' in area:
                    weak_areas.append(area['area'])
        except Exception:
            continue
    from collections import Counter
    top_weak = [item for item, _ in Counter(weak_areas).most_common(2)]
    
    return render_template('dashboard.html', 
                         interviews=interviews, 
                         recent_count=len(recent_interviews),
                         total_count=len(interviews),
                         last_interview=last_interview,
                         days_practiced=days_practiced,
                         weak_areas=top_weak)


@app.route('/profile', methods=['GET', 'POST'])
@login_required
def profile():
    profile = current_user.profile
    if not profile:
        profile = Profile(user_id=current_user.id)
        db.session.add(profile)
        db.session.commit()

    if request.method == 'POST':
        current_user.name = request.form['name']
        profile.skills = request.form['skills']

        if 'resume' in request.files:
            resume_file = request.files['resume']
            if resume_file.filename != '':
                filename = secure_filename(resume_file.filename)
                resume_file.save(os.path.join(app.config['UPLOAD_FOLDER'], filename))
                profile.resume_filename = filename

        db.session.commit()
        flash('Your profile has been updated!', 'success')
        return redirect(url_for('dashboard'))
    return render_template('profile.html')

@app.route('/schedule', methods=['GET', 'POST'])
@login_required
def schedule():
    if request.method == 'POST' and current_user.role == 'interviewer':
        slot_str = request.form['slot']
        slot_dt = datetime.strptime(slot_str, '%Y-%m-%dT%H:%M')
        new_slot = Schedule(interviewer_id=current_user.id, slot=slot_dt)
        db.session.add(new_slot)
        db.session.commit()
        flash('Your availability has been added!', 'success')
        return redirect(url_for('schedule'))

    available_slots = Schedule.query.filter_by(status='available').order_by(Schedule.slot.asc()).all()
    my_slots = Schedule.query.filter(
        ((Schedule.interviewer_id == current_user.id) | (Schedule.student_id == current_user.id))
    ).order_by(Schedule.slot.asc()).all()

    return render_template('schedule.html', available_slots=available_slots, my_slots=my_slots)


@app.route('/book/<int:slot_id>')
@login_required
def book_slot(slot_id):
    slot = Schedule.query.get_or_404(slot_id)
    if slot.status == 'available' and slot.interviewer_id != current_user.id:
        slot.student_id = current_user.id
        slot.status = 'booked'
        db.session.commit()
        flash(f'You have booked an interview for {slot.slot.strftime("%Y-%m-%d at %H:%M")}.', 'success')
    else:
        flash('This slot is not available or you cannot book your own slot.', 'danger')
    return redirect(url_for('schedule'))

@app.route('/admin')
@login_required
@admin_required
def admin_panel():
    page = request.args.get('page', 1, type=int)
    users = User.query.paginate(page=page, per_page=10)
    user_count = User.query.count()
    
    # Calculate online users (active in last 5 minutes)
    five_min_ago = datetime.utcnow() - timedelta(minutes=5)
    online_count = User.query.filter(User.last_seen >= five_min_ago).count()
    
    return render_template('admin.html', users=users, user_count=user_count, online_count=online_count)


@app.route('/prep')
@login_required
def prep_materials():
    return render_template('prep_materials.html')

import PyPDF2

@app.route('/setup', methods=['GET', 'POST'])
@login_required
def setup():
    if request.method == 'POST':
        # Handle Resume Upload
        resume_text = ""
        if 'resume' in request.files:
            file = request.files['resume']
            if file and file.filename != '':
                try:
                    pdf_reader = PyPDF2.PdfReader(file)
                    for page in pdf_reader.pages:
                        resume_text += page.extract_text() + "\n"
                except Exception as e:
                    print(f"Error reading resume: {e}")

        session['interview_details'] = {
            'name': request.form.get('name'),
            'role': request.form.get('role'),
            'company': request.form.get('company'),
            'domain': request.form.get('domain'),
            'interview_type': request.form.get('interview_type'),
            'difficulty': request.form.get('difficulty'),
            'language': request.form.get('language'),
            'experience': request.form.get('experience', 'Fresher'),
            'resume_text': resume_text[:5000] # Limit context size
        }
        return redirect(url_for('interview_room'))
    return render_template('interview_setup.html')

@app.route('/interview')
@login_required
def interview_room():
    details = session.get('interview_details')
    if not details:
        return redirect(url_for('setup'))
    
    # Ensure a stable session ID for associating recordings
    if not session.get('interview_session_id'):
        session['interview_session_id'] = str(uuid.uuid4())
    
    session['interview_history'] = []
    
    # Prepare details for template
    resume_text = details.get('resume_text', '')
    
    return render_template('interview_room.html', 
                         session_id=session.get('interview_session_id'), 
                         **details)

    return redirect(url_for('feedback'))

@app.route('/feedback')
@login_required
def feedback():
    interview_id = session.pop('last_interview_id', None)
    if not interview_id:
        return redirect(url_for('dashboard'))

    interview = Interview.query.get_or_404(interview_id)
    if interview.user_id != current_user.id:
        flash('You are not authorized to view this report.', 'danger')
        return redirect(url_for('dashboard'))

    report = json.loads(interview.report_json)
    return render_template('feedback.html', report=report)

@app.route('/report/<int:interview_id>')
@login_required
def view_report(interview_id):
    interview = Interview.query.get_or_404(interview_id)
    if interview.user_id != current_user.id:
        flash('You are not authorized to view this report.', 'danger')
        return redirect(url_for('dashboard'))

    report = json.loads(interview.report_json)
    return render_template('feedback.html', report=report)

# --- New Feature Routes ---
@app.route('/quiz')
@login_required
def quiz():
    return render_template('quiz.html')

@app.route('/prepare')
@login_required
def prepare():
    """Renders the interview preparation page."""
    activity = UserActivity(user_id=current_user.id, action='viewed preparation page', ip_address=request.remote_addr)
    db.session.add(activity)
    db.session.commit()
    return render_template('prepare.html')

@app.route('/chatbot')
@login_required
def chatbot():
    return render_template('chatbot.html')


# --- API Endpoints ---
@app.route('/api/next_question', methods=['POST'])
@login_required
def next_question():
    data = request.get_json()
    history = session.get('interview_history', [])
    context = "\n".join([f"Q: {item['question']}\nA: {item['answer']}" for item in history])
    is_coding = str(data.get('interview_type') or '').strip().lower() in {
        'coding round', 'coding interview', 'coding', 'dsa'
    }
    if is_coding:
        idx = int(session.get('coding_index') or 0)
        if idx >= len(CODE_QUESTIONS):
            return jsonify({'done': True, 'question': 'Coding section complete.'})
        q = CODE_QUESTIONS[idx]
        metadata = {
            'requires_editor': True,
            'allowed_responses': ['code', 'audio']
        }
        return jsonify({'question': q['text'], 'question_id': q['id'], 'metadata': metadata})
    else:
        new_question = get_ai_question(
            data.get('domain'),
            data.get('company'),
            data.get('role'),
            data.get('skills'),
            data.get('interview_type'),
            data.get('difficulty'),
            data.get('language'),
            data.get('experience'),
            conversation_context=context
        )
        metadata = {
            'requires_editor': False,
            'allowed_responses': ['text', 'audio', 'video']
        }
        return jsonify({'question': new_question, 'metadata': metadata})

@app.route('/api/analyze_answer', methods=['POST'])
@login_required
def analyze_answer():
    data = request.get_json()
    if 'interview_history' in session:
        history = session['interview_history']
        history.append({"question": data.get('question'), "answer": data.get('answer')})
        session['interview_history'] = history
        session.modified = True
    feedback = analyze_answer_with_ai(data.get('domain'), data.get('question'), data.get('answer'), data.get('role'), data.get('language'))
    return jsonify({'feedback': feedback})

@app.route('/api/prepare/history', methods=['GET'])
def get_chat_history():
    if not current_user.is_authenticated:
        return jsonify([])
    history = ChatHistory.query.filter_by(user_id=current_user.id).order_by(ChatHistory.timestamp.desc()).all()
    return jsonify([{'id': h.id, 'timestamp': h.timestamp.strftime('%Y-%m-%d %H:%M'), 'summary': json.loads(h.conversation)[0]['text']} for h in history if h.conversation and json.loads(h.conversation)])

@app.route('/api/prepare/history/<int:history_id>', methods=['GET'])
def get_chat_history_by_id(history_id):
    if not current_user.is_authenticated:
        return jsonify({'error': 'Unauthorized'}), 401
    history = ChatHistory.query.filter_by(id=history_id, user_id=current_user.id).first_or_404()
    return jsonify(json.loads(history.conversation))

@app.route('/api/prepare/start-interview', methods=['POST'])
def start_interview():
    data = request.json
    role = data.get('role')
    domain = data.get('domain')
    # Use the existing get_ai_question function
    question = get_ai_question(domain, company="N/A", role=role, skills="", interview_type="Mock Interview", difficulty="Medium", language="English", experience="Fresher")
    return jsonify({'question': question})

@app.route('/api/prepare/chat', methods=['POST'])
def prepare_chat():
    data = request.json
    message = data.get('message')
    history = data.get('history', [])

    if not message:
        return jsonify({'error': 'No message provided'}), 400

    interview_params = data.get('interview_params')

    if interview_params:
        # In interview mode, get the next question or provide feedback
        # For now, we'll just get another question as a placeholder
        ai_response = get_ai_question(interview_params.get('domain'), company="N/A", role=interview_params.get('role'), skills="", interview_type="Mock Interview", difficulty="Medium", language="English", experience="Fresher", conversation_context=history)
    else:
        # Standard chat mode
        ai_response = ask_PraYas_bot(message, history)

    # Save chat history only for logged-in users
    if current_user.is_authenticated:
        new_history = ChatHistory(
            user_id=current_user.id,
            conversation=json.dumps(history + [{'sender': 'User', 'text': message}, {'sender': 'PraYas', 'text': ai_response}])
        )
        db.session.add(new_history)
        db.session.commit()

    return jsonify({'response': ai_response})

@app.route('/api/chatbot', methods=['POST'])
@login_required
def PraYas_chatbot():
    data = request.get_json()
    user_message = data.get('message')
    history = data.get('history', [])
    response = ask_PraYas_bot(user_message, history)
    return jsonify({'response': response})

@app.route('/api/quiz', methods=['POST'])
@login_required
def get_quiz():
    data = request.get_json()
    topic = data.get('topic')
    questions = generate_quiz_questions(topic)
    if "error" in questions:
        return jsonify(questions), 500
    session['quiz_questions'] = questions # Store questions in session
    return jsonify(questions)


@app.route('/api/submit_quiz', methods=['POST'])
@login_required
def submit_quiz():
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No data received. Please try again."}), 400
            
        user_answers = data.get('answers')
        if not user_answers:
            return jsonify({"error": "No answers provided. Please make sure you have answered all questions."}), 400
            
        questions = session.get('quiz_questions') # Retrieve questions from session
        if not questions:
            return jsonify({"error": "Quiz session not found or expired. Please start a new quiz."}), 400
        
        # Validate that user has answered all questions
        expected_question_count = len(questions)
        answered_question_count = len(user_answers)
        
        if answered_question_count < expected_question_count:
            return jsonify({"error": f"Please answer all questions. You have answered {answered_question_count} out of {expected_question_count} questions."}), 400
        
        results = evaluate_quiz(questions, user_answers)
        session.pop('quiz_questions', None) # Clear quiz from session
        
        if "error" in results:
            return jsonify(results), 500
            
        return jsonify(results)
        
    except Exception as e:
        print(f"Error in submit_quiz: {e}")
        return jsonify({"error": "An unexpected error occurred while processing your quiz. Please try again."}), 500


# --- Proper Interview Q&A Route ---
@app.route('/api/interview/next_question', methods=['POST'])
@login_required
def interview_next_question():
    data = request.get_json()
    user_input = data.get('context', '') # User's answer or "INTRODUCTION"
    config = data.get('config', {})
    
    # Initialize or retrieve history
    if 'conversation_history' not in session or user_input == 'INTRODUCTION':
        session['conversation_history'] = []
    
    history = session['conversation_history']

    # If it's an answer (not intro), save it
    if user_input and user_input != 'INTRODUCTION':
        history.append({"role": "user", "content": user_input})
    
    # Construct context string for AI
    conversation_context = "\n".join([f"{msg['role'].title()}: {msg['content']}" for msg in history[-10:]]) # Limit context to last 10 turns
    
    # Generate Prompt/Question
    if user_input == 'INTRODUCTION':
        # Start the interview
        prompt = (
            f"You are an expert interviewer for the role of {config.get('role')} in {config.get('domain')}. "
            f"The difficulty is {config.get('difficulty')}. "
            f"The candidate's resume summary: {config.get('resumeText', 'Not provided')}. "
            "Start the interview by introducing yourself briefly and asking the first question. "
            "Do NOT ask for code implementation yet. Keep it conversational."
        )
    else:
        # Continue conversation
        conversation_context += f"\nUser: {user_input}\nInterviewer (You):"
        
        # Check for interview termination (e.g., 5 questions asked)
        # Count only the interviewer's questions
        question_count = sum(1 for msg in history if msg['role'] == 'interviewer')
        
        if question_count >= 5:
             return jsonify({'done': True, 'message': 'Interview complete.'})

        prompt = (
            f"Context:\n{conversation_context}\n"
            f"Role: {config.get('role')}\n"
            "Based on the user's answer, ask the next relevant question. "
            "Dig deeper if the answer was vague, or move to the next topic. "
            "Keep your response concise (1-2 sentences) and professional."
        )

    try:
        # Use the configured model
        response = model.generate_content(prompt)
        ai_question = response.text.strip()
        
        # Save AI question to history
        history.append({"role": "interviewer", "content": ai_question})
        session['conversation_history'] = history
        session.modified = True
        
        return jsonify({'question': ai_question})
        
    except Exception as e:
        print(f"Gemini API Error: {e}")
        return jsonify({'question': "I'm having trouble connecting to the interview server. Let's move to the next topic.", 'error': str(e)})

@app.route('/api/interview/end', methods=['POST'])
@login_required
def interview_end():
    history = session.get('conversation_history', [])
    details = session.get('interview_details', {})
    gesture_tips = session.get('gesture_tips', [])
    
    # Needs to format history from [{"role": "user", "content":...}] to [{"question":..., "answer":...}]
    # This is a bit tricky because history is linear. We need to pair them up.
    formatted_history = []
    current_q = None
    
    for msg in history:
        if msg['role'] == 'interviewer':
            current_q = msg['content']
        elif msg['role'] == 'user' and current_q:
            formatted_history.append({"question": current_q, "answer": msg['content']})
            current_q = None # Reset for next pair
            
    if not formatted_history and history:
         # Fallback if pairing failed (maybe started with intro)
         pass

    if details:
        try:
            final_feedback_json = generate_comprehensive_feedback(
                formatted_history, 
                details.get('difficulty', 'Medium'), 
                details.get('language', 'English'), 
                gesture_tips
            )

            new_interview = Interview(
                role=details.get('role'),
                company=details.get('company'),
                domain=details.get('domain'),
                interview_type=details.get('interview_type'),
                difficulty=details.get('difficulty'),
                language=details.get('language'),
                experience=details.get('experience'),
                report_json=json.dumps(final_feedback_json),
                user_id=current_user.id
            )
            db.session.add(new_interview)
            db.session.commit()

            session['last_interview_id'] = new_interview.id
            
            # Clear session data
            session.pop('conversation_history', None)
            session.pop('interview_details', None)
            session.pop('gesture_tips', None)
            
            return jsonify({'success': True, 'redirect_url': url_for('feedback')})
            
        except Exception as e:
            print(f"Error saving interview: {e}")
            return jsonify({'success': False, 'error': str(e)}), 500
            
    return jsonify({'success': False, 'error': 'No interview details found'}), 400

# --- Analytics Helpers ---
def safeint(v, fallback=0):
    """Safely coerce a value to int, returning fallback for None/invalid."""
    try:
        return int(v) if v is not None else fallback
    except (TypeError, ValueError):
        return fallback

# --- Analytics and Dashboard Routes ---
@app.route('/analytics')
@login_required
def analytics():
    # Fetch current user's interviews
    interviews = Interview.query.filter_by(user_id=current_user.id).order_by(Interview.date_taken.asc()).all()
    
    # 1. Basic Counts
    total_interviews = len(interviews)
    last_interview_date = interviews[-1].date_taken.strftime('%b %d, %Y') if interviews else "N/A"
    
    # 2. Score Calculations & Trend
    scores = []
    dates = []
    domain_counts = {}
    all_strengths = []
    all_weaknesses = []
    
    current_avg_score = 0
    progress_delta = 0
    
    for interview in interviews:
        # Domain Stats
        domain = interview.domain
        domain_counts[domain] = domain_counts.get(domain, 0) + 1
        
        # Parse Report
        try:
            report = json.loads(interview.report_json)
            # Null-safe score: coerce None / missing to 0
            raw_score = report.get('overall_score')
            score = int(raw_score) if raw_score is not None else 0
            scores.append(score)
            dates.append(interview.date_taken.strftime('%b %d'))
            
            # Aggregate Feedback
            if 'strengths' in report and isinstance(report['strengths'], list):
                all_strengths.extend(report['strengths'])
            if 'improvement_areas' in report and isinstance(report['improvement_areas'], list):
                # Handle both string list and object list (some older reports might have objects)
                for area in report['improvement_areas']:
                    if isinstance(area, str):
                        all_weaknesses.append(area)
                    elif isinstance(area, dict) and 'area' in area:
                        all_weaknesses.append(area['area'])
                        
        except Exception as e:
            print(f"Error parsing interview {interview.id}: {e}")
            continue
            
    # Calculate Averages and Delta (null-safe)
    if scores:
        current_avg_score = sum(scores) / len(scores) if len(scores) > 0 else 0
        
        if len(scores) >= 2:
            # Simple delta: Last score minus First score (or previous avg)
            # Let's do: Avg of last 3 vs Avg of all previous
            recent_n = 3
            if len(scores) > recent_n:
                recent_avg = sum(scores[-recent_n:]) / recent_n
                past_avg_denom = len(scores) - recent_n
                past_avg = sum(scores[:-recent_n]) / past_avg_denom if past_avg_denom > 0 else 0
                progress_delta = recent_avg - past_avg
            else:
                progress_delta = scores[-1] - scores[0] if len(scores) > 1 else 0
    
    # 3. Top Strengths & Weaknesses (Frequency Analysis)
    from collections import Counter
    top_strengths = [item for item, count in Counter(all_strengths).most_common(3)]
    top_improvements = [item for item, count in Counter(all_weaknesses).most_common(3)]
    
    # 4. Recommendations (Simple logic based on top weaknesses or generic)
    recommendations = []
    if top_improvements:
        for weakness in top_improvements:
            recommendations.append(f"Focus on practicing {weakness} questions.")
    else:
         recommendations = ["Complete more interviews to get personalized recommendations.", "Try a new domain to broaden your skills."]

    # 5. Prepare Data for Template
    interview_trend = {d: s for d, s in zip(dates, scores)} # Date: Score mapping for chart
    domain_stats = domain_counts
    
    return render_template('analytics.html',
                           total_interviews=total_interviews,
                           last_interview_date=last_interview_date,
                           average_score=round(current_avg_score, 1),
                           progress_delta=round(progress_delta, 1),
                           interview_trend=interview_trend,
                           domain_stats=domain_stats,
                           strengths=top_strengths,
                           improvement_areas=top_improvements,
                           recommendations=recommendations)

@app.route('/api/analytics-data')
@login_required
def get_analytics_data():
    # Get user's interviews
    interviews = Interview.query.filter_by(user_id=current_user.id).all()
    
    if not interviews:
        return jsonify({
            'performance_over_time': [],
            'domain_performance': [],
            'difficulty_distribution': [],
            'recent_activity': 0,
            'total_interviews': 0,
            'avg_score': 0,
            'best_domain': 'N/A',
            'improvement_rate': 0
        })
    
    # Performance over time (last 10 interviews)
    recent_interviews = sorted(interviews, key=lambda x: x.date_taken)[-10:]
    performance_data = []
    
    for interview in recent_interviews:
        try:
            report = json.loads(interview.report_json)
            raw_score = report.get('overall_score')
            score = int(raw_score) if raw_score is not None else 0
            performance_data.append({
                'id': interview.id,
                'date': interview.date_taken.strftime('%Y-%m-%d'),
                'score': score,
                'role': interview.role or 'N/A',
                'company': interview.company or 'N/A',
                'domain': interview.domain or 'N/A'
            })
        except:
            continue
    
    # Domain performance
    domain_scores = {}
    for interview in interviews:
        try:
            report = json.loads(interview.report_json)
            raw_score = report.get('overall_score')
            score = int(raw_score) if raw_score is not None else 0
            domain = interview.domain or 'General'
            if domain not in domain_scores:
                domain_scores[domain] = []
            domain_scores[domain].append(score)
        except:
            continue
    
    domain_performance = []
    for domain, scores in domain_scores.items():
        avg = sum(scores) / len(scores) if len(scores) > 0 else 0
        domain_performance.append({
            'domain': domain,
            'avg_score': round(avg, 1),
            'count': len(scores)
        })
    
    # Difficulty distribution
    difficulty_counts = Counter([i.difficulty for i in interviews])
    difficulty_distribution = [{'difficulty': k, 'count': v} for k, v in difficulty_counts.items()]
    
    # Recent activity (last 30 days)
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    recent_interviews_count = Interview.query.filter(
        Interview.user_id == current_user.id,
        Interview.date_taken >= thirty_days_ago
    ).count()
    
    # Calculate overall stats (null-safe)
    total_interviews = len(interviews)
    all_scores = []
    for interview in interviews:
        try:
            report = json.loads(interview.report_json)
            raw_score = report.get('overall_score')
            score = int(raw_score) if raw_score is not None else 0
            all_scores.append(score)
        except:
            continue
    
    avg_score = round(sum(all_scores) / len(all_scores), 1) if all_scores else 0
    best_domain = max(domain_performance, key=lambda x: x['avg_score'])['domain'] if domain_performance else 'N/A'
    
    # Calculate improvement rate (comparing first 5 vs last 5 interviews, null-safe)
    if len(performance_data) >= 10:
        first_5_scores = [safeint(p.get('score')) for p in performance_data[:5]]
        last_5_scores  = [safeint(p.get('score')) for p in performance_data[-5:]]
        first_5_avg = sum(first_5_scores) / 5 if first_5_scores else 0
        last_5_avg  = sum(last_5_scores)  / 5 if last_5_scores  else 0
        improvement_rate = round(((last_5_avg - first_5_avg) / first_5_avg * 100), 1) if first_5_avg > 0 else 0
    else:
        improvement_rate = 0
    
    return jsonify({
        'performance_over_time': performance_data,
        'domain_performance': domain_performance,
        'difficulty_distribution': difficulty_distribution,
        'recent_activity': recent_interviews_count,
        'total_interviews': total_interviews,
        'avg_score': avg_score,
        'best_domain': best_domain,
        'improvement_rate': improvement_rate
    })

@app.route('/download-report/<int:interview_id>')
@login_required
def download_report(interview_id):
    interview = Interview.query.get_or_404(interview_id)
    if interview.user_id != current_user.id:
        flash('You are not authorized to download this report.', 'danger')
        return redirect(url_for('dashboard'))
    
    try:
        report = json.loads(interview.report_json)
        
        # Create Excel report
        output = io.BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            # Summary sheet
            summary_data = {
                'Metric': ['Role', 'Company', 'Domain', 'Difficulty', 'Experience', 'Language', 'Date', 'Overall Score'],
                'Value': [
                    interview.role,
                    interview.company,
                    interview.domain,
                    interview.difficulty,
                    interview.experience,
                    interview.language,
                    interview.date_taken.strftime('%Y-%m-%d %H:%M'),
                    f"{report.get('overall_score', 0)}%"
                ]
            }
            summary_df = pd.DataFrame(summary_data)
            summary_df.to_excel(writer, sheet_name='Summary', index=False)
            
            # Detailed feedback sheet
            if 'detailed_feedback' in report:
                feedback_data = []
                for i, feedback in enumerate(report['detailed_feedback'], 1):
                    feedback_data.append({
                        'Question': f"Q{i}",
                        'Feedback': feedback.get('feedback', ''),
                        'Score': f"{feedback.get('score', 0)}%"
                    })
                feedback_df = pd.DataFrame(feedback_data)
                feedback_df.to_excel(writer, sheet_name='Detailed Feedback', index=False)
            
            # Areas for improvement sheet
            if 'areas_for_improvement' in report:
                improvement_data = []
                for area in report['areas_for_improvement']:
                    improvement_data.append({
                        'Area': area.get('area', ''),
                        'Suggestion': area.get('suggestion', '')
                    })
                improvement_df = pd.DataFrame(improvement_data)
                improvement_df.to_excel(writer, sheet_name='Areas for Improvement', index=False)
        
        output.seek(0)
        
        filename = f"interview_report_{interview.role}_{interview.date_taken.strftime('%Y%m%d')}.xlsx"
        return send_file(
            output,
            as_attachment=True,
            download_name=filename,
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        
    except Exception as e:
        flash(f'Error generating report: {str(e)}', 'danger')
        return redirect(url_for('dashboard'))

@app.route('/download-all-reports')
@login_required
def download_all_reports():
    interviews = Interview.query.filter_by(user_id=current_user.id).all()
    
    if not interviews:
        flash('No interviews found to download.', 'info')
        return redirect(url_for('dashboard'))
    
    try:
        output = io.BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            # All interviews summary
            summary_data = []
            for interview in interviews:
                try:
                    report = json.loads(interview.report_json)
                    summary_data.append({
                        'Date': interview.date_taken.strftime('%Y-%m-%d %H:%M'),
                        'Role': interview.role,
                        'Company': interview.company,
                        'Domain': interview.domain,
                        'Difficulty': interview.difficulty,
                        'Experience': interview.experience,
                        'Language': interview.language,
                        'Overall Score': f"{report.get('overall_score', 0)}%",
                        'Technical Score': f"{report.get('technical_score', 0)}%",
                        'Communication Score': f"{report.get('communication_score', 0)}%",
                        'Problem Solving Score': f"{report.get('problem_solving_score', 0)}%"
                    })
                except:
                    continue
            
            if summary_data:
                summary_df = pd.DataFrame(summary_data)
                summary_df.to_excel(writer, sheet_name='All Interviews', index=False)
        
        output.seek(0)
        
        filename = f"all_interview_reports_{datetime.utcnow().strftime('%Y%m%d')}.xlsx"
        return send_file(
            output,
            as_attachment=True,
            download_name=filename,
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        
    except Exception as e:
        flash(f'Error generating reports: {str(e)}', 'danger')
        return redirect(url_for('dashboard'))

# --- Code Execution Environment ---
class CodeExecutor:
    def __init__(self):
        self.supported_languages = {
            'python': {
                'extension': '.py',
                'command': 'python',
                'timeout': 10,
                'template': '# Write your Python code here\nprint("Hello, World!")'
            },
            'javascript': {
                'extension': '.js',
                'command': 'node',
                'timeout': 10,
                'template': '// Write your JavaScript code here\nconsole.log("Hello, World!");'
            },
            'java': {
                'extension': '.java',
                'command': 'java',
                'timeout': 15,
                'template': 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}'
            },
            'cpp': {
                'extension': '.cpp',
                'command': 'g++',
                'timeout': 15,
                'template': '#include <iostream>\n\nint main() {\n    std::cout << "Hello, World!" << std::endl;\n    return 0;\n}'
            },
            'c': {
                'extension': '.c',
                'command': 'gcc',
                'timeout': 15,
                'template': '#include <stdio.h>\n\nint main() {\n    printf("Hello, World!\\n");\n    return 0;\n}'
            }
        }
    
    def execute_code(self, code, language, input_data=""):
        """Execute code safely with timeout and resource limits"""
        if language not in self.supported_languages:
            return {
                'success': False,
                'error': f'Language {language} is not supported',
                'output': '',
                'execution_time': 0
            }
        
        lang_config = self.supported_languages[language]
        
        try:
            # Create temporary directory for execution
            with tempfile.TemporaryDirectory() as temp_dir:
                # Create filename - for Java, we need to extract class name first
                if language == 'java':
                    # Extract class name from the code
                    import re
                    patterns = [
                        r'public\s+class\s+(\w+)',  # public class Main
                        r'class\s+(\w+)',           # class Main
                        r'public\s+final\s+class\s+(\w+)',  # public final class Main
                    ]
                    
                    class_name = None
                    for pattern in patterns:
                        class_match = re.search(pattern, code)
                        if class_match:
                            class_name = class_match.group(1)
                            break
                    
                    if class_name:
                        filename = f"{class_name}.java"
                    else:
                        # Fallback to random name if no class found
                        filename = f"code_{uuid.uuid4().hex}.java"
                else:
                    filename = f"code_{uuid.uuid4().hex}{lang_config['extension']}"
                
                filepath = os.path.join(temp_dir, filename)
                
                # Write code to file
                with open(filepath, 'w', encoding='utf-8') as f:
                    f.write(code)
                
                # Prepare command based on language
                if language in ['cpp', 'c']:
                    # Compile first, then run
                    output_file = os.path.join(temp_dir, f"output_{uuid.uuid4().hex}")
                    compile_cmd = [lang_config['command'], '-o', output_file, filepath]
                    
                    # Compile
                    compile_result = subprocess.run(
                        compile_cmd,
                        capture_output=True,
                        text=True,
                        timeout=lang_config['timeout'],
                        cwd=temp_dir
                    )
                    
                    if compile_result.returncode != 0:
                        return {
                            'success': False,
                            'error': f'Compilation error: {compile_result.stderr}',
                            'output': '',
                            'execution_time': 0
                        }
                    
                    # Run compiled program
                    run_cmd = [output_file]
                    
                elif language == 'java':
                    # Java needs class name to match filename
                    class_name = filename.replace('.java', '')
                    
                    # Compile first
                    compile_cmd = ['javac', filepath]
                    compile_result = subprocess.run(
                        compile_cmd,
                        capture_output=True,
                        text=True,
                        timeout=lang_config['timeout'],
                        cwd=temp_dir
                    )
                    
                    if compile_result.returncode != 0:
                        return {
                            'success': False,
                            'error': f'Compilation error: {compile_result.stderr}',
                            'output': '',
                            'execution_time': 0
                        }
                    
                    # Run compiled class using the class name (same as filename without .java)
                    run_cmd = [lang_config['command'], class_name]
                    
                else:
                    # Python, JavaScript, etc.
                    run_cmd = [lang_config['command'], filepath]
                
                # Execute with input
                start_time = time.time()
                
                if input_data:
                    process = subprocess.Popen(
                        run_cmd,
                        stdin=subprocess.PIPE,
                        stdout=subprocess.PIPE,
                        stderr=subprocess.PIPE,
                        text=True,
                        cwd=temp_dir
                    )
                    
                    try:
                        stdout, stderr = process.communicate(
                            input=input_data,
                            timeout=lang_config['timeout']
                        )
                    except subprocess.TimeoutExpired:
                        process.kill()
                        return {
                            'success': False,
                            'error': f'Execution timeout after {lang_config["timeout"]} seconds',
                            'output': '',
                            'execution_time': lang_config['timeout']
                        }
                        
                else:
                    process = subprocess.run(
                        run_cmd,
                        capture_output=True,
                        text=True,
                        timeout=lang_config['timeout'],
                        cwd=temp_dir
                    )
                    stdout, stderr = process.stdout, process.stderr
                
                execution_time = time.time() - start_time
                
                # Check for errors
                if process.returncode != 0 or stderr:
                    return {
                        'success': False,
                        'error': stderr if stderr else f'Process exited with code {process.returncode}',
                        'output': stdout,
                        'execution_time': execution_time
                    }
                
                return {
                    'success': True,
                    'error': '',
                    'output': stdout,
                    'execution_time': execution_time
                }
                
        except Exception as e:
            return {
                'success': False,
                'error': f'Execution error: {str(e)}',
                'output': '',
                'execution_time': 0
            }

# Initialize code executor
code_executor = CodeExecutor()

# --- Coding Question Bank (exactly 2) ---
# Each problem expects reading from STDIN and printing to STDOUT.
# 1) Palindrome Check: input is a single line string, output 'true' or 'false'.
# 2) Factorial: input is a single integer N (0<=N<=12), output the factorial.
CODE_QUESTIONS = [
    {
        'id': 'palindrome_check',
        'title': 'Check if a string is a palindrome',
        'text': (
            "Problem: Given a string s, determine if it is a palindrome.\n\n"
            "Input Format:\n- A single line containing the string s.\n\n"
            "Output Format:\n- Print 'true' if s is a palindrome, otherwise print 'false'.\n\n"
            "Sample 1\nInput:\nracecar\nOutput:\ntrue\n\n"
            "Sample 2\nInput:\nhello\nOutput:\nfalse\n"
        ),
        'sample_tests': [
            {'input': 'racecar\n', 'output': 'true'},
            {'input': 'hello\n', 'output': 'false'}
        ],
        'hidden_tests': [
            {'input': 'a\n', 'output': 'true'},
            {'input': 'abba\n', 'output': 'true'},
            {'input': 'abc\n', 'output': 'false'}
        ]
    },
    {
        'id': 'factorial',
        'title': 'Compute factorial of N',
        'text': (
            "Problem: Given an integer N (0 ≤ N ≤ 12), compute N! (factorial).\n\n"
            "Input Format:\n- A single integer N.\n\n"
            "Output Format:\n- Print the factorial of N.\n\n"
            "Sample 1\nInput:\n5\nOutput:\n120\n\n"
            "Sample 2\nInput:\n0\nOutput:\n1\n"
        ),
        'sample_tests': [
            {'input': '5\n', 'output': '120'},
            {'input': '0\n', 'output': '1'}
        ],
        'hidden_tests': [
            {'input': '7\n', 'output': '5040'},
            {'input': '1\n', 'output': '1'}
        ]
    }
]

@app.route('/api/execute-code', methods=['POST'])
@login_required
def execute_code():
    """API endpoint to execute code"""
    try:
        data = request.get_json()
        code = data.get('code', '')
        language = data.get('language', 'python')
        input_data = data.get('input', '')
        
        if not code.strip():
            return jsonify({
                'success': False,
                'error': 'No code provided',
                'output': '',
                'execution_time': 0
            })
        
        # Execute the code
        result = code_executor.execute_code(code, language, input_data)
        
        return jsonify(result)
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Server error: {str(e)}',
            'output': '',
            'execution_time': 0
        })

@app.route('/api/ask-ai', methods=['POST'])
@login_required
def ask_ai():
    """API endpoint for conversational AI"""
    try:
        data = request.get_json()
        question = data.get('question', '')

        if not question.strip():
            return jsonify({'success': False, 'error': 'No question provided'})

        # Use the generative AI model to get a response
        model = genai.GenerativeModel('gemini-pro')
        response = model.generate_content(f"As an interview assistant, answer the following question concisely: {question}")
        
        return jsonify({'success': True, 'answer': response.text})

    except Exception as e:
        return jsonify({'success': False, 'error': f'AI error: {str(e)}'})

@app.route('/api/supported-languages')
@login_required
def get_supported_languages():
    """Get list of supported programming languages"""
    languages = {}
    for lang, config in code_executor.supported_languages.items():
        languages[lang] = {
            'name': lang.title(),
            'template': config['template']
        }
    
    return jsonify(languages)

@app.route('/api/upload-audio', methods=['POST'])
@login_required
def upload_audio_chunk():
    """Accepts audio chunks recorded on the client and stores them grouped by interview_session_id"""
    try:
        audio_file = request.files.get('audio')
        session_id = request.form.get('session_id', '').strip()
        chunk_index = request.form.get('index', '0')
        timestamp = request.form.get('timestamp', str(int(time.time() * 1000)))
        question_number = request.form.get('question_number', '')

        if not audio_file or not session_id:
            return jsonify({'success': False, 'error': 'Missing audio or session_id'}), 400

        base_dir = os.path.join(app.config['UPLOAD_FOLDER'], 'audio', secure_filename(session_id))
        os.makedirs(base_dir, exist_ok=True)

        # Determine extension based on mimetype
        ext = 'webm'
        if audio_file.mimetype and 'ogg' in audio_file.mimetype:
            ext = 'ogg'

        safe_ts = secure_filename(str(timestamp))
        try:
            idx_int = int(chunk_index)
        except Exception:
            idx_int = 0
        filename = f"chunk_{idx_int:06d}_{safe_ts}.{ext}"
        save_path = os.path.join(base_dir, filename)
        audio_file.save(save_path)

        return jsonify({'success': True, 'path': f"/uploads/audio/{session_id}/{filename}", 'stored': True})
    except Exception as e:
        return jsonify({'success': False, 'error': f'Failed to store audio: {str(e)}'}), 500

@app.route('/debug-coding')
def debug_coding_environment():
    """Debug page for coding environment"""
    return send_file('debug_coding_environment.html')

@app.route('/test-click')
def test_click():
    """Test page for clicking and typing issues"""
    return send_file('test_click_fix.html')

@app.route('/test-coding')
def test_coding():
    """Test page for coding environment"""
    return send_file('test_java_fix.py')

@click.command('init-db')
@with_appcontext
def init_db_command():
    """Creates the database tables."""
    db.create_all()
    click.echo('Initialized the database.')

app.cli.add_command(init_db_command)

if __name__ == '__main__':
    with app.app_context():
        if not os.path.exists(app.config['UPLOAD_FOLDER']):
            os.makedirs(app.config['UPLOAD_FOLDER'])
    app.run(debug=True)

if __name__ == '__main__':
    app.run(port=5001, debug=True)