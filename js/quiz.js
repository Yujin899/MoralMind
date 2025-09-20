// Quiz management
class QuizManager {
    constructor() {
        this.quizListModal = document.getElementById('quizListModal');
        this.quizListTitle = document.getElementById('quizListTitle');
        this.quizList = document.getElementById('quizList');
        this.closeQuizListModal = document.getElementById('closeQuizListModal');
        this.loadingSpinner = document.getElementById('loadingSpinner');
        this.currentSubject = null;
        this.init();
    }

    init() {
        // Set up event listeners
        this.closeQuizListModal.addEventListener('click', () => this.hideQuizListModal());
        this.quizListModal.addEventListener('click', (e) => {
            if (e.target === this.quizListModal) {
                this.hideQuizListModal();
            }
        });

        // Subject card click handlers are now managed by subjects.js
    }

    showQuizList(subject) {
        if (!window.authManager.isSignedIn()) {
            alert('Please sign in to access quizzes.');
            return;
        }

        this.currentSubject = subject;
        this.quizListTitle.textContent = this.getSubjectDisplayName(subject);
        this.showLoadingSpinner();

        // Fetch quizzes for the subject
        this.fetchQuizzes(subject).then(quizzes => {
            this.populateQuizList(quizzes);
            this.hideLoadingSpinner();
            this.quizListModal.classList.remove('hidden');
        }).catch(error => {
            console.error('Error fetching quizzes:', error);
            this.hideLoadingSpinner();
            alert('Failed to load quizzes. Please try again.');
        });
    }

    async fetchQuizzes(subject) {
        try {
            const snapshot = await db.collection('subjects').doc(subject).collection('quizzes').get();
            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            console.error('Error fetching quizzes:', error);
            throw error;
        }
    }

    populateQuizList(quizzes) {
        this.quizList.innerHTML = '';
        
        if (quizzes.length === 0) {
            this.quizList.innerHTML = '<p class="text-center text-gray-500 dark:text-gray-400">No quizzes available for this subject.</p>';
            return;
        }

        quizzes.forEach(quiz => {
            const quizItem = document.createElement('div');
            quizItem.className = 'p-4 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer transition-colors';
            quizItem.innerHTML = `
                <div class="flex justify-between items-center">
                    <div>
                        <h4 class="font-semibold">${quiz.title}</h4>
                        <p class="text-sm text-gray-600 dark:text-gray-400">${quiz.description || 'Test your knowledge'}</p>
                    </div>
                    <div class="text-right">
                        <span class="text-sm text-gray-500 dark:text-gray-400">${quiz.questionCount || 0} questions</span>
                        <i class="fas fa-chevron-right ml-2"></i>
                    </div>
                </div>
            `;
            quizItem.addEventListener('click', () => this.startQuiz(quiz));
            this.quizList.appendChild(quizItem);
        });
    }

    startQuiz(quiz) {
        this.hideQuizListModal();
        this.showQuizPage(quiz);
    }

