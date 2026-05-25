// DOM Content Loaded Event
document.addEventListener('DOMContentLoaded', function () {
    initializeNavigation();
    initializeScrollEffects();
    initializeAnimations();
    initializeChatbotDemo();
    initializeTypingEffect();
    initializeCounterAnimation();
    initializeFAQ();
    initializeMatrixBackground();
    initialize3DEffects();
    initializeQuestionCards();
    initializeProgressStepper();
    initializeDarkModeToggle();
    initializeLoadingSpinners();
    initializeTypingAnimations();
});

// Navigation functionality
function initializeNavigation() {
    const navbar = document.querySelector('.navbar');
    const hamburger = document.querySelector('.hamburger');
    const navLinks = document.querySelector('.nav-links');

    // Navbar scroll effect
    window.addEventListener('scroll', function () {
        if (window.scrollY > 50) {
            navbar.style.background = '0 2px 20px rgba(0, 0, 0, 0.1)';
            navbar.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.1)';
        } else {
            navbar.style.background = '0 2px 20px rgba(0, 0, 0, 0.1)';
            navbar.style.boxShadow = 'none';
        }
    });

    // Mobile navigation toggle
    if (hamburger && navLinks) {
        hamburger.addEventListener('click', function () {
            hamburger.classList.toggle('active');
            navLinks.classList.toggle('active');
        });
    }

    // Smooth scrolling for navigation links
    const navLinksElements = document.querySelectorAll('a[href^="#"]');
    navLinksElements.forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);

            if (targetSection) {
                const offsetTop = targetSection.offsetTop - 70;
                window.scrollTo({
                    top: offsetTop,
                    behavior: 'smooth'
                });
            }

            // Close mobile menu if open
            if (navLinks.classList.contains('active')) {
                hamburger.classList.remove('active');
                navLinks.classList.remove('active');
            }
        });
    });
}

// Scroll effects and animations
function initializeScrollEffects() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
            }
        });
    }, observerOptions);

    // Observe elements for animation
    const animateElements = document.querySelectorAll('.feature-card, .step, .testimonial-card, .metric');
    animateElements.forEach(el => observer.observe(el));
}

// Initialize various animations
function initializeAnimations() {
    // Add animation classes to elements
    const style = document.createElement('style');
    style.textContent = `
        .feature-card, .step, .testimonial-card, .metric {
            opacity: 0;
            transform: translateY(30px);
            transition: opacity 0.6s ease-out, transform 0.6s ease-out;
        }
        
        .feature-card.animate-in, .step.animate-in, .testimonial-card.animate-in, .metric.animate-in {
            opacity: 1;
            transform: translateY(0);
        }
        
        .feature-card:nth-child(2) { transition-delay: 0.1s; }
        .feature-card:nth-child(3) { transition-delay: 0.2s; }
        .feature-card:nth-child(4) { transition-delay: 0.3s; }
        .feature-card:nth-child(5) { transition-delay: 0.4s; }
        .feature-card:nth-child(6) { transition-delay: 0.5s; }
        
        .step:nth-child(3) { transition-delay: 0.2s; }
        .step:nth-child(5) { transition-delay: 0.4s; }
        
        .metric:nth-child(2) { transition-delay: 0.1s; }
        .metric:nth-child(3) { transition-delay: 0.2s; }
        .metric:nth-child(4) { transition-delay: 0.3s; }
    `;
    document.head.appendChild(style);

    // Parallax effect for hero section
    window.addEventListener('scroll', function () {
        const scrolled = window.pageYOffset;
        const heroVisual = document.querySelector('.hero-visual');

        if (heroVisual) {
            const speed = scrolled * 0.5;
            heroVisual.style.transform = `translateY(${speed}px)`;
        }
    });

    // Floating cards animation enhancement
    const floatingCards = document.querySelectorAll('.floating-card');
    floatingCards.forEach((card, index) => {
        card.style.animationDelay = `${index * 0.5}s`;
    });
}

