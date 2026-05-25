// interview.js - Modern Immersive UI

document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const userVideo = document.getElementById('user-video');
    const pipMicBtn = document.getElementById('pip-mic-btn');
    const pipCamBtn = document.getElementById('pip-cam-btn');
    
    const endBtn = document.getElementById('end-call-btn');
    const nextBtn = document.getElementById('next-question-btn');
    
    const modeVoiceBtn = document.getElementById('mode-voice');
    const modeTextBtn = document.getElementById('mode-text');
    const voiceUi = document.getElementById('voice-ui');
    const textUi = document.getElementById('text-ui');
    
    const mainMicBtn = document.getElementById('main-mic-btn');
    const liveCaption = document.getElementById('live-caption');
    const answerTextarea = document.getElementById('answer-textarea');
    const questionText = document.getElementById('current-question-text');
    
    const aiAvatarWrapper = document.getElementById('ai-avatar-wrapper');
    const aiStateText = document.getElementById('ai-state-text');
    const statusDot = document.getElementById('status-dot');
    const timerDisplay = document.getElementById('interview-timer');
    
    const waveformCanvas = document.getElementById('waveform-canvas');
    const waveformWrap = document.getElementById('waveform-wrap');

    // --- State ---
    let state = {
        isListening: false,
        isSpeaking: false,
        micEnabled: true,
        camEnabled: true,
        stream: null,
        recognition: null,
        currentQuestion: null,
        timerInterval: null,
        startTime: null,
        audioContext: null,
        analyser: null,
        drawVisual: null,
        inputMode: 'voice' // 'voice' or 'text'
    };

    // --- Audio Beeps (Synthetic) ---
    function playBeep(type) {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            
            if (type === 'start') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(600, ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);
                gain.gain.setValueAtTime(0.1, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime + 0.2);
            } else if (type === 'stop') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(1200, ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.1);
                gain.gain.setValueAtTime(0.1, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime + 0.2);
            }
        } catch (e) {
            console.log("AudioContext blocked or failed", e);
        }
    }

    // --- Initialization ---
    async function init() {
        try {
            updateAIStatus("Initializing hardware...", true, '#f59e0b');
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            state.stream = stream;
            userVideo.srcObject = stream;

            setupRecognition();
            setupWaveform(stream);
            startTimer();
            startInterview();

        } catch (err) {
            console.error("Media Error:", err);
            alert("Camera/Microphone access is required. Please enable permissions.");
            updateAIStatus("Hardware Error", false, '#ef4444');
        }
    }

    // --- Timer ---
    function startTimer() {
        state.startTime = Date.now();
        state.timerInterval = setInterval(() => {
            const diff = Math.floor((Date.now() - state.startTime) / 1000);
            const m = String(Math.floor(diff / 60)).padStart(2, '0');
            const s = String(diff % 60).padStart(2, '0');
            timerDisplay.textContent = `${m}:${s}`;
        }, 1000);
    }

    // --- Visualizer (Waveform) ---
    function setupWaveform(stream) {
        if (!waveformCanvas) return;
        const ctx = waveformCanvas.getContext('2d');
        
        // Handle High DPI displays
        const dpr = window.devicePixelRatio || 1;
        const rect = waveformWrap.getBoundingClientRect();
        waveformCanvas.width = rect.width * dpr;
        waveformCanvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);
        
        // Setup AudioContext
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        state.audioContext = audioCtx;
        const analyser = audioCtx.createAnalyser();
        state.analyser = analyser;
        
        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);
        
        analyser.fftSize = 256;
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const width = rect.width;
        const height = rect.height;

        function draw() {
            state.drawVisual = requestAnimationFrame(draw);
            analyser.getByteFrequencyData(dataArray);

            ctx.clearRect(0, 0, width, height);

            if (!state.isListening) return; // Only draw when active

            const barWidth = (width / bufferLength) * 2.5;
            let barHeight;
            let x = 0;

            for (let i = 0; i < bufferLength; i++) {
                barHeight = dataArray[i] / 2;
                
                // Color gradient based on height
                const r = 139 + (barHeight / 100) * 50;
                const g = 92;
                const b = 246 + (barHeight / 100) * 50;
                
                ctx.fillStyle = `rgb(${r},${g},${b})`;
                
                // Draw centered vertically
                ctx.fillRect(x, height / 2 - barHeight / 2, barWidth, barHeight);
                x += barWidth + 2;
            }
        }
        draw();
    }

    // --- Speech Recognition ---
    function setupRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            console.warn("Speech Recognition not supported.");
            liveCaption.textContent = "Speech recognition not supported in this browser. Please use Text Mode.";
            return;
        }

        state.recognition = new SpeechRecognition();
        state.recognition.continuous = true; // Keep listening until stopped
        state.recognition.interimResults = true;
        state.recognition.lang = 'en-US';

        state.recognition.onstart = () => {
            state.isListening = true;
            mainMicBtn.classList.add('recording');
            waveformWrap.classList.add('active');
            updateAIStatus("Listening...", true, '#22c55e');
            playBeep('start');
        };

        state.recognition.onend = () => {
            state.isListening = false;
            mainMicBtn.classList.remove('recording');
            waveformWrap.classList.remove('active');
            
            if (!state.isSpeaking) {
                updateAIStatus("Waiting for you...", false, '#94a3b8');
            }
            // Continuous occasionally stops on silence; restart if meant to be listening
            // but for this UI, we treat the mic button as a rigid toggle.
        };

        state.recognition.onresult = (event) => {
            let interim = '';
            let final = '';

            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    final += event.results[i][0].transcript;
                } else {
                    interim += event.results[i][0].transcript;
                }
            }

            if (interim) {
                liveCaption.textContent = interim;
            }
            if (final) {
                liveCaption.textContent = final;
                // Append to textarea
                const currentText = answerTextarea.value.trim();
                answerTextarea.value = currentText ? `${currentText} ${final}` : final;
                
                // Clear caption after a bit
                setTimeout(() => { if(liveCaption.textContent === final) liveCaption.textContent = "Tap mic to stop or continue speaking..."; }, 2000);
            }
        };
    }

    function toggleListening() {
        if (!state.recognition) return;
        if (state.isListening) {
            state.recognition.stop();
            playBeep('stop');
            liveCaption.textContent = "Recording paused. Tap mic to resume.";
        } else {
            state.recognition.start();
            liveCaption.textContent = "Listening...";
        }
    }

    // --- Text to Speech (TTS) ---
    function speak(text) {
        if (!('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        
        const voices = window.speechSynthesis.getVoices();
        const preferred = voices.find(v => v.name.includes('Google US English') || v.lang === 'en-US');
        if (preferred) utterance.voice = preferred;

        utterance.onstart = () => {
            state.isSpeaking = true;
            if (state.isListening && state.recognition) state.recognition.stop();
            updateAIStatus("AI Speaking", true, '#06b6d4');
            aiAvatarWrapper.classList.add('ai-speaking');
        };

        utterance.onend = () => {
            state.isSpeaking = false;
            aiAvatarWrapper.classList.remove('ai-speaking');
            updateAIStatus("Your turn", false, '#94a3b8');
            liveCaption.textContent = "Tap the microphone to start answering...";
        };

        window.speechSynthesis.speak(utterance);
    }

    // --- Core Interview Flow ---
    function startInterview() {
        setTimeout(() => { fetchQuestion("INTRODUCTION"); }, 1000);
    }

    async function fetchQuestion(context) {
        updateAIStatus("Thinking...", true, '#8b5cf6');
        questionText.innerHTML = '<span style="opacity:0.5;">Generating next question...</span>';
        
        // Grab answer, clear area
        const answerToSend = context === "INTRODUCTION" ? "INTRODUCTION" : answerTextarea.value.trim();
        answerTextarea.value = "";
        liveCaption.textContent = "";

        try {
            const response = await fetch('/api/interview/next_question', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ context: answerToSend, config: {} })
            });
            const data = await response.json();

            if (data.done) {
                endInterview();
                return;
            }

            if (data.question) {
                state.currentQuestion = data.question;
                questionText.textContent = data.question;
                speak(data.question);
            } else if (data.error) {
                questionText.textContent = "Error: " + data.error;
            }
        } catch (err) {
            console.error("API Error:", err);
            updateAIStatus("Network Error", false, '#ef4444');
        }
    }

    async function endInterview() {
        if (state.recognition && state.isListening) state.recognition.stop();
        if (state.stream) state.stream.getTracks().forEach(track => track.stop());
        clearInterval(state.timerInterval);

        updateAIStatus("Generating Feedback...", true, '#8b5cf6');
        questionText.textContent = "Interview complete. Generating comprehensive feedback report...";
        
        try {
            const response = await fetch('/api/interview/end', { method: 'POST' });
            const data = await response.json();

            if (data.success && data.redirect_url) {
                window.location.href = data.redirect_url;
            } else {
                alert("Error generating report: " + (data.error || "Unknown error"));
                window.location.href = '/dashboard';
            }
        } catch (e) {
            alert("Failed to save interview.");
            window.location.href = '/dashboard';
        }
    }

    // --- UI Helpers ---
    function updateAIStatus(text, active, color) {
        aiStateText.textContent = text;
        statusDot.style.backgroundColor = color;
        statusDot.style.boxShadow = active ? `0 0 10px ${color}` : 'none';
        statusDot.style.animation = active ? 'pulseStatus 2s infinite' : 'none';
    }

    function switchMode(mode) {
        state.inputMode = mode;
        if (mode === 'voice') {
            modeVoiceBtn.classList.add('active');
            modeTextBtn.classList.remove('active');
            voiceUi.style.display = 'flex';
            textUi.style.display = 'none';
        } else {
            modeVoiceBtn.classList.remove('active');
            modeTextBtn.classList.add('active');
            voiceUi.style.display = 'none';
            textUi.style.display = 'flex';
            
            // Stop listening if switching to text
            if (state.isListening && state.recognition) {
                state.recognition.stop();
            }
        }
    }

    // --- Event Listeners ---
    modeVoiceBtn.addEventListener('click', () => switchMode('voice'));
    modeTextBtn.addEventListener('click', () => switchMode('text'));
    
    mainMicBtn.addEventListener('click', () => {
        // Resume AudioContext if suspended (browser autoplay policy)
        if (state.audioContext && state.audioContext.state === 'suspended') {
            state.audioContext.resume();
        }
        toggleListening();
    });

    pipMicBtn.addEventListener('click', () => {
        state.micEnabled = !state.micEnabled;
        if (state.stream) state.stream.getAudioTracks()[0].enabled = state.micEnabled;
        pipMicBtn.innerHTML = state.micEnabled ? '<i class="fas fa-microphone"></i>' : '<i class="fas fa-microphone-slash"></i>';
        pipMicBtn.classList.toggle('muted', !state.micEnabled);
    });

    pipCamBtn.addEventListener('click', () => {
        state.camEnabled = !state.camEnabled;
        if (state.stream) state.stream.getVideoTracks()[0].enabled = state.camEnabled;
        pipCamBtn.innerHTML = state.camEnabled ? '<i class="fas fa-video"></i>' : '<i class="fas fa-video-slash"></i>';
        pipCamBtn.classList.toggle('muted', !state.camEnabled);
    });

    nextBtn.addEventListener('click', () => {
        if (state.isSpeaking) window.speechSynthesis.cancel();
        if (state.isListening && state.recognition) state.recognition.stop();
        fetchQuestion("NEXT");
    });

    endBtn.addEventListener('click', () => {
        if (confirm("Are you sure you want to end the interview?")) {
            endInterview();
        }
    });

    // Handle window resize for canvas
    window.addEventListener('resize', () => {
        if (state.stream) {
            setupWaveform(state.stream); // Re-init canvas size
        }
    });

    // Start
    init();
});
