// RPG Game System for MolarMind
class GameManager {
    constructor() {
        this.currentUser = null;
        this.userStats = null;
        this.initialized = false;
        this.init();
    }

    init() {
        if (this.initialized) {
            console.log('GameManager already initialized, skipping...');
            return;
        }
        
        console.log('GameManager init called');
        console.log('Auth manager available:', !!window.authManager);
        console.log('Auth available:', !!window.auth);
        
        // Wait for auth to be ready
        if (window.authManager) {
            console.log('Auth manager found');
            this.initialized = true;
            this.currentUser = window.authManager.getCurrentUser();
            if (this.currentUser) {
                console.log('User found, loading stats:', this.currentUser.uid);
                this.loadUserStats();
            } else {
                console.log('No user found, will wait for auth state change');
                // Listen for auth state changes instead of polling
                this.setupAuthListener();
            }
        } else {
            console.log('Auth manager not ready, will retry once...');
            // Wait for auth manager with a single retry
            setTimeout(() => {
                if (!this.initialized && window.authManager) {
                    console.log('Auth manager now available on retry');
                    this.initialized = true;
                    this.currentUser = window.authManager.getCurrentUser();
                    if (this.currentUser) {
                        console.log('User found on retry, loading stats:', this.currentUser.uid);
                        this.loadUserStats();
                    } else {
                        console.log('No user found on retry, setting up auth listener');
                        this.setupAuthListener();
                    }
                } else if (!this.initialized) {
                    console.log('Auth manager still not available after retry, giving up');
                }
            }, 1000);
        }
    }

    setupAuthListener() {
        // Listen for auth state changes
        if (window.auth && window.auth.onAuthStateChanged) {
            window.auth.onAuthStateChanged((user) => {
                if (user && !this.currentUser) {
                    console.log('User signed in, loading game stats');
                    this.currentUser = user;
                    this.loadUserStats();
                } else if (!user && this.currentUser) {
                    console.log('User signed out, clearing game stats');
                    this.currentUser = null;
                    this.userStats = null;
                    this.updateUI();
                }
            });
        }
    }

    // Method to update user from external sources (like auth.js)
    updateUser(user) {
        if (user && user !== this.currentUser) {
            console.log('GameManager: Updating user from external source');
            this.currentUser = user;
            this.loadUserStats();
        }
    }

    async loadUserStats() {
        if (!this.currentUser) {
            console.log('No current user for loading stats');
            return;
        }

        try {
            console.log('Loading user stats for:', this.currentUser.uid);
            const userDoc = await db.collection('userStats').doc(this.currentUser.uid).get();
            if (userDoc.exists) {
            this.userStats = userDoc.data();
            console.log('Loaded existing user stats:', this.userStats);
        } else {
            // Create new user stats
            console.log('Creating new user stats');
            this.userStats = this.createNewUserStats();
            await this.saveUserStats();
            console.log('Created and saved new user stats:', this.userStats);
        }
        this.updateUI();
        
        // Mark interface loading as complete
        if (window.loadingManager) {
            window.loadingManager.completeStep('interface');
        }
        } catch (error) {
            console.error('Error loading user stats:', error);
            // Create fallback stats if loading fails
            this.userStats = this.createNewUserStats();
            this.updateUI();
            
            // Mark interface loading as complete even on error
            if (window.loadingManager) {
                window.loadingManager.completeStep('interface');
            }
        }
    }

    createNewUserStats() {
        return {
            level: 1,
            xp: 0,
            gold: 50, // Starting gold
            totalGoldEarned: 50,
            title: 'Novice Student',
            achievements: [],
            powerUps: {
                skipQuestion: 0,
                answer: 0,
                timeExtension: 0,
                doubleXP: 0,
                doubleGold: 0
            },
            stats: {
                quizzesCompleted: 0,
                perfectScores: 0,
                streak: 0,
                bestStreak: 0,
                totalQuestionsAnswered: 0,
                correctAnswers: 0
            },
            lastActive: new Date(),
            createdAt: new Date()
        };
    }

    async saveUserStats() {
        if (!this.currentUser || !this.userStats) return;

        try {
            await db.collection('userStats').doc(this.currentUser.uid).set(this.userStats);
        } catch (error) {
            console.error('Error saving user stats:', error);
        }
    }

    // XP and Level System
    calculateXPRequired(level) {
        return Math.floor(100 * Math.pow(1.5, level - 1));
    }

    addXP(amount, source = 'quiz') {
        if (!this.userStats) return;

        this.userStats.xp += amount;
        const oldLevel = this.userStats.level;
        
        // Check for level up
        while (this.userStats.xp >= this.calculateXPRequired(this.userStats.level + 1)) {
            this.userStats.level++;
        }

        // Show level up notification
        if (this.userStats.level > oldLevel) {
            this.showLevelUpNotification(oldLevel, this.userStats.level);
            this.updateTitle();
        }

        this.saveUserStats();
        this.updateUI();
    }