// Chatbot demo functionality
function initializeChatbotDemo() {
    const chatMessages = document.querySelector('.chat-messages');
    const typingMessage = document.querySelector('.typing-message');

    if (!chatMessages || !typingMessage) return;

    const messages = [
        {
            type: 'ai',
            content: "Hi! I'm your AI Interview Coach. How can I help you prepare today?",
            delay: 1000
        },
        {
            type: 'user',
            content: "I have a technical interview tomorrow. Can you help me practice?",
            delay: 2000
        },
        {
            type: 'ai',
            content: "Absolutely! Let's start with some common technical questions. What's your field of expertise?",
            delay: 3000
        },
        {
            type: 'user',
            content: "I'm a software engineer focusing on full-stack development.",
            delay: 4500
        },
        {
            type: 'ai',
            content: "Perfect! Let's practice with some JavaScript and system design questions. Ready to begin?",
            delay: 6000
        }
    ];

    let currentMessageIndex = 0;

    function addMessage() {
        if (currentMessageIndex >= messages.length) {
            // Reset after all messages
            setTimeout(() => {
                chatMessages.innerHTML = `
                    <div class="message ai-message">
                        <div class="message-content">
                            <p>Hi! I'm your AI Interview Coach. How can I help you prepare today?</p>
                        </div>
                        <span class="message-time">Just now</span>
                    </div>
                    <div class="message user-message">
                        <div class="message-content">
                            <p>I have a technical interview tomorrow. Can you help me practice?</p>
                        </div>
                        <span class="message-time">Just now</span>
                    </div>
                    <div class="message ai-message">
                        <div class="message-content">
                            <p>Absolutely! Let's start with some common technical questions. What's your field of expertise?</p>
                        </div>
                        <span class="message-time">Just now</span>
                    </div>
                    <div class="typing-message">
                        <div class="typing-dots">
                            <span></span>
                            <span></span>
                            <span></span>
                        </div>
                    </div>
                `;
                currentMessageIndex = 0;
                setTimeout(addMessage, 3000);
            }, 2000);
            return;
        }

        const message = messages[currentMessageIndex];

        // Show typing indicator first
        typingMessage.style.display = 'block';

        setTimeout(() => {
            // Hide typing indicator
            typingMessage.style.display = 'none';

            // Add new message
            const messageElement = document.createElement('div');
            messageElement.className = `message ${message.type}-message`;
            messageElement.innerHTML = `
                <div class="message-content">
                    <p>${message.content}</p>
                </div>
                <span class="message-time">Just now</span>
            `;

            if (typingMessage && typingMessage.parentNode === chatMessages) {
                chatMessages.insertBefore(messageElement, typingMessage);
            } else {
                chatMessages.appendChild(messageElement);
            }
            chatMessages.scrollTop = chatMessages.scrollHeight;

            currentMessageIndex++;

            // Schedule next message
            if (currentMessageIndex < messages.length) {
                setTimeout(addMessage, message.delay);
            } else {
                // Restart cycle
                setTimeout(addMessage, 3000);
            }
        }, 1500);
    }

    // Start the demo
    setTimeout(addMessage, 2000);
}

// Typing effect for hero section
function initializeTypingEffect() {
    const heroTitle = document.querySelector('.hero-title');
    if (!heroTitle) return;

    const text = heroTitle.textContent;
    heroTitle.textContent = '';

    let i = 0;
    function typeWriter() {
        if (i < text.length) {
            heroTitle.textContent += text.charAt(i);
            i++;
            setTimeout(typeWriter, 50);
        }
    }

    // Start typing effect after a short delay
    setTimeout(typeWriter, 500);
}

// Counter animation for metrics
function initializeCounterAnimation() {
    const counters = document.querySelectorAll('.metric-number, .stat-number');

    const observerOptions = {
        threshold: 0.5
    };

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting && !entry.target.classList.contains('counted')) {
                entry.target.classList.add('counted');
                animateCounter(entry.target);
            }
        });
    }, observerOptions);

    counters.forEach(counter => observer.observe(counter));
}



function animateCounter(element) {
    const target = element.textContent;
    const isPercentage = target.includes('%');
    const isPlus = target.includes('+');
    const isPluralTime = target.includes('/');

    let endValue;

    if (isPercentage) {
        endValue = parseInt(target.replace('%', ''));
    } else if (isPlus) {
        endValue = parseInt(target.replace(/[+,]/g, ''));
    } else if (isPluralTime) {
        // Handle "24/7" case
        element.textContent = target;
        return;
    } else {
        endValue = parseInt(target.replace(/[,]/g, ''));
    }

    let startValue = 0;
    const duration = 2000;
    const increment = endValue / (duration / 16);

    function updateCounter() {
        startValue += increment;

        if (startValue < endValue) {
            let displayValue = Math.floor(startValue);

            if (isPercentage) {
                element.textContent = displayValue + '%';
            } else if (isPlus) {
                if (displayValue >= 1000) {
                    displayValue = (displayValue / 1000).toFixed(0) + ',000';
                }
                element.textContent = displayValue + '+';
            } else {
                element.textContent = displayValue.toLocaleString();
            }

            requestAnimationFrame(updateCounter);
        } else {
            element.textContent = target;
        }
    }

    updateCounter();
}