    showQuizPage(quiz) {
        // Create quiz page HTML
        const quizPageHTML = `
            <div class="fixed inset-0 bg-gray-50 dark:bg-gray-900 z-50 overflow-y-auto">
                <div class="max-w-6xl mx-auto p-6">
                    <!-- Quiz Header -->
                    <div class="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-6">
                            <div class="flex justify-between items-center mb-4">
                                <h2 class="text-2xl font-bold">${quiz.title}</h2>
                                <div class="flex items-center space-x-4">
                                    <!-- Power-ups -->
                                    <div class="flex items-center space-x-2">
                                        <button id="useAnswerBtn" class="power-up-button bg-yellow-500 text-white p-2 rounded-lg shadow-lg hover:bg-yellow-600 transition-colors" title="Use Answer (10 🪙)">
                                            <i class="fas fa-lightbulb"></i>
                                        </button>
                                        <button id="skipQuestionBtn" class="power-up-button bg-red-500 text-white p-2 rounded-lg shadow-lg hover:bg-red-600 transition-colors" title="Skip Question (15 🪙)">
                                            <i class="fas fa-forward"></i>
                                        </button>
                                        <button id="extendTimeBtn" class="power-up-button bg-green-500 text-white p-2 rounded-lg shadow-lg hover:bg-green-600 transition-colors" title="Extend Time (12 🪙)">
                                            <i class="fas fa-clock"></i>
                                        </button>
                                    </div>
                                    
                                    <button id="toggleSidebar" class="bg-blue-600 text-white p-2 rounded-lg shadow-lg hover:bg-blue-700 transition-colors lg:hidden">
                                        <i class="fas fa-bars"></i>
                                    </button>
                                    <div class="text-right">
                                        <div id="timer" class="text-2xl font-bold text-blue-600">00:00</div>
                                        <div class="text-sm text-gray-500">Time Remaining</div>
                                    </div>
                                    <button id="closeQuizBtn" class="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                                        <i class="fas fa-times text-xl"></i>
                                    </button>
                                </div>
                            </div>
                        <div class="flex justify-between items-center text-sm text-gray-600 dark:text-gray-400 mb-4">
                            <span>Subject: ${this.getSubjectDisplayName(this.currentSubject)}</span>
                            <span id="questionCounter">Question 1 of ${quiz.questions ? quiz.questions.length : 0}</span>
                        </div>
                        <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                            <div id="progressBar" class="bg-blue-600 h-2 rounded-full transition-all duration-300" style="width: 0%"></div>
                        </div>
                    </div>

                    <div class="flex">
                        <!-- Question Navigation Sidebar -->
                        <div id="questionSidebar" class="w-80 bg-white dark:bg-gray-800 rounded-xl shadow-lg p-4 mr-6 hidden lg:block">
                            <div class="flex justify-between items-center mb-4">
                                <h3 class="font-semibold text-lg">Questions</h3>
                            </div>
                            <div id="questionNav" class="grid grid-cols-5 gap-2 max-h-96 overflow-y-auto">
                                <!-- Question numbers will be generated here -->
                            </div>
                        </div>

                        <!-- Mobile Sidebar (Fixed) -->
                        <div id="mobileSidebar" class="fixed top-0 left-0 h-full w-80 bg-white dark:bg-gray-800 shadow-xl transform -translate-x-full transition-transform duration-300 ease-in-out z-40 lg:hidden">
                            <div class="p-4 h-full flex flex-col">
                                <div class="flex justify-between items-center mb-4">
                                    <h3 class="font-semibold text-lg">Questions</h3>
                                    <button id="closeSidebar" class="text-gray-500 hover:text-gray-700 p-1">
                                        <i class="fas fa-times text-xl"></i>
                                    </button>
                                </div>
                                <div id="mobileQuestionNav" class="grid grid-cols-5 gap-2 flex-1 overflow-y-auto">
                                    <!-- Question numbers will be generated here -->
                                </div>
                            </div>
                        </div>


                        <!-- Overlay for mobile -->
                        <div id="sidebarOverlay" class="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden hidden"></div>

                        <!-- Quiz Content -->
                        <div class="flex-1">
                            <div id="quizContent" class="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                                <!-- Questions will be loaded here -->
                            </div>

                            <!-- Quiz Navigation -->
                            <div class="flex justify-between items-center mt-6">
                                <button id="prevQuestionBtn" class="px-6 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed" disabled>
                                    <i class="fas fa-arrow-left mr-2"></i>Previous
                                </button>
                                <div class="flex space-x-2">
                                    <button id="nextQuestionBtn" class="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                                        Next<i class="fas fa-arrow-right ml-2"></i>
                                    </button>
                                    <button id="submitQuizBtn" class="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 hidden">
                                        <i class="fas fa-check mr-2"></i>Submit Quiz
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Add quiz page to body
        document.body.insertAdjacentHTML('beforeend', quizPageHTML);

        // Set up quiz page event listeners
        this.setupQuizPageEventListeners(quiz);
        this.loadQuizQuestions(quiz);
    }

    setupQuizPageEventListeners(quiz) {
        const closeQuizBtn = document.getElementById('closeQuizBtn');
        const prevQuestionBtn = document.getElementById('prevQuestionBtn');
        const nextQuestionBtn = document.getElementById('nextQuestionBtn');
        const submitQuizBtn = document.getElementById('submitQuizBtn');
        const toggleSidebar = document.getElementById('toggleSidebar');
        const closeSidebar = document.getElementById('closeSidebar');

        closeQuizBtn.addEventListener('click', () => this.closeQuizPage());
        prevQuestionBtn.addEventListener('click', () => this.previousQuestion());
        nextQuestionBtn.addEventListener('click', () => this.nextQuestion());
        submitQuizBtn.addEventListener('click', () => this.submitQuiz(quiz));
        
        // Sidebar toggle functionality
        toggleSidebar.addEventListener('click', () => this.toggleSidebar());
        closeSidebar.addEventListener('click', () => this.closeSidebar());
        
        // Power-up event listeners
        const useAnswerBtn = document.getElementById('useAnswerBtn');
        const skipQuestionBtn = document.getElementById('skipQuestionBtn');
        const extendTimeBtn = document.getElementById('extendTimeBtn');
        
        if (useAnswerBtn) useAnswerBtn.addEventListener('click', () => this.useAnswer());
        if (skipQuestionBtn) skipQuestionBtn.addEventListener('click', () => this.skipQuestion());
        if (extendTimeBtn) extendTimeBtn.addEventListener('click', () => this.extendTime());
        
        // Initialize power-up buttons
        this.updatePowerUpButtons();
        
        // Overlay click to close sidebar
        const overlay = document.getElementById('sidebarOverlay');
        if (overlay) {
            overlay.addEventListener('click', () => this.closeSidebar());
        }

        // Store references for quiz navigation
        this.quiz = quiz; // Store quiz reference for persistence
        this.currentQuestionIndex = 0;
        this.userAnswers = {};
        this.wrongAnswers = {}; // Track wrong answers for navigation display
        this.totalQuestions = quiz.questions ? quiz.questions.length : 0;
        this.currentQuizQuestions = quiz.questions || [];
        this.quizStartTime = Date.now();
        this.timerInterval = null;
        this.timeLimit = (quiz.timeLimit || 30) * 60; // Use admin-set time or default 30 minutes
        this.timeRemaining = this.timeLimit;
        
        // Check for existing quiz progress
        this.restoreQuizProgress();
        
        // Start timer
        this.startTimer();
        
        // Generate question navigation
        this.generateQuestionNavigation();
    }

    loadQuizQuestions(quiz) {
        if (!quiz.questions || quiz.questions.length === 0) {
            document.getElementById('quizContent').innerHTML = '<p class="text-center text-gray-500">No questions available for this quiz.</p>';
            return;
        }

        this.displayQuestion(quiz.questions[0], 0);
    }

    startTimer() {
        this.timerInterval = setInterval(() => {
            this.timeRemaining--;
            this.updateTimerDisplay();
            
            if (this.timeRemaining <= 0) {
                this.timeUp();
            }
        }, 1000);
    }

    updateTimerDisplay() {
        const timerElement = document.getElementById('timer');
        if (timerElement) {
            const minutes = Math.floor(this.timeRemaining / 60);
            const seconds = this.timeRemaining % 60;
            timerElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            
            // Change color when time is running low
            if (this.timeRemaining <= 300) { // 5 minutes
                timerElement.className = 'text-2xl font-bold text-red-600';
            } else if (this.timeRemaining <= 600) { // 10 minutes
                timerElement.className = 'text-2xl font-bold text-yellow-600';
            } else {
                timerElement.className = 'text-2xl font-bold text-blue-600';
            }
        }
        
        // Save progress every 30 seconds
        if (this.timeRemaining % 30 === 0) {
            this.saveQuizProgress();
        }
    }

    timeUp() {
        clearInterval(this.timerInterval);
        alert('Time\'s up! Your quiz will be submitted automatically.');
        this.submitQuiz({ questions: this.currentQuizQuestions });
    }

    generateQuestionNavigation() {
        const questionNav = document.getElementById('questionNav');
        const mobileQuestionNav = document.getElementById('mobileQuestionNav');
        
        if (!questionNav || !mobileQuestionNav) return;

        // Clear both containers
        questionNav.innerHTML = '';
        mobileQuestionNav.innerHTML = '';
        
        for (let i = 0; i < this.totalQuestions; i++) {
            // Desktop button
            const desktopBtn = document.createElement('button');
            desktopBtn.className = 'w-12 h-12 rounded-lg text-sm font-medium transition-all duration-200 hover:scale-105';
            desktopBtn.textContent = i + 1;
            desktopBtn.setAttribute('data-question', i);
            
            // Mobile button
            const mobileBtn = document.createElement('button');
            mobileBtn.className = 'w-12 h-12 rounded-lg text-sm font-medium transition-all duration-200 hover:scale-105';
            mobileBtn.textContent = i + 1;
            mobileBtn.setAttribute('data-question', i);
            
            // Set initial state for both
            this.updateQuestionNavButton(desktopBtn, i);
            this.updateQuestionNavButton(mobileBtn, i);
            
            // Add click handlers
            desktopBtn.addEventListener('click', () => {
                this.goToQuestion(i);
            });
            
            mobileBtn.addEventListener('click', () => {
                this.goToQuestion(i);
                this.closeSidebar(); // Close sidebar after selecting question on mobile
            });
            
            questionNav.appendChild(desktopBtn);
            mobileQuestionNav.appendChild(mobileBtn);
        }
    }

    toggleSidebar() {
        const mobileSidebar = document.getElementById('mobileSidebar');
        const overlay = document.getElementById('sidebarOverlay');
        
        if (mobileSidebar) {
            mobileSidebar.classList.toggle('-translate-x-full');
            if (overlay) {
                overlay.classList.toggle('hidden');
            }
        }
    }

    closeSidebar() {
        const mobileSidebar = document.getElementById('mobileSidebar');
        const overlay = document.getElementById('sidebarOverlay');
        
        if (mobileSidebar) {
            mobileSidebar.classList.add('-translate-x-full');
            if (overlay) {
                overlay.classList.add('hidden');
            }
        }
    }

    updateQuestionNavButton(button, questionIndex) {
        const isAnswered = this.userAnswers[questionIndex] !== undefined;
        const isCurrent = questionIndex === this.currentQuestionIndex;
        const isWrong = this.wrongAnswers[questionIndex] === true;
        
        if (isCurrent) {
            button.className = 'w-12 h-12 rounded-lg text-sm font-medium bg-blue-600 text-white shadow-lg';
        } else if (isAnswered && isWrong) {
            button.className = 'w-12 h-12 rounded-lg text-sm font-medium bg-red-500 text-white shadow-md';
        } else if (isAnswered) {
            button.className = 'w-12 h-12 rounded-lg text-sm font-medium bg-green-500 text-white shadow-md';
        } else {
            button.className = 'w-12 h-12 rounded-lg text-sm font-medium bg-gray-200 text-gray-700 hover:bg-gray-300 hover:scale-105 transition-all duration-200';
        }
    }

    goToQuestion(questionIndex) {
        if (questionIndex >= 0 && questionIndex < this.totalQuestions) {
            this.currentQuestionIndex = questionIndex;
            this.displayQuestion(this.currentQuizQuestions[questionIndex], questionIndex);
            this.updateQuestionNavigation();
            
            // Save progress after navigation
            this.saveQuizProgress();
        }
    }

    updateQuestionNavigation() {
        // Update desktop navigation buttons
        const desktopButtons = document.querySelectorAll('#questionNav button');
        desktopButtons.forEach((btn, index) => {
            this.updateQuestionNavButton(btn, index);
        });
        
        // Update mobile navigation buttons
        const mobileButtons = document.querySelectorAll('#mobileQuestionNav button');
        mobileButtons.forEach((btn, index) => {
            this.updateQuestionNavButton(btn, index);
        });
    }

    displayQuestion(question, questionIndex) {
        const quizContent = document.getElementById('quizContent');
        const questionCounter = document.getElementById('questionCounter');
        const progressBar = document.getElementById('progressBar');
        const prevBtn = document.getElementById('prevQuestionBtn');
        const nextBtn = document.getElementById('nextQuestionBtn');
        const submitBtn = document.getElementById('submitQuizBtn');

        // Update question counter and progress
        questionCounter.textContent = `Question ${questionIndex + 1} of ${this.totalQuestions}`;
        progressBar.style.width = `${((questionIndex + 1) / this.totalQuestions) * 100}%`;

        // Update navigation buttons
        prevBtn.disabled = questionIndex === 0;
        nextBtn.classList.toggle('hidden', questionIndex === this.totalQuestions - 1);
        submitBtn.classList.toggle('hidden', questionIndex !== this.totalQuestions - 1);

        // Check if question is already answered
        const isAnswered = this.userAnswers[questionIndex] !== undefined;
        const userAnswer = this.userAnswers[questionIndex];
        const correctAnswer = question.correctAnswer;

        // Create question HTML
        const questionHTML = `
            <div class="mb-6">
                <h3 class="text-xl font-semibold mb-4">${question.question}</h3>
                <div class="space-y-3">
                    ${question.options.map((option, index) => {
                        let optionClass = 'flex items-center p-3 rounded-lg transition-colors';
                        let inputClass = 'mr-3';
                        let isDisabled = isAnswered;
                        
                        if (isAnswered) {
                            if (index === correctAnswer) {
                                optionClass += ' bg-green-100 dark:bg-green-900 border-2 border-green-500';
                            } else if (index === userAnswer && userAnswer !== correctAnswer) {
                                optionClass += ' bg-red-100 dark:bg-red-900 border-2 border-red-500';
                            } else {
                                optionClass += ' bg-gray-100 dark:bg-gray-700';
                            }
                        } else {
                            optionClass += ' bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer';
                        }
                        
                        return `
                            <label class="${optionClass}">
                                <input type="radio" name="question_${questionIndex}" value="${index}" class="${inputClass}" 
                                       ${userAnswer === index ? 'checked' : ''} 
                                       ${isDisabled ? 'disabled' : ''}>
                                <span class="flex-1">${option}</span>
                            </label>
                        `;
                    }).join('')}
                </div>
            </div>
        `;

        quizContent.innerHTML = questionHTML;

        // Add event listeners for radio buttons (only if not answered)
        if (!isAnswered) {
            quizContent.querySelectorAll('input[type="radio"]').forEach(radio => {
                radio.addEventListener('change', (e) => {
                    const selectedAnswer = parseInt(e.target.value);
                    this.userAnswers[questionIndex] = selectedAnswer;
                    
                    // Track if answer is wrong
                    if (selectedAnswer !== correctAnswer) {
                        this.wrongAnswers[questionIndex] = true;
                    } else {
                        this.wrongAnswers[questionIndex] = false;
                    }
                    
                    this.updateQuestionNavigation();
                    
                    // Save progress after answering
                    this.saveQuizProgress();
                    
                    // Show answer immediately
                    setTimeout(() => {
                        this.displayQuestion(question, questionIndex);
                    }, 100);
                });
            });
        }
    }

    previousQuestion() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.displayQuestion(this.currentQuizQuestions[this.currentQuestionIndex], this.currentQuestionIndex);
            this.updateQuestionNavigation();
            
            // Save progress after navigation
            this.saveQuizProgress();
        }
    }

    nextQuestion() {
        if (this.currentQuestionIndex < this.totalQuestions - 1) {
            this.currentQuestionIndex++;
            this.displayQuestion(this.currentQuizQuestions[this.currentQuestionIndex], this.currentQuestionIndex);
            this.updateQuestionNavigation();
            
            // Save progress after navigation
            this.saveQuizProgress();
        }
    }

    async submitQuiz(quiz) {
        if (!window.authManager.isSignedIn()) {
            alert('Please sign in to submit quiz results.');
            return;
        }

        // Calculate score
        const score = this.calculateScore(quiz.questions);
        const percentage = Math.round((score / this.totalQuestions) * 100);

        // Save results to Firestore
        try {
            await this.saveQuizResults(quiz, score, percentage);
            
            // Clear quiz progress after successful submission
            this.clearQuizProgress();
            
            this.showQuizResults(score, this.totalQuestions, percentage);
        } catch (error) {
            console.error('Error saving quiz results:', error);
            alert('Failed to save quiz results. Please try again.');
        }
    }

    calculateScore(questions) {
        let score = 0;
        questions.forEach((question, index) => {
            if (this.userAnswers[index] === question.correctAnswer) {
                score++;
            }
        });
        return score;
    }

    async saveQuizResults(quiz, score, percentage) {
        const user = window.authManager.getCurrentUser();
        
        // Use display name or create anonymous name
        let displayName = user.displayName;
        if (!displayName) {
            // Create anonymous name from email
            const emailPrefix = user.email.split('@')[0];
            displayName = `Student_${emailPrefix.substring(0, 6)}`;
        }
        
        const result = {
            userId: user.uid,
            userName: displayName,
            userEmail: user.email, // Keep email for admin purposes
            subject: this.currentSubject,
            quizId: quiz.id,
            quizTitle: quiz.title,
            score: score,
            totalQuestions: this.totalQuestions,
            percentage: percentage,
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        };

        await db.collection('quizResults').add(result);

        // Game system integration
        if (window.gameManager) {
            const timeBonus = this.timeLimit * 60 - this.timeRemaining; // Time saved in seconds
            const rewards = window.gameManager.calculateQuizRewards(score, this.totalQuestions, timeBonus);
            
            // Create gold breakdown for detailed notification
            const accuracy = score / this.totalQuestions;
            let accuracyMultiplier = 1;
            if (accuracy >= 0.9) accuracyMultiplier = 2;
            else if (accuracy >= 0.8) accuracyMultiplier = 1.5;
            else if (accuracy >= 0.7) accuracyMultiplier = 1.2;
            else if (accuracy < 0.5) accuracyMultiplier = 0.5;
            
            const goldBreakdown = {
                correctAnswers: score,
                accuracy: accuracy,
                accuracyMultiplier: accuracyMultiplier,
                perfectBonus: score === this.totalQuestions ? 5 : 0,
                streakBonus: Math.min(window.gameManager.userStats.stats.streak, 10),
                timeBonus: timeBonus > (this.timeLimit * 60 * 0.5) ? 1 : 0
            };
            
            // Apply double XP/Gold power-ups
            let finalXP = rewards.xp;
            let finalGold = rewards.gold;
            
            if (window.gameManager.userStats.powerUps.doubleXP > 0) {
                finalXP *= 2;
                window.gameManager.usePowerUp('doubleXP');
            }
            
            if (window.gameManager.userStats.powerUps.doubleGold > 0) {
                finalGold *= 2;
                window.gameManager.usePowerUp('doubleGold');
            }
            
            // Add rewards
            window.gameManager.addXP(finalXP);
            window.gameManager.addGold(finalGold, goldBreakdown);
            
            // Update stats
            window.gameManager.userStats.stats.quizzesCompleted++;
            window.gameManager.userStats.stats.totalQuestionsAnswered += this.totalQuestions;
            window.gameManager.userStats.stats.correctAnswers += score;
            
            if (score === this.totalQuestions) {
                window.gameManager.userStats.stats.perfectScores++;
            }
            
            // Streak system
            if (percentage >= 70) {
                window.gameManager.userStats.stats.streak++;
                if (window.gameManager.userStats.stats.streak > window.gameManager.userStats.stats.bestStreak) {
                    window.gameManager.userStats.stats.bestStreak = window.gameManager.userStats.stats.streak;
                }
            } else {
                window.gameManager.userStats.stats.streak = 0;
            }
            
            await window.gameManager.saveUserStats();
        }
    }

    showQuizResults(score, totalQuestions, percentage) {
        const quizContent = document.getElementById('quizContent');
        const navigation = document.querySelector('.flex.justify-between.items-center.mt-6');
        
        quizContent.innerHTML = `
            <div class="text-center py-8">
                <div class="mb-6">
                    <i class="fas fa-trophy text-6xl text-yellow-500 mb-4"></i>
                    <h3 class="text-3xl font-bold mb-2">Quiz Complete!</h3>
                    <p class="text-lg text-gray-600 dark:text-gray-400">Great job on completing the quiz</p>
                </div>
                <div class="bg-gray-50 dark:bg-gray-700 rounded-xl p-6 mb-6">
                    <div class="grid grid-cols-3 gap-4 text-center">
                        <div>
                            <div class="text-2xl font-bold text-blue-600">${score}</div>
                            <div class="text-sm text-gray-600 dark:text-gray-400">Correct</div>
                        </div>
                        <div>
                            <div class="text-2xl font-bold text-red-600">${totalQuestions - score}</div>
                            <div class="text-sm text-gray-600 dark:text-gray-400">Incorrect</div>
                        </div>
                        <div>
                            <div class="text-2xl font-bold text-green-600">${percentage}%</div>
                            <div class="text-sm text-gray-600 dark:text-gray-400">Score</div>
                        </div>
                    </div>
                </div>
                <button id="backToHomeBtn" class="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                    Back to Home
                </button>
            </div>
        `;

        navigation.style.display = 'none';

        document.getElementById('backToHomeBtn').addEventListener('click', () => {
            this.closeQuizPage();
        });
    }

    closeQuizPage() {
        // Clear timer
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }
        
        // Save progress before closing (in case user wants to resume later)
        this.saveQuizProgress();
        
        const quizPage = document.querySelector('.fixed.inset-0.bg-gray-50.dark\\:bg-gray-900.z-50');
        if (quizPage) {
            quizPage.remove();
        }
    }

    hideQuizListModal() {
        this.quizListModal.classList.add('hidden');
    }

    showLoadingSpinner() {
        this.loadingSpinner.classList.remove('hidden');
    }

    hideLoadingSpinner() {
        this.loadingSpinner.classList.add('hidden');
    }

    getSubjectDisplayName(subject) {
        const subjectNames = {
            'anatomy': 'Anatomy',
            'biochemistry': 'Biochemistry',
            'oral-surgery': 'Oral Surgery',
            'pharmacology': 'Pharmacology',
            'pathology': 'Pathology',
            'physiology': 'Physiology'
        };
        return subjectNames[subject] || subject;
    }

    // Power-up methods
    useAnswer() {
        if (!window.gameManager) {
            this.showPowerUpError('Game system not available. Please refresh the page.');
            return;
        }
        
        if (!window.gameManager.userStats) {
            this.showPowerUpError('User stats not loaded. Please wait a moment and try again.');
            return;
        }

        if (window.gameManager.userStats.powerUps.answer <= 0) {
            this.showPowerUpError('No answers available! Buy more from the shop.');
            return;
        }

        const currentQuestion = this.quiz.questions[this.currentQuestionIndex];
        if (!currentQuestion) {
            this.showPowerUpError('No question available.');
            return;
        }

        // Show answer with professional animation
        this.revealCorrectAnswer(currentQuestion.correctAnswer);

        // Use the power-up
        window.gameManager.usePowerUp('answer');
        this.updatePowerUpButtons();

        // Show professional notification
        this.showPowerUpSuccess('Answer revealed! The correct option is now highlighted.');
    }

    revealCorrectAnswer(correctIndex) {
        const options = document.querySelectorAll('input[name="answer"]');
        const optionLabels = document.querySelectorAll('label[for^="option"]');
        
        if (options[correctIndex] && optionLabels[correctIndex]) {
            const correctLabel = optionLabels[correctIndex];
            
            // Add professional styling
            correctLabel.classList.add('bg-green-100', 'border-green-500', 'ring-2', 'ring-green-300');
            correctLabel.classList.remove('bg-white', 'border-gray-300');
            
            // Add checkmark icon
            const checkmark = document.createElement('span');
            checkmark.className = 'absolute top-2 right-2 text-green-600 text-lg';
            checkmark.innerHTML = '✓';
            correctLabel.style.position = 'relative';
            correctLabel.appendChild(checkmark);
            
            // Add pulsing animation
            correctLabel.style.animation = 'pulse 2s ease-in-out';
            
            // Disable all other options
            options.forEach((option, index) => {
                if (index !== correctIndex) {
                    option.disabled = true;
                    optionLabels[index].classList.add('opacity-50', 'cursor-not-allowed');
                }
            });
            
            // Auto-select the correct answer
            options[correctIndex].checked = true;
            this.userAnswers[this.currentQuestionIndex] = correctIndex;
            
            // Update question navigation
            this.updateQuestionNavigation();
        }
    }

    showPowerUpError(message) {
        // Create professional error notification
        const notification = document.createElement('div');
        notification.className = 'power-up-notification fixed top-4 right-4 z-50 p-4 bg-red-500 text-white rounded-lg shadow-lg';
        notification.innerHTML = `
            <div class="flex items-center">
                <i class="fas fa-exclamation-triangle mr-2"></i>
                <span class="font-semibold">${message}</span>
                <button onclick="this.parentElement.parentElement.remove()" class="ml-3 text-lg hover:text-red-200">&times;</button>
            </div>
        `;
        document.body.appendChild(notification);
        
        // Auto remove after 4 seconds
        setTimeout(() => {
            notification.classList.add('slide-out');
            setTimeout(() => notification.remove(), 300);
        }, 4000);
    }

    showPowerUpSuccess(message) {
        // Create professional success notification
        const notification = document.createElement('div');
        notification.className = 'power-up-notification fixed top-4 right-4 z-50 p-4 bg-green-500 text-white rounded-lg shadow-lg';
        notification.innerHTML = `
            <div class="flex items-center">
                <i class="fas fa-check-circle mr-2"></i>
                <span class="font-semibold">${message}</span>
                <button onclick="this.parentElement.parentElement.remove()" class="ml-3 text-lg hover:text-green-200">&times;</button>
            </div>
        `;
        document.body.appendChild(notification);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            notification.classList.add('slide-out');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    skipQuestion() {
        if (!window.gameManager) {
            this.showPowerUpError('Game system not available. Please refresh the page.');
            return;
        }
        
        if (!window.gameManager.userStats) {
            this.showPowerUpError('User stats not loaded. Please wait a moment and try again.');
            return;
        }

        if (window.gameManager.userStats.powerUps.skipQuestion <= 0) {
            this.showPowerUpError('No skip questions available! Buy more from the shop.');
            return;
        }

        // Mark current question as skipped (no answer)
        this.userAnswers[this.currentQuestionIndex] = -1; // -1 means skipped

        // Use the power-up
        window.gameManager.usePowerUp('skipQuestion');
        this.updatePowerUpButtons();

        // Show professional notification
        this.showPowerUpSuccess('Question skipped! Moving to next question.');

        // Move to next question with slight delay for better UX
        setTimeout(() => {
            this.nextQuestion();
        }, 1000);
    }

    extendTime() {
        if (!window.gameManager) {
            this.showPowerUpError('Game system not available. Please refresh the page.');
            return;
        }
        
        if (!window.gameManager.userStats) {
            this.showPowerUpError('User stats not loaded. Please wait a moment and try again.');
            return;
        }

        if (window.gameManager.userStats.powerUps.timeExtension <= 0) {
            this.showPowerUpError('No time extensions available! Buy more from the shop.');
            return;
        }

        // Add 5 minutes (300 seconds)
        this.timeRemaining += 300;
        this.updateTimerDisplay();

        // Use the power-up
        window.gameManager.usePowerUp('timeExtension');
        this.updatePowerUpButtons();

        // Show professional notification with animation
        this.showTimeExtensionEffect();
    }

    showTimeExtensionEffect() {
        // Create time extension notification
        const notification = document.createElement('div');
        notification.className = 'power-up-notification fixed top-4 right-4 z-50 p-4 bg-blue-500 text-white rounded-lg shadow-lg';
        notification.innerHTML = `
            <div class="flex items-center">
                <i class="fas fa-clock mr-2 text-xl"></i>
                <span class="font-semibold">+5 minutes added to timer!</span>
                <button onclick="this.parentElement.parentElement.remove()" class="ml-3 text-lg hover:text-blue-200">&times;</button>
            </div>
        `;
        document.body.appendChild(notification);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            notification.classList.add('slide-out');
            setTimeout(() => notification.remove(), 300);
        }, 3000);

        // Add visual effect to timer
        const timerElement = document.getElementById('timer');
        if (timerElement) {
            timerElement.classList.add('animate-pulse', 'text-green-600');
            setTimeout(() => {
                timerElement.classList.remove('animate-pulse', 'text-green-600');
                timerElement.classList.add('text-blue-600');
            }, 2000);
        }
    }

    updatePowerUpButtons() {
        const answerBtn = document.getElementById('useAnswerBtn');
        const skipBtn = document.getElementById('skipQuestionBtn');
        const timeBtn = document.getElementById('extendTimeBtn');

        if (!window.gameManager || !window.gameManager.userStats) {
            // Disable all buttons if game system not available
            if (answerBtn) {
                answerBtn.disabled = true;
                answerBtn.title = 'Game system not available';
                answerBtn.style.opacity = '0.5';
            }
            if (skipBtn) {
                skipBtn.disabled = true;
                skipBtn.title = 'Game system not available';
                skipBtn.style.opacity = '0.5';
            }
            if (timeBtn) {
                timeBtn.disabled = true;
                timeBtn.title = 'Game system not available';
                timeBtn.style.opacity = '0.5';
            }
            return;
        }

        if (answerBtn) {
            const count = window.gameManager.userStats.powerUps.answer;
            answerBtn.disabled = count <= 0;
            answerBtn.title = `Use Answer (${count} available)`;
            answerBtn.style.opacity = count <= 0 ? '0.5' : '1';
        }

        if (skipBtn) {
            const count = window.gameManager.userStats.powerUps.skipQuestion;
            skipBtn.disabled = count <= 0;
            skipBtn.title = `Skip Question (${count} available)`;
            skipBtn.style.opacity = count <= 0 ? '0.5' : '1';
        }

        if (timeBtn) {
            const count = window.gameManager.userStats.powerUps.timeExtension;
            timeBtn.disabled = count <= 0;
            timeBtn.title = `Extend Time (${count} available)`;
            timeBtn.style.opacity = count <= 0 ? '0.5' : '1';
        }
    }

    // Quiz Progress Persistence Methods
    getQuizProgressKey() {
        if (!this.quiz || !window.authManager || !window.authManager.getCurrentUser()) {
            return null;
        }
        const userId = window.authManager.getCurrentUser().uid;
        const quizId = `${this.currentSubject}_${this.quiz.id}`;
        return `molarMind_quizProgress_${userId}_${quizId}`;
    }

    saveQuizProgress() {
        const key = this.getQuizProgressKey();
        if (!key) return;

        const progress = {
            currentQuestionIndex: this.currentQuestionIndex,
            userAnswers: this.userAnswers,
            wrongAnswers: this.wrongAnswers,
            timeRemaining: this.timeRemaining,
            quizStartTime: this.quizStartTime,
            quizId: this.quiz.id,
            subjectId: this.currentSubject,
            timestamp: Date.now()
        };

        try {
            localStorage.setItem(key, JSON.stringify(progress));
            console.log('✅ Quiz progress saved');
        } catch (error) {
            console.error('Error saving quiz progress:', error);
        }
    }

    restoreQuizProgress() {
        const key = this.getQuizProgressKey();
        if (!key) return;

        try {
            const savedProgress = localStorage.getItem(key);
            if (savedProgress) {
                const progress = JSON.parse(savedProgress);
                
                // Check if progress is recent (within 24 hours)
                const hoursSinceSave = (Date.now() - progress.timestamp) / (1000 * 60 * 60);
                if (hoursSinceSave > 24) {
                    console.log('Quiz progress expired, starting fresh');
                    this.clearQuizProgress();
                    return;
                }

                // Restore progress
                this.currentQuestionIndex = progress.currentQuestionIndex || 0;
                this.userAnswers = progress.userAnswers || {};
                this.wrongAnswers = progress.wrongAnswers || {};
                this.timeRemaining = progress.timeRemaining || this.timeLimit;
                this.quizStartTime = progress.quizStartTime || Date.now();

                console.log('✅ Quiz progress restored:', {
                    question: this.currentQuestionIndex + 1,
                    answers: Object.keys(this.userAnswers).length,
                    timeRemaining: Math.floor(this.timeRemaining / 60)
                });

                // Show restoration notification
                this.showProgressRestoredNotification();
            }
        } catch (error) {
            console.error('Error restoring quiz progress:', error);
            this.clearQuizProgress();
        }
    }

    clearQuizProgress() {
        const key = this.getQuizProgressKey();
        if (key) {
            localStorage.removeItem(key);
            console.log('✅ Quiz progress cleared');
        }
    }

    showProgressRestoredNotification() {
        const notification = document.createElement('div');
        notification.className = 'fixed top-4 right-4 bg-blue-500 text-white px-4 py-2 rounded-lg shadow-lg z-50 flex items-center';
        notification.innerHTML = `
            <i class="fas fa-undo mr-2"></i>
            <span>Quiz progress restored! You're on question ${this.currentQuestionIndex + 1}</span>
        `;
        
        document.body.appendChild(notification);
        
        // Remove notification after 4 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 4000);
    }
}

// Initialize quiz manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.quizManager = new QuizManager();
});