    updateTitle() {
        const level = this.userStats.level;
        const titles = [
            'Novice Student',      // 1-5
            'Dental Apprentice',   // 6-10
            'Knowledge Seeker',    // 11-15
            'Quiz Master',         // 16-20
            'Dental Scholar',      // 21-25
            'Anatomy Expert',      // 26-30
            'Biochemistry Guru',   // 31-35
            'Oral Surgery Pro',    // 36-40
            'Dental Legend',       // 41-45
            'MolarMind Champion',  // 46-50
            'Dental God'           // 50+
        ];

        const titleIndex = Math.min(Math.floor((level - 1) / 5), titles.length - 1);
        this.userStats.title = titles[titleIndex];
    }

    // Gold System
    addGold(amount, breakdown = null) {
        if (!this.userStats) return;

        this.userStats.gold += amount;
        this.userStats.totalGoldEarned += amount;
        this.saveUserStats();
        this.updateUI();
        this.showGoldNotification(amount, breakdown);
    }

    spendGold(amount, item) {
        if (!this.userStats) {
            console.error('User stats not available');
            return false;
        }

        if (this.userStats.gold < amount) {
            console.log(`Not enough gold: have ${this.userStats.gold}, need ${amount}`);
            return false;
        }

        this.userStats.gold -= amount;
        this.saveUserStats();
        this.updateUI();
        return true;
    }

    // Power-ups and Abilities
    buyPowerUp(powerUpType, cost) {
        if (!this.userStats) {
            this.showNotification('Game system not initialized!', 'error');
            return false;
        }

        if (!this.spendGold(cost, powerUpType)) {
            this.showNotification(`Not enough gold! You have ${this.userStats.gold} 🪙 but need ${cost} 🪙`, 'error');
            return false;
        }

        this.userStats.powerUps[powerUpType]++;
        this.saveUserStats();
        this.updateUI();
        this.showNotification(`Purchased ${this.getPowerUpName(powerUpType)}!`, 'success');
        return true;
    }

    usePowerUp(powerUpType) {
        if (!this.userStats || this.userStats.powerUps[powerUpType] <= 0) {
            return false;
        }

        this.userStats.powerUps[powerUpType]--;
        this.saveUserStats();
        this.updateUI();
        return true;
    }

    getPowerUpName(type) {
        const names = {
            skipQuestion: 'Skip Question',
            answer: 'Answer',
            timeExtension: 'Time Extension',
            doubleXP: 'Double XP',
            doubleGold: 'Double Gold'
        };
        return names[type] || type;
    }

    // Quiz Rewards - Professional Gold System
    calculateQuizRewards(score, totalQuestions, timeBonus = 0) {
        // XP calculation (unchanged)
        const baseXP = Math.floor((score / totalQuestions) * 50);
        const perfectBonus = score === totalQuestions ? 50 : 0;
        const streakBonus = Math.min(this.userStats.stats.streak * 5, 100);
        const timeBonusXP = Math.floor(timeBonus * 0.1);

        // Professional Gold System - Based on correct answers only
        let goldEarned = 0;
        
        // Base gold: 1 gold per correct answer (minimum 1 gold for any correct answer)
        goldEarned = Math.max(score, score > 0 ? 1 : 0);
        
        // Difficulty multipliers based on performance
        const accuracy = score / totalQuestions;
        
        if (accuracy >= 0.9) {
            // 90%+ accuracy: 2x gold multiplier
            goldEarned *= 2;
        } else if (accuracy >= 0.8) {
            // 80-89% accuracy: 1.5x gold multiplier
            goldEarned *= 1.5;
        } else if (accuracy >= 0.7) {
            // 70-79% accuracy: 1.2x gold multiplier
            goldEarned *= 1.2;
        } else if (accuracy < 0.5) {
            // Below 50% accuracy: 0.5x gold multiplier (penalty)
            goldEarned *= 0.5;
        }
        
        // Perfect score bonus: +5 gold
        if (score === totalQuestions) {
            goldEarned += 5;
        }
        
        // Streak bonus: +1 gold per streak level (max +10)
        const streakGoldBonus = Math.min(this.userStats.stats.streak, 10);
        goldEarned += streakGoldBonus;
        
        // Time bonus: +1 gold for completing in under 50% of time limit
        const timeBonusGold = timeBonus > (this.timeLimit * 60 * 0.5) ? 1 : 0;
        goldEarned += timeBonusGold;
        
        // Round down to make it more challenging
        goldEarned = Math.floor(goldEarned);

        return {
            xp: baseXP + perfectBonus + streakBonus + timeBonusXP,
            gold: goldEarned
        };
    }

    // UI Updates
    updateUI() {
        if (!this.userStats) {
            console.log('No user stats available for UI update');
            return;
        }

        console.log('Updating UI with stats:', this.userStats);

        // Update header stats
        this.updateHeaderStats();
        
        // Update profile if open
        if (document.getElementById('profileContent')) {
            this.updateProfileStats();
        }
    }