// Add interactive button effects
document.addEventListener('click', function (e) {
    if (e.target.matches('.btn-primary, .btn-secondary')) {
        // Create ripple effect
        const button = e.target;
        const ripple = document.createElement('span');
        const rect = button.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;

        ripple.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            left: ${x}px;
            top: ${y}px;
            background: rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            transform: scale(0);
            animation: ripple 0.6s ease-out;
            pointer-events: none;
        `;

        button.style.position = 'relative';
        button.style.overflow = 'hidden';
        button.appendChild(ripple);

        // Add ripple animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes ripple {
                to {
                    transform: scale(2);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);

        setTimeout(() => {
            ripple.remove();
        }, 600);
    }
});

// Add loading states for buttons
function addLoadingState(button) {
    const originalText = button.innerHTML;
    button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
    button.disabled = true;

    setTimeout(() => {
        button.innerHTML = originalText;
        button.disabled = false;
    }, 2000);
}

// Handle form submissions (mock functionality)
document.addEventListener('click', function (e) {
    const target = e.target.closest('a[href="/register"], a[href="/login"]');
    if (target) {
        e.preventDefault();
        addLoadingState(target);

        // Mock redirect after loading
        setTimeout(() => {
            // Change this line to perform the redirect
            window.location.href = target.getAttribute('href');
        }, 2000);
    }
});

// Lazy loading for performance
function initializeLazyLoading() {
    const lazyElements = document.querySelectorAll('[data-lazy]');

    const lazyObserver = new IntersectionObserver(function (entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const element = entry.target;
                const src = element.getAttribute('data-lazy');
                element.src = src;
                element.removeAttribute('data-lazy');
                lazyObserver.unobserve(element);
            }
        });
    });

    lazyElements.forEach(el => lazyObserver.observe(el));
}

// Performance monitoring
function initializePerformanceMonitoring() {
    // Monitor page load time
    window.addEventListener('load', function () {
        const loadTime = performance.timing.loadEventEnd - performance.timing.navigationStart;
        console.log(`Page loaded in ${loadTime}ms`);

        // Send analytics (mock)
        if (loadTime > 3000) {
            console.warn('Page load time is slow:', loadTime + 'ms');
        }
    });
}

// Initialize additional features
initializeLazyLoading();
initializePerformanceMonitoring();

// FAQ functionality
function initializeFAQ() {
    const faqItems = document.querySelectorAll('.faq-item');

    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');

        question.addEventListener('click', function () {
            const isActive = item.classList.contains('active');

            // Close all FAQ items
            faqItems.forEach(otherItem => {
                otherItem.classList.remove('active');
            });

            // Open clicked item if it wasn't active
            if (!isActive) {
                item.classList.add('active');
            }
        });
    });
}

// Matrix-style background
function initializeMatrixBackground() {
    const matrixContainer = document.createElement('div');
    matrixContainer.className = 'matrix-bg';
    document.body.appendChild(matrixContainer);

    function createMatrixLine() {
        const line = document.createElement('div');
        line.className = 'matrix-line';
        line.style.left = Math.random() * 100 + '%';
        line.style.animationDelay = Math.random() * 2 + 's';
        line.style.animationDuration = (Math.random() * 3 + 2) + 's';

        matrixContainer.appendChild(line);

        // Remove line after animation
        setTimeout(() => {
            if (line.parentNode) {
                line.parentNode.removeChild(line);
            }
        }, 6000);
    }

    // Create matrix lines periodically
    setInterval(createMatrixLine, 200);

    // Create initial lines
    for (let i = 0; i < 20; i++) {
        setTimeout(createMatrixLine, i * 100);
    }
}

// Enhanced 3D Effects
function initialize3DEffects() {
    // Add particle effects to hero section
    createParticleSystem();

    // Add enhanced mouse tracking for 3D elements
    initializeMouseTracking();

    // Add glitch effects
    initializeGlitchEffects();
}

function createParticleSystem() {
    const heroSection = document.querySelector('.hero');
    if (!heroSection) return;

    const particleContainer = document.createElement('div');
    particleContainer.style.cssText = `
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 1;
    `;
    heroSection.appendChild(particleContainer);

    function createParticle() {
        const particle = document.createElement('div');
        particle.style.cssText = `
            position: absolute;
            width: 4px;
            height: 4px;
            background: radial-gradient(circle, #00d4ff, transparent);
            border-radius: 50%;
            opacity: 0;
            animation: particleFloat 8s linear infinite;
        `;

        const x = Math.random() * 100;
        const y = Math.random() * 100;
        const delay = Math.random() * 8;

        particle.style.left = x + '%';
        particle.style.top = y + '%';
        particle.style.animationDelay = delay + 's';

        particleContainer.appendChild(particle);

        setTimeout(() => {
            if (particle.parentNode) {
                particle.parentNode.removeChild(particle);
            }
        }, 8000);
    }

    // Add particle animation CSS
    const style = document.createElement('style');
    style.textContent = `
        @keyframes particleFloat {
            0% { opacity: 0; transform: translateY(0) scale(0); }
            10% { opacity: 1; transform: translateY(-20px) scale(1); }
            90% { opacity: 1; transform: translateY(-200px) scale(1); }
            100% { opacity: 0; transform: translateY(-220px) scale(0); }
        }
    `;
    document.head.appendChild(style);

    // Create particles periodically
    setInterval(createParticle, 300);
}

function initializeMouseTracking() {
    const cards = document.querySelectorAll('.feature-card, .metric, .testimonial-card');

    cards.forEach(card => {
        card.addEventListener('mousemove', function (e) {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateX = (y - centerY) / 10;
            const rotateY = (centerX - x) / 10;

            card.style.transform = `
                perspective(1000px) 
                rotateX(${rotateX}deg) 
                rotateY(${rotateY}deg) 
                translateY(-10px) 
                scale(1.02)
            `;
        });

        card.addEventListener('mouseleave', function () {
            card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0) scale(1)';
        });
    });
}

function initializeGlitchEffects() {
    const glitchElements = document.querySelectorAll('.hero-title, .section-header h2');

    glitchElements.forEach(element => {
        // Add glitch effect on random intervals
        setInterval(() => {
            if (Math.random() < 0.1) { // 10% chance
                element.style.animation = 'glitch 0.3s ease-in-out';

                setTimeout(() => {
                    element.style.animation = '';
                }, 300);
            }
        }, 5000);
    });

    // Add glitch animation CSS
    const style = document.createElement('style');
    style.textContent = `
        @keyframes glitch {
            0% { transform: translate(0); }
            20% { transform: translate(-2px, 2px); }
            40% { transform: translate(-2px, -2px); }
            60% { transform: translate(2px, 2px); }
            80% { transform: translate(2px, -2px); }
            100% { transform: translate(0); }
        }
    `;
    document.head.appendChild(style);
}

// Enhanced button interactions
function initializeEnhancedButtons() {
    const buttons = document.querySelectorAll('.btn-primary, .btn-secondary');

    buttons.forEach(button => {
        // Add pulsing effect
        button.addEventListener('mouseenter', function () {
            this.style.animation = 'pulse 0.6s ease-in-out';
        });

        button.addEventListener('mouseleave', function () {
            this.style.animation = '';
        });

        // Add click wave effect
        button.addEventListener('click', function (e) {
            const wave = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;

            wave.style.cssText = `
                position: absolute;
                width: ${size}px;
                height: ${size}px;
                left: ${x}px;
                top: ${y}px;
                background: radial-gradient(circle, rgba(255,255,255,0.3), transparent);
                border-radius: 50%;
                transform: scale(0);
                animation: wave 0.6s ease-out;
                pointer-events: none;
            `;

            this.appendChild(wave);

            setTimeout(() => {
                if (wave.parentNode) {
                    wave.parentNode.removeChild(wave);
                }
            }, 600);
        });
    });

    // Add wave animation CSS
    const style = document.createElement('style');
    style.textContent = `
        @keyframes wave {
            to { transform: scale(2); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
}

// Initialize enhanced button effects
document.addEventListener('DOMContentLoaded', function () {
    initializeEnhancedButtons();
});

// 3D Interactive Question Cards
function initializeQuestionCards() {
    const questionCards = document.querySelectorAll('.question-card');

    questionCards.forEach(card => {
        // Card flip functionality
        card.addEventListener('click', function () {
            this.classList.toggle('flipped');
        });

        // 3D tilt effect on mouse move
        card.addEventListener('mousemove', function (e) {
            const rect = this.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateX = (y - centerY) / 8;
            const rotateY = (centerX - x) / 8;

            this.style.transform = `
                perspective(1000px) 
                rotateX(${rotateX}deg) 
                rotateY(${rotateY}deg) 
                translateY(-10px) 
                scale(1.05)
            `;
        });

        card.addEventListener('mouseleave', function () {
            this.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0) scale(1)';
        });

        // Practice button functionality
        const practiceBtn = card.querySelector('.practice-btn');
        if (practiceBtn) {
            practiceBtn.addEventListener('click', function (e) {
                e.stopPropagation(); // Prevent card flip
                startPracticeSession(card);
            });
        }
    });
}

function startPracticeSession(card) {
    const question = card.getAttribute('data-question');
    const practiceBtn = card.querySelector('.practice-btn');
    const originalContent = practiceBtn.innerHTML;

    // Show loading spinner
    practiceBtn.innerHTML = '<div class="loading-spinner"></div> Analyzing...';
    practiceBtn.disabled = true;

    // Simulate practice session
    setTimeout(() => {
        practiceBtn.innerHTML = '<i class="fas fa-check"></i> Practice Complete!';
        practiceBtn.style.background = 'linear-gradient(135deg, #10b981, #059669)';

        // Advance progress
        updateProgressStepper();

        setTimeout(() => {
            practiceBtn.innerHTML = originalContent;
            practiceBtn.disabled = false;
            practiceBtn.style.background = '';
        }, 3000);
    }, 2000);
}

// Progress Stepper with 3D Effects
function initializeProgressStepper() {
    const steps = document.querySelectorAll('.step');
    const connectors = document.querySelectorAll('.step-connector');
    const progressFill = document.querySelector('.progress-fill');
    const progressText = document.querySelector('.progress-text');

    let currentStep = 1;

    window.updateProgressStepper = function () {
        if (currentStep < steps.length) {
            currentStep++;

            // Update steps
            steps.forEach((step, index) => {
                if (index < currentStep) {
                    step.classList.add('active');
                } else {
                    step.classList.remove('active');
                }
            });

            // Update connectors
            connectors.forEach((connector, index) => {
                if (index < currentStep - 1) {
                    connector.classList.add('active');
                } else {
                    connector.classList.remove('active');
                }
            });

            // Update progress bar
            const progress = (currentStep / steps.length) * 100;
            progressFill.style.width = progress + '%';
            progressText.textContent = Math.round(progress) + '% Complete';
        }
    };
}



// Loading Spinners
function initializeLoadingSpinners() {
    const buttons = document.querySelectorAll('.btn-primary, .btn-secondary, .practice-btn');

    buttons.forEach(button => {
        button.addEventListener('click', function (e) {
            // Skip if it's a navigation link
            if (this.href && (this.href.includes('#') || this.href.includes('/'))) {
                return;
            }

            // Skip submit buttons so they don't break form submissions
            if (this.type === 'submit' || this.classList.contains('start-quiz-btn')) {
                return;
            }

            e.preventDefault();
            const originalContent = this.innerHTML;

            // Show loading state
            this.innerHTML = '<div class="loading-spinner"></div> Loading...';
            this.disabled = true;

            // Simulate loading
            setTimeout(() => {
                this.innerHTML = originalContent;
                this.disabled = false;
            }, 2000);
        });
    });
}

// Typing Animations
function initializeTypingAnimations() {
    const typingElements = document.querySelectorAll('.hero-title, .chatbot-message');

    typingElements.forEach(element => {
        const text = element.textContent;
        element.textContent = '';
        element.classList.add('typing-text');

        let index = 0;
        const typeSpeed = 50;

        function typeText() {
            if (index < text.length) {
                element.textContent += text.charAt(index);
                index++;
                setTimeout(typeText, typeSpeed);
            } else {
                element.classList.remove('typing-text');
            }
        }

        // Start typing animation when element is in view
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    setTimeout(() => typeText(), 500);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });

        observer.observe(element);
    });
}

// Enhanced Chatbot Demo with typing
function enhanceChatbotDemo() {
    const chatMessages = document.querySelector('.chat-messages');
    const chatInput = document.querySelector('.chat-input input');
    const sendButton = document.querySelector('.send-button');

    if (!chatMessages || !chatInput || !sendButton) return;

    const responses = [
        "Great question! Let me help you prepare for that scenario...",
        "That's a common interview question. Here's how to approach it...",
        "I can see you're thinking strategically. Let's practice this together...",
        "Excellent! Now let's work on your delivery and confidence..."
    ];

    function addMessage(text, isUser = false) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${isUser ? 'user-message' : 'ai-message'}`;

        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';

        if (isUser) {
            messageContent.textContent = text;
            messageDiv.appendChild(messageContent);
            chatMessages.appendChild(messageDiv);
        } else {
            messageDiv.appendChild(messageContent);
            chatMessages.appendChild(messageDiv);

            // Typing animation for AI response
            let index = 0;
            function typeResponse() {
                if (index < text.length) {
                    messageContent.textContent += text.charAt(index);
                    index++;
                    setTimeout(typeResponse, 30);
                } else {
                    messageContent.classList.remove('typing-text');
                }
            }

            messageContent.classList.add('typing-text');
            typeResponse();
        }

        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function handleSend() {
        const message = chatInput.value.trim();
        if (message) {
            addMessage(message, true);
            chatInput.value = '';

            // Show loading
            setTimeout(() => {
                const response = responses[Math.floor(Math.random() * responses.length)];
                addMessage(response, false);
            }, 1000);
        }
    }

    sendButton.addEventListener('click', handleSend);
    chatInput.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') {
            handleSend();
        }
    });
}

// Enhanced 3D Card Interactions
function enhanceCardInteractions() {
    const cards = document.querySelectorAll('.feature-card, .metric, .testimonial-card, .faq-item');

    cards.forEach(card => {
        card.addEventListener('mouseenter', function () {
            this.style.transform = 'perspective(1000px) rotateX(-5deg) translateY(-10px) scale(1.05)';
            this.style.boxShadow = `
                0 20px 40px rgba(0, 0, 0, 0.3),
                0 15px 30px rgba(0, 212, 255, 0.2),
                0 0 50px rgba(0, 212, 255, 0.1)
            `;
        });

        card.addEventListener('mouseleave', function () {
            this.style.transform = 'perspective(1000px) rotateX(0deg) translateY(0) scale(1)';
            this.style.boxShadow = '';
        });

        // Add mouse tracking for more precise 3D effect
        card.addEventListener('mousemove', function (e) {
            const rect = this.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateX = (y - centerY) / 15;
            const rotateY = (centerX - x) / 15;

            this.style.transform = `
                perspective(1000px) 
                rotateX(${rotateX}deg) 
                rotateY(${rotateY}deg) 
                translateY(-10px) 
                scale(1.05)
            `;
        });
    });
}



// Enhanced Mobile Menu functionality
function initializeEnhancedMobileMenu() {
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const mobileMenu = document.getElementById('mobileMenu');
    const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');

    if (!mobileMenuToggle || !mobileMenu) return;

    // Toggle mobile menu
    mobileMenuToggle.addEventListener('click', function () {
        mobileMenuToggle.classList.toggle('active');
        mobileMenu.classList.toggle('active');

        // Prevent body scroll when menu is open
        if (mobileMenu.classList.contains('active')) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
    });

    // Close mobile menu when clicking on links
    mobileNavLinks.forEach(link => {
        link.addEventListener('click', function () {
            mobileMenuToggle.classList.remove('active');
            mobileMenu.classList.remove('active');
            document.body.style.overflow = '';
        });
    });

    // Close mobile menu when clicking outside
    document.addEventListener('click', function (e) {
        if (!mobileMenuToggle.contains(e.target) && !mobileMenu.contains(e.target)) {
            mobileMenuToggle.classList.remove('active');
            mobileMenu.classList.remove('active');
            document.body.style.overflow = '';
        }
    });

    // Handle window resize
    window.addEventListener('resize', function () {
        if (window.innerWidth > 768) {
            mobileMenuToggle.classList.remove('active');
            mobileMenu.classList.remove('active');
            document.body.style.overflow = '';
        }
    });
}

// Enhanced Navigation Scroll Effects
function initializeNavScrollEffects() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    let lastScrollY = window.scrollY;

    window.addEventListener('scroll', function () {
        const currentScrollY = window.scrollY;

        // Add/remove scrolled class for styling
        if (currentScrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }

        // Hide/show navbar on scroll
        if (currentScrollY > lastScrollY && currentScrollY > 100) {
            navbar.style.transform = 'translateY(-100%)';
        } else {
            navbar.style.transform = 'translateY(0)';
        }

        lastScrollY = currentScrollY;
    });
}

// Initialize enhanced features
document.addEventListener('DOMContentLoaded', function () {
    enhanceChatbotDemo();
    enhanceCardInteractions();
    initializeEnhancedMobileMenu();
    initializeNavScrollEffects();
});
/**
 * This script powers the entire quiz functionality, from topic selection
 * to fetching questions from the backend, submitting answers, and displaying results.
 */
document.addEventListener('DOMContentLoaded', () => {

    // --- Element References ---
    // Get references to the main page sections.
    const selectionContainer = document.getElementById('quiz-selection-container');
    const activeContainer = document.getElementById('quiz-active-container');
    const resultsContainer = document.getElementById('quiz-results-container');

    // Get references to all buttons and dynamic content areas.
    const startButtons = document.querySelectorAll('.start-quiz-btn');
    const quizForm = document.getElementById('quiz-form');
    const retakeQuizButton = document.getElementById('retake-quiz-btn');
    const quizTopicTitle = document.getElementById('quiz-topic-title');
    const questionsWrapper = document.getElementById('quiz-questions-wrapper');

    // --- Event Listeners ---

    /**
     * Attaches a 'click' event listener to each "Start Quiz" button.
     */
    startButtons.forEach(button => {
        button.addEventListener('click', (event) => {
            // Find the topic from the data-topic attribute of the clicked button.
            const topic = event.target.closest('.start-quiz-btn').dataset.topic;
            startQuiz(topic);
        });
    });

    /**
     * Listens for the form submission to grade the quiz.
     */
    quizForm.addEventListener('submit', (event) => {
        event.preventDefault(); // Prevents the default browser refresh on form submission.
        submitAndGradeQuiz();
    });

    /**
     * Listens for a click on the "Take Another Quiz" button on the results page.
     */
    retakeQuizButton.addEventListener('click', () => {
        // Hide results and show the main selection screen again.
        resultsContainer.classList.add('hidden');
        selectionContainer.classList.remove('hidden');
    });


    // --- Core Functions ---

    /**
     * Initiates the quiz for a given topic.
     * @param {string} topic - The selected quiz topic (e.g., "Software Engineering").
     */
    async function startQuiz(topic) {
        quizTopicTitle.innerText = `Loading ${topic} Quiz...`;

        // Show the active quiz container and hide the others.
        selectionContainer.classList.add('hidden');
        resultsContainer.classList.add('hidden');
        activeContainer.classList.remove('hidden');
        questionsWrapper.innerHTML = '<div class="loader"></div>'; // Show a loading spinner.

        try {
            // This is the API call to your Flask backend (app.py).
            const response = await fetch('/api/quiz', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ topic: topic }),
            });

            if (!response.ok) {
                throw new Error(`Network response was not ok: ${response.statusText}`);
            }

            const questions = await response.json();

            if (questions.error) {
                throw new Error(questions.error);
            }

            quizTopicTitle.innerText = `${topic} Quiz`;
            displayQuestions(questions);

        } catch (error) {
            console.error('Error fetching quiz questions:', error);
            questionsWrapper.innerHTML = `<p class="error-message">Could not load quiz. ${error.message}. Please try again later.</p>`;
        }
    }

    /**
     * Renders the fetched questions and adds event listeners for option selection.
     * @param {Array} questions - An array of question objects from the API.
     */
    function displayQuestions(questions) {
        questionsWrapper.innerHTML = ''; // Clear the loader.

        // Disable submit button initially
        const submitButton = quizForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;

        // Keep track of answered questions
        const answeredQuestions = new Set();

        questions.forEach((q, index) => {
            const questionBlock = document.createElement('div');
            questionBlock.classList.add('question-card');

            const optionsHTML = q.options.map((option, optionIndex) => {
                const optionLetter = String.fromCharCode(65 + optionIndex);
                return `
                    <label class="option-label">
                        <input type="radio" name="question-${index}" value="${optionLetter}" required>
                        <span>${optionLetter}. ${option}</span>
                    </label>
                `;
            }).join('');

            questionBlock.innerHTML = `
                <div class="question-text">Q${index + 1}. ${q.question}</div>
                <div class="options-container">${optionsHTML}</div>
            `;

            const optionsContainer = questionBlock.querySelector('.options-container');

            optionsContainer.addEventListener('click', (event) => {
                const selectedLabel = event.target.closest('.option-label');
                if (!selectedLabel) return;

                const allLabelsInBlock = optionsContainer.querySelectorAll('.option-label');
                allLabelsInBlock.forEach(label => {
                    label.classList.remove('selected');
                });

                selectedLabel.classList.add('selected');
                
                // Track that this question was answered
                answeredQuestions.add(index);
                
                // Enable submit button if all questions answered (expecting 5)
                if (answeredQuestions.size === questions.length) {
                    submitButton.disabled = false;
                }
            });

            questionsWrapper.appendChild(questionBlock);
        });
    }

    /**
     * Gathers user answers, sends them to the backend for grading, and displays the results.
     */
    async function submitAndGradeQuiz() {
        const formData = new FormData(quizForm);
        const userAnswers = {};
        for (const [key, value] of formData.entries()) {
            const questionIndex = key.split('-')[1];
            userAnswers[questionIndex] = value;
        }

        // Show loading state
        const submitButton = quizForm.querySelector('button[type="submit"]');
        const originalButtonText = submitButton.innerHTML;
        submitButton.innerHTML = '<div class="loading-spinner"></div> Submitting...';
        submitButton.disabled = true;

        try {
            const response = await fetch('/api/submit_quiz', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ answers: userAnswers }),
            });

            const results = await response.json();

            if (!response.ok) {
                // Handle specific error messages from backend
                const errorMessage = results.error || 'Failed to submit quiz.';
                throw new Error(errorMessage);
            }

            // Check if results contain error
            if (results.error) {
                throw new Error(results.error);
            }

            // Display results directly instead of redirecting
            displayResults(results);

        } catch (error) {
            console.error('Error submitting quiz:', error);

            // Show specific error message
            let errorMessage = 'An error occurred while submitting your answers. Please try again.';

            if (error.message.includes('AI model is not configured')) {
                errorMessage = 'Quiz service is temporarily unavailable. Please contact support or try again later.';
            } else if (error.message.includes('Quiz session not found')) {
                errorMessage = 'Your quiz session has expired. Please start a new quiz.';
            } else if (error.message.includes('Missing questions or answers')) {
                errorMessage = 'Please make sure you have answered all questions before submitting.';
            } else if (error.message) {
                errorMessage = error.message;
            }

            alert(errorMessage);

            // Reset button state
            submitButton.innerHTML = originalButtonText;
            submitButton.disabled = false;
        }
    }

    /**
     * Displays the final results on the page.
     * @param {object} results - The results object from the backend.
     */
    function displayResults(results) {
        document.getElementById('score-value').innerText = results.score;
        document.getElementById('correct-count').innerText = results.correct_count;
        document.getElementById('total-questions').innerText = results.total_questions;
        
        // Custom Performance Message
        let aiFeedbackText = results.feedback;
        const scorePercentage = results.score;
        if (scorePercentage === 100) {
            aiFeedbackText = "🎉 Excellent! You mastered this topic. " + aiFeedbackText;
        } else if (scorePercentage >= 60) {
            aiFeedbackText = "👍 Good job! You have a solid understanding. " + aiFeedbackText;
        } else {
            aiFeedbackText = "📘 Needs Improvement. Review the explanations below. " + aiFeedbackText;
        }
        document.getElementById('ai-feedback').innerText = aiFeedbackText;

        const scoreBarFill = document.getElementById('score-bar-fill');
        if (scoreBarFill) {
            scoreBarFill.style.width = `${results.score}%`;
        }

        // Display detailed breakdown with explanations
        const breakdownContainer = document.getElementById('results-breakdown');
        if (breakdownContainer) {
            breakdownContainer.innerHTML = '';

            if (results.results && results.results.length > 0) {
                const breakdownTitle = document.createElement('h3');
                breakdownTitle.textContent = 'Detailed Solutions';
                breakdownTitle.style.marginTop = '30px';
                breakdownTitle.style.marginBottom = '20px';
                breakdownContainer.appendChild(breakdownTitle);

                results.results.forEach((result, index) => {
                    const questionDiv = document.createElement('div');
                    questionDiv.className = 'question-card';
                    questionDiv.style.marginBottom = '30px';

                    const questionNumber = document.createElement('div');
                    questionNumber.className = 'question-text';
                    questionNumber.textContent = `Q${index + 1}. ${result.question}`;
                    
                    // Options Container
                    const optionsDiv = document.createElement('div');
                    optionsDiv.className = 'options-container';
                    
                    // Render Options
                    result.options.forEach((optText, optIdx) => {
                        const optLetter = String.fromCharCode(65 + optIdx);
                        const optElement = document.createElement('div');
                        optElement.className = 'option-label';
                        optElement.innerHTML = `<span>${optLetter}. ${optText}</span>`;
                        
                        // Apply Colors
                        if (optLetter === result.correct_answer) {
                            optElement.classList.add('correct-answer');
                        } else if (optLetter === result.user_answer && !result.is_correct) {
                            optElement.classList.add('wrong-answer');
                        }
                        
                        optionsDiv.appendChild(optElement);
                    });

                    // Explanation Box
                    const explanationBox = document.createElement('div');
                    explanationBox.className = 'explanation-box';
                    explanationBox.innerHTML = `<strong>Explanation:</strong> ${result.explanation}`;

                    questionDiv.appendChild(questionNumber);
                    questionDiv.appendChild(optionsDiv);
                    questionDiv.appendChild(explanationBox);
                    breakdownContainer.appendChild(questionDiv);
                });
            }
        }

        // Hide active container and show results container
        const activeContainer = document.getElementById('quiz-active-container');
        const resultsContainer = document.getElementById('quiz-results-container');
        activeContainer.classList.add('hidden');
        resultsContainer.classList.remove('hidden');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
