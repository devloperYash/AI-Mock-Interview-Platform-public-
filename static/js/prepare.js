// prepare.js - FINAL, REWRITTEN VERSION
document.addEventListener('DOMContentLoaded', function() {

    // --- Element References ---
    const startInterviewBtn = document.getElementById('start-interview-btn');
    const voiceInputBtn = document.getElementById('voice-input-btn');
    const chatInput = document.getElementById('chat-input');
    const chatSendBtn = document.getElementById('chat-send-btn');
    const chatBody = document.getElementById('chat-body');
    const historyList = document.getElementById('history-list');
    const visualizer = document.getElementById('voice-visualizer');

    // --- State ---
    const state = {
        interviewStatus: 'idle', // idle, collecting_role, collecting_domain, ready_for_first_question, active
        interviewParams: {},
        isListening: false,
    };

    // --- Centralized Interview Flow Controller ---
    const interviewFlow = {
        recognition: null,
        audioContext: null,

        init() {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRecognition) {
                voiceInputBtn.style.display = 'none';
                return console.warn('Speech Recognition not supported.');
            }
            this.setupRecognition();
            this.setupEventListeners();
            loadChatHistory();
        },

        setupRecognition() {
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = false;
            this.recognition.lang = 'en-US';
            this.recognition.interimResults = false;

            this.recognition.onresult = (event) => {
                chatInput.value = event.results[0][0].transcript;
                this.stopListening();
                sendMessage();
            };
            this.recognition.onerror = (event) => {
                console.error('Recognition Error:', event.error);
                this.stopListening();
            };
            this.recognition.onend = () => {
                if (state.isListening) this.stopListening();
            };
        },

        setupEventListeners() {
            const newChatBtn = document.getElementById('new-chat-btn');
            if(newChatBtn) newChatBtn.addEventListener('click', () => {
                chatBody.innerHTML = ''; // clear history on screen
                this.start();
            });
            
            // Note: startInterviewBtn in HTML redirects to /setup, we do not intercept it here.
            
            voiceInputBtn.addEventListener('click', () => this.handleMicClick());
            chatSendBtn.addEventListener('click', () => sendMessage());
            chatInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                }
            });
        },

        start() {
            state.interviewStatus = 'collecting_role';
            state.interviewParams = {};
            const prompt = 'Great! Let\'s start a mock interview. First, what role are you applying for?';
            appendMessage(prompt, 'ai-message');
            this.speak(prompt);
        },

        handleMicClick() {
            if (state.isListening) {
                this.stopListening();
            } else if (state.interviewStatus === 'ready_for_first_question') {
                this.fetchFirstQuestion();
            } else {
                this.startListening();
            }
        },

        fetchFirstQuestion() {
            state.interviewStatus = 'active'; // Now we are truly active
            fetch('/api/prepare/start-interview', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(state.interviewParams),
            })
            .then(res => {
                if (!res.ok) throw new Error("Could not start interview.");
                return res.json();
            })
            .then(data => {
                if (data.question) {
                    appendMessage(data.question, 'ai-message');
                    this.speak(data.question, () => this.startListening());
                }
            })
            .catch(err => {
                appendMessage("Sorry, I encountered an error starting the interview. Make sure you are logged in.", 'ai-message');
                console.error(err);
            });
        },

        speak(text, onEndCallback = () => {}) {
            if (!('speechSynthesis' in window)) return onEndCallback();
            window.speechSynthesis.cancel();
            
            // Clean markdown before speaking so it reads naturally
            const cleanText = text.replace(/[*_~`>#]/g, '').replace(/\n/g, '. ').trim();
            
            const utterance = new SpeechSynthesisUtterance(cleanText);
            // Save to global to prevent garbage collection bug in Chrome
            window.__currentUtterance = utterance;
            
            // Add speaking animation to AI avatar
            const aiAvatar = document.getElementById('ai-coach-avatar');
            if (aiAvatar) aiAvatar.classList.add('speaking-pulse');
            
            utterance.onend = () => {
                if (aiAvatar) aiAvatar.classList.remove('speaking-pulse');
                onEndCallback();
            };
            
            utterance.onerror = (e) => {
                console.warn('Speech synthesis error:', e);
                if (aiAvatar) aiAvatar.classList.remove('speaking-pulse');
                onEndCallback();
            };
            
            const setVoiceAndSpeak = () => {
                const voices = window.speechSynthesis.getVoices();
                if (voices.length > 0) {
                    const bestVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Female') || v.name.includes('Google') || v.name.includes('Premium')));
                    if (bestVoice) utterance.voice = bestVoice;
                }
                window.speechSynthesis.speak(utterance);
            };

            // If voices are empty, Chrome sometimes loads them late
            if (window.speechSynthesis.getVoices().length === 0) {
                window.speechSynthesis.onvoiceschanged = () => {
                    const voices = window.speechSynthesis.getVoices();
                    const bestVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Female') || v.name.includes('Google') || v.name.includes('Premium')));
                    if (bestVoice) utterance.voice = bestVoice;
                };
            }
            
            // Always speak immediately (will use default if voices not loaded yet)
            setVoiceAndSpeak();
        },

        async startListening() {
            if (state.isListening || !this.recognition) return;
            state.isListening = true;
            voiceInputBtn.classList.add('mic-active-glow');
            visualizer.classList.remove('hidden');
            
            try {
                this.recognition.start();
            } catch (err) {
                console.warn('Speech recognition start note:', err);
            }
            
            try {
                await this.startVisualizer();
            } catch (err) {
                console.warn('Visualizer could not start:', err);
            }
        },

        stopListening() {
            if (!state.isListening) return;
            state.isListening = false;
            this.recognition.stop();
            voiceInputBtn.classList.remove('mic-active-glow');
            visualizer.classList.add('hidden');
            if (this.audioContext) this.audioContext.close().catch(e => {});
        },

        async startVisualizer() {
            visualizer.innerHTML = '';
            for (let i = 0; i < 32; i++) {
                visualizer.appendChild(document.createElement('div')).classList.add('visualizer-bar');
            }
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const analyser = this.audioContext.createAnalyser();
            const microphone = this.audioContext.createMediaStreamSource(stream);
            analyser.fftSize = 256;
            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            microphone.connect(analyser);
            const draw = () => {
                if (!state.isListening) return;
                requestAnimationFrame(draw);
                analyser.getByteFrequencyData(dataArray);
                const bars = visualizer.children;
                for (let i = 0; i < bars.length; i++) {
                    bars[i].style.height = `${Math.max(dataArray[i * 2] / 2, 5)}px`;
                }
            };
            draw();
        }
    };

    // --- Core Chat Functions ---
    function sendMessage() {
        const messageText = chatInput.value.trim();
        if (messageText === '') return;
        appendMessage(messageText, 'user-message');
        chatInput.value = '';

        if (state.interviewStatus === 'collecting_role') {
            state.interviewParams.role = messageText;
            state.interviewStatus = 'collecting_domain';
            const prompt = `Got it, role: ${messageText}. Now, what is the company or domain?`;
            appendMessage(prompt, 'ai-message');
            interviewFlow.speak(prompt);
        } else if (state.interviewStatus === 'collecting_domain') {
            state.interviewParams.domain = messageText;
            state.interviewStatus = 'ready_for_first_question';
            const prompt = `Perfect. The interview is set up. When you're ready for the first question, click the microphone button.`;
            appendMessage(prompt, 'ai-message');
            interviewFlow.speak(prompt);
        } else {
            const history = Array.from(chatBody.children).map(div => ({
                sender: div.classList.contains('user-message') ? 'User' : 'PraYas',
                text: div.querySelector('span').textContent
            }));
            fetch('/api/prepare/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: messageText, history, interview_params: state.interviewParams }),
            })
            .then(res => {
                if (!res.ok) throw new Error("Could not connect to the AI.");
                return res.json();
            })
            .then(data => {
                if (data.response) {
                    appendMessage(data.response, 'ai-message');
                    interviewFlow.speak(data.response, () => interviewFlow.startListening());
                    loadChatHistory();
                } else if (data.error) {
                    appendMessage("Error: " + data.error, 'ai-message');
                }
            })
            .catch(err => {
                console.error("Chat Error:", err);
                appendMessage("Sorry, I'm having trouble thinking right now. Please try again! (Check your login or network connection).", 'ai-message');
            });
        }
    }

    function appendMessage(text, className) {
        const wrapperDiv = document.createElement('div');
        wrapperDiv.classList.add('message', className); // CRITICAL: needed for history parsing
        wrapperDiv.style.display = 'flex';
        wrapperDiv.style.gap = '12px';
        wrapperDiv.style.maxWidth = '80%';
        wrapperDiv.style.marginBottom = '20px';
        wrapperDiv.style.alignSelf = className === 'ai-message' ? 'flex-start' : 'flex-end';
        wrapperDiv.style.flexDirection = className === 'ai-message' ? 'row' : 'row-reverse';

        // Avatar for AI only
        if (className === 'ai-message') {
            const avatar = document.createElement('div');
            avatar.innerHTML = '<i class="fas fa-robot"></i>';
            avatar.style.width = '32px';
            avatar.style.height = '32px';
            avatar.style.background = 'rgba(139, 92, 246, 0.08)';
            avatar.style.borderRadius = '50%';
            avatar.style.display = 'flex';
            avatar.style.alignItems = 'center';
            avatar.style.justifyContent = 'center';
            avatar.style.color = 'var(--primary)';
            avatar.style.flexShrink = '0';
            avatar.style.border = '1px solid rgba(139, 92, 246, 0.2)';
            avatar.style.fontSize = '0.8rem';
            wrapperDiv.appendChild(avatar);
        }

        const bubbleDiv = document.createElement('span'); // Use span so querySelector('span') finds it
        bubbleDiv.style.display = 'block';
        if (className === 'ai-message') {
            bubbleDiv.style.background = 'rgba(30, 41, 59, 0.6)';
            bubbleDiv.style.border = '1px solid rgba(255,255,255,0.06)';
            bubbleDiv.style.color = 'var(--text-main)';
            bubbleDiv.style.borderBottomLeftRadius = '4px';
            bubbleDiv.style.borderRadius = '16px 16px 16px 4px';
        } else {
            bubbleDiv.style.background = 'var(--primary)';
            bubbleDiv.style.border = '1px solid var(--primary-glow)';
            bubbleDiv.style.color = 'white';
            bubbleDiv.style.borderRadius = '16px 16px 4px 16px';
            bubbleDiv.style.boxShadow = '0 4px 15px rgba(139, 92, 246, 0.2)';
        }
        
        bubbleDiv.style.padding = '16px 20px';
        bubbleDiv.style.lineHeight = '1.6';
        bubbleDiv.style.fontSize = '0.95rem';

        try {
            bubbleDiv.innerHTML = (typeof marked !== 'undefined') ? marked.parse(text) : text;
        } catch (err) {
            bubbleDiv.innerText = text;
        }
        
        // Ensure all markdown elements inside the newly generated bubble inherit the light color
        if (className === 'ai-message') {
            bubbleDiv.querySelectorAll('strong, em, h1, h2, h3, h4, li, p, code').forEach(child => {
                child.style.color = 'var(--text-main)';
            });
        }

        wrapperDiv.appendChild(bubbleDiv);
        chatBody.appendChild(wrapperDiv);
        chatBody.scrollTop = chatBody.scrollHeight;
    }

    function loadChatHistory() {
        fetch('/api/prepare/history')
            .then(res => {
                if(!res.ok) throw new Error("Network response not ok");
                return res.json();
            })
            .then(data => {
                historyList.innerHTML = '';
                if (data.length > 0) {
                    data.forEach(item => {
                        const historyItem = document.createElement('div');
                        historyItem.classList.add('history-item');
                        historyItem.textContent = item.summary;
                        historyList.appendChild(historyItem);
                    });
                } else {
                    historyList.innerHTML = '<div class="history-item">No chats yet.</div>';
                }
            })
            .catch(err => {
                console.warn("Could not load chat history:", err);
                // Keep the default 'No recent chats' message
            });
    }

    // --- Start Everything ---
    interviewFlow.init();
});