    updateHeaderStats() {
        const levelElement = document.getElementById('userLevel');
        const goldElement = document.getElementById('userGold');
        const titleElement = document.getElementById('userTitle');
        const shopGoldElement = document.getElementById('shopGold');
        
        // Mobile elements
        const levelElementMobile = document.getElementById('userLevelMobile');
        const goldElementMobile = document.getElementById('userGoldMobile');

        console.log('Updating header stats:', {
            level: this.userStats.level,
            gold: this.userStats.gold,
            title: this.userStats.title
        });

        // Desktop elements
        if (levelElement) {
            levelElement.textContent = `Level ${this.userStats.level}`;
        }
        if (goldElement) {
            goldElement.textContent = `${this.userStats.gold} 🪙`;
        }
        if (titleElement) {
            titleElement.textContent = this.userStats.title;
        }
        if (shopGoldElement) {
            shopGoldElement.textContent = `${this.userStats.gold} 🪙`;
        }
        
        // Mobile elements
        if (levelElementMobile) {
            levelElementMobile.textContent = `L${this.userStats.level}`;
        }
        if (goldElementMobile) {
            goldElementMobile.textContent = `${this.userStats.gold}🪙`;
        }
    }

    updateProfileStats() {
        // This will be called from auth.js when profile is rendered
        if (window.authManager && window.authManager.renderProfile) {
            // Trigger profile re-render with game stats
            window.authManager.showProfile();
        }
    }

    // Notifications
    showLevelUpNotification(oldLevel, newLevel) {
        this.showNotification(
            `🎉 LEVEL UP! ${oldLevel} → ${newLevel} 🎉`,
            'levelup',
            5000
        );
    }

    showGoldNotification(amount, breakdown = null) {
        let message = `+${amount} 🪙 Gold earned!`;
        
        if (breakdown) {
            message += `\n\nBreakdown:\n`;
            message += `• Correct answers: ${breakdown.correctAnswers} 🪙\n`;
            if (breakdown.accuracyMultiplier > 1) {
                message += `• ${Math.round(breakdown.accuracy * 100)}% accuracy: ${breakdown.accuracyMultiplier}x\n`;
            }
            if (breakdown.perfectBonus > 0) {
                message += `• Perfect score: +${breakdown.perfectBonus} 🪙\n`;
            }
            if (breakdown.streakBonus > 0) {
                message += `• Streak bonus: +${breakdown.streakBonus} 🪙\n`;
            }
            if (breakdown.timeBonus > 0) {
                message += `• Speed bonus: +${breakdown.timeBonus} 🪙\n`;
            }
        }
        
        this.showNotification(message, 'gold', 5000);
    }

    showNotification(message, type = 'info', duration = 3000) {
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg transform transition-all duration-300 translate-x-full`;
        
        const colors = {
            success: 'bg-green-500 text-white',
            error: 'bg-red-500 text-white',
            gold: 'bg-yellow-500 text-black',
            levelup: 'bg-purple-500 text-white',
            info: 'bg-blue-500 text-white'
        };

        notification.className += ` ${colors[type] || colors.info}`;
        notification.innerHTML = `
            <div class="flex items-center">
                <span class="font-semibold">${message}</span>
                <button onclick="this.parentElement.parentElement.remove()" class="ml-2 text-lg">&times;</button>
            </div>
        `;

        document.body.appendChild(notification);

        // Animate in
        setTimeout(() => {
            notification.classList.remove('translate-x-full');
        }, 100);

        // Auto remove
        setTimeout(() => {
            notification.classList.add('translate-x-full');
            setTimeout(() => notification.remove(), 300);
        }, duration);
    }

    // Getter methods
    getUserStats() {
        return this.userStats;
    }

    getLevel() {
        return this.userStats ? this.userStats.level : 1;
    }

    getGold() {
        return this.userStats ? this.userStats.gold : 0;
    }

    getTitle() {
        return this.userStats ? this.userStats.title : 'Novice Student';
    }

    getXPProgress() {
        if (!this.userStats) return { current: 0, required: 100, percentage: 0 };
        
        const current = this.userStats.xp;
        const required = this.calculateXPRequired(this.userStats.level + 1);
        const previousRequired = this.calculateXPRequired(this.userStats.level);
        const progress = current - previousRequired;
        const total = required - previousRequired;
        const percentage = Math.round((progress / total) * 100);

        return { current: progress, required: total, percentage };
    }

    // Manual initialization method
    forceInitialize() {
        console.log('Force initializing game manager...');
        if (window.authManager && window.authManager.getCurrentUser()) {
            this.currentUser = window.authManager.getCurrentUser();
            this.loadUserStats();
        } else {
            console.log('No user signed in for force initialization');
        }
    }
}

// Initialize game manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Only initialize if not already initialized
    if (!window.gameManager) {
        console.log('Initializing GameManager...');
        window.gameManager = new GameManager();
    } else {
        console.log('GameManager already exists, skipping initialization');
    }
});
