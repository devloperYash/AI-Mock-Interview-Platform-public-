document.addEventListener('DOMContentLoaded', () => {

    // Guard: only run on the quiz page
    if (!document.getElementById('quiz-form')) return;

    const selectionContainer  = document.getElementById('quiz-selection-container');
    const activeContainer     = document.getElementById('quiz-active-container');
    const resultsContainer    = document.getElementById('quiz-results-container');

    const startButtons        = document.querySelectorAll('.start-quiz-btn');
    const quizForm            = document.getElementById('quiz-form');
    const retakeQuizButton    = document.getElementById('retake-quiz-btn');
    const quizTopicTitle      = document.getElementById('quiz-topic-title');
    const questionsWrapper    = document.getElementById('quiz-questions-wrapper');
    const submitBtn           = document.getElementById('quiz-submit-btn');
    const progressFill        = document.getElementById('quiz-progress-fill');

    // ---- Event Listeners ----

    startButtons.forEach(button => {
        button.addEventListener('click', (e) => {
            const topic = e.target.closest('.start-quiz-btn').dataset.topic;
            startQuiz(topic);
        });
    });

    quizForm.addEventListener('submit', (e) => {
        e.preventDefault();
        submitAndGradeQuiz();
    });

    retakeQuizButton.addEventListener('click', () => {
        resultsContainer.classList.add('hidden');
        selectionContainer.classList.remove('hidden');
    });

    // ---- Core Functions ----

    async function startQuiz(topic) {
        quizTopicTitle.innerText = `${topic} Quiz`;

        selectionContainer.classList.add('hidden');
        resultsContainer.classList.add('hidden');
        activeContainer.classList.remove('hidden');

        questionsWrapper.innerHTML = `
            <div style="text-align:center; padding: 56px 0; color: rgba(255,255,255,0.4);">
                <i class="fas fa-spinner fa-spin" style="font-size: 1.8rem; margin-bottom: 14px; display:block; color: #818cf8;"></i>
                <span style="font-size: 0.9rem;">Generating your questions...</span>
            </div>`;

        submitBtn.disabled = true;
        if (progressFill) progressFill.style.width = '0%';

        try {
            const response = await fetch('/api/quiz', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ topic }),
            });

            if (!response.ok) throw new Error(`Server error: ${response.statusText}`);

            const questions = await response.json();
            if (questions.error) throw new Error(questions.error);

            displayQuestions(questions);

        } catch (error) {
            console.error('Error fetching quiz:', error);
            questionsWrapper.innerHTML = `
                <div style="text-align:center; padding:40px; color: #f87171;">
                    <i class="fas fa-exclamation-circle" style="font-size:1.5rem; margin-bottom:10px; display:block;"></i>
                    Could not load quiz. ${error.message}
                </div>`;
        }
    }

    function displayQuestions(questions) {
        questionsWrapper.innerHTML = '';
        submitBtn.disabled = true;

        const answeredQuestions = new Set();
        const totalQ = questions.length;

        function updateProgress() {
            const pct = (answeredQuestions.size / totalQ) * 100;
            if (progressFill) progressFill.style.width = pct + '%';
            if (answeredQuestions.size === totalQ) {
                submitBtn.disabled = false;
            }
        }

        questions.forEach((q, index) => {
            const block = document.createElement('div');
            block.classList.add('quiz-q-block');
            block.id = `question-block-${index}`;

            const optionsHTML = q.options.map((option, i) => {
                const letter = String.fromCharCode(65 + i);
                return `
                    <label class="option-label" data-index="${index}" data-letter="${letter}">
                        <input type="radio" name="question-${index}" value="${letter}">
                        <div class="option-letter">${letter}</div>
                        <span class="option-text">${option}</span>
                    </label>`;
            }).join('');

            block.innerHTML = `
                <span class="question-label">Question ${index + 1} of ${totalQ}</span>
                <div class="question-text">${q.question}</div>
                <div class="options-container">${optionsHTML}</div>`;

            const optionsContainer = block.querySelector('.options-container');

            optionsContainer.addEventListener('click', (e) => {
                const label = e.target.closest('.option-label');
                if (!label) return;

                const radio = label.querySelector('input[type="radio"]');
                if (radio) radio.checked = true;

                optionsContainer.querySelectorAll('.option-label').forEach(l => l.classList.remove('selected'));
                label.classList.add('selected');

                answeredQuestions.add(index);
                block.classList.add('answered');
                updateProgress();
            });

            questionsWrapper.appendChild(block);
        });
    }

    async function submitAndGradeQuiz() {
        const formData    = new FormData(quizForm);
        const userAnswers = {};
        for (const [key, value] of formData.entries()) {
            userAnswers[key.split('-')[1]] = value;
        }

        const original = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
        submitBtn.disabled = true;

        try {
            const response = await fetch('/api/submit_quiz', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ answers: userAnswers }),
            });

            const results = await response.json();
            if (!response.ok) throw new Error(results.error || 'Failed to submit quiz.');
            if (results.error) throw new Error(results.error);

            displayResults(results);

        } catch (error) {
            console.error('Submit error:', error);
            let msg = error.message.includes('Quiz session not found')
                ? 'Quiz session expired. Please start a new quiz.'
                : error.message || 'An error occurred. Please try again.';
            alert(msg);
            submitBtn.innerHTML = original;
            submitBtn.disabled = false;
        }
    }

    function displayResults(results) {
        const score        = results.score;
        const correctCount = results.correct_count;
        const totalQ       = results.total_questions;
        const wrongCount   = totalQ - correctCount;

        // Score values
        document.getElementById('score-value').innerText  = score;
        document.getElementById('correct-count').innerText = correctCount;
        document.getElementById('wrong-count').innerText   = wrongCount;
        document.getElementById('total-questions').innerText = totalQ;

        // Animated conic-gradient ring
        const ring = document.getElementById('score-ring-bg');
        if (ring) {
            const deg = Math.round((score / 100) * 360);
            const color = score >= 80 ? '#10b981' : score >= 60 ? '#818cf8' : '#ef4444';
            ring.style.background = `conic-gradient(${color} ${deg}deg, rgba(255,255,255,0.07) ${deg}deg)`;
        }

        // Result title + emoji
        let emoji = '📘', title = 'Keep Practicing!';
        if (score === 100) { emoji = '🎉'; title = 'Perfect Score!'; }
        else if (score >= 80) { emoji = '🏆'; title = 'Excellent Work!'; }
        else if (score >= 60) { emoji = '👍'; title = 'Good Job!'; }

        const titleEl = document.getElementById('result-title');
        if (titleEl) titleEl.innerText = `${emoji} ${title}`;

        // AI feedback
        const feedbackEl = document.getElementById('ai-feedback');
        if (feedbackEl) feedbackEl.innerText = results.feedback || '';

        // Detailed breakdown
        const breakdown = document.getElementById('results-breakdown');
        if (breakdown && results.results && results.results.length > 0) {
            breakdown.innerHTML = '';

            results.results.forEach((result, index) => {
                const block = document.createElement('div');
                block.className = 'quiz-q-block';
                block.style.marginBottom = '16px';

                const qLabel = document.createElement('span');
                qLabel.className = 'question-label';
                qLabel.textContent = `Question ${index + 1}`;

                const qText = document.createElement('div');
                qText.className = 'question-text';
                qText.textContent = result.question;

                const optionsDiv = document.createElement('div');
                optionsDiv.className = 'options-container';

                result.options.forEach((optText, i) => {
                    const letter = String.fromCharCode(65 + i);
                    const opt = document.createElement('div');
                    opt.className = 'option-label';
                    opt.style.cursor = 'default';
                    opt.innerHTML = `<div class="option-letter">${letter}</div><span class="option-text">${optText}</span>`;

                    if (letter === result.correct_answer) {
                        opt.classList.add('correct-answer');
                    } else if (letter === result.user_answer && !result.is_correct) {
                        opt.classList.add('wrong-answer');
                    }

                    optionsDiv.appendChild(opt);
                });

                const expBox = document.createElement('div');
                expBox.className = 'explanation-box';
                expBox.innerHTML = `<strong>Explanation</strong>${result.explanation || 'No explanation available.'}`;

                block.appendChild(qLabel);
                block.appendChild(qText);
                block.appendChild(optionsDiv);
                block.appendChild(expBox);
                breakdown.appendChild(block);
            });
        }

        activeContainer.classList.add('hidden');
        resultsContainer.classList.remove('hidden');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

});
