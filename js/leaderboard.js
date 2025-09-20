// Leaderboard management
class LeaderboardManager {
    constructor() {
        this.globalLeaderboardContent = document.getElementById('globalLeaderboardContent');
        this.refreshLeaderboardBtn = document.getElementById('refreshLeaderboardBtn');
        this.loadingSpinner = document.getElementById('loadingSpinner');
        this.init();
    }

    init() {
        // Set up event listeners
        if (this.refreshLeaderboardBtn) {
            this.refreshLeaderboardBtn.addEventListener('click', () => this.loadGlobalLeaderboard());
        }
        
        // Load leaderboard automatically when page loads
        this.loadGlobalLeaderboard();
    }

    loadGlobalLeaderboard() {
        this.fetchGlobalLeaderboard().then(leaderboard => {
            this.populateGlobalLeaderboard(leaderboard);
            
            // Mark leaderboard loading as complete
            if (window.loadingManager) {
                window.loadingManager.completeStep('leaderboard');
            }
        }).catch(error => {
            console.error('Error fetching global leaderboard:', error);
            this.globalLeaderboardContent.innerHTML = `
                <div class="text-center py-8">
                    <i class="fas fa-exclamation-triangle text-4xl text-red-400 mb-4"></i>
                    <h3 class="text-lg font-semibold text-red-600 mb-2">Error Loading Leaderboard</h3>
                    <p class="text-gray-600 dark:text-gray-400 mb-4">${error.message}</p>
                    <button onclick="window.leaderboardManager.loadGlobalLeaderboard()" class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                        Try Again
                    </button>
                </div>
            `;
            
            // Mark leaderboard as complete even on error
            if (window.loadingManager) {
                window.loadingManager.completeStep('leaderboard');
            }
        });
    }

    async fetchGlobalLeaderboard() {
        try {
            // Fetch all quiz results
            const snapshot = await db.collection('quizResults').orderBy('timestamp', 'desc').get();
            const results = snapshot.docs.map(doc => doc.data());

            // Calculate user statistics
            const userStats = {};
            results.forEach(result => {
                const userId = result.userId;
                if (!userStats[userId]) {
                    userStats[userId] = {
                        userName: result.userName,
                        totalQuizzes: 0,
                        totalScore: 0,
                        totalQuestions: 0,
                        averagePercentage: 0,
                        subjects: new Set()
                    };
                }
                userStats[userId].totalQuizzes++;
                userStats[userId].totalScore += result.score;
                userStats[userId].totalQuestions += result.totalQuestions;
                userStats[userId].subjects.add(result.subject);
            });

            // Calculate average percentages and sort
            const leaderboard = Object.values(userStats).map(user => {
                user.averagePercentage = Math.round((user.totalScore / user.totalQuestions) * 100);
                user.subjectsCount = user.subjects.size;
                return user;
            }).sort((a, b) => b.averagePercentage - a.averagePercentage);

            return leaderboard;
        } catch (error) {
            console.error('Error fetching global leaderboard:', error);
            throw error;
        }
    }

    populateGlobalLeaderboard(leaderboard) {
        this.globalLeaderboardContent.innerHTML = '';

        if (leaderboard.length === 0) {
            this.globalLeaderboardContent.innerHTML = '<p class="text-center text-gray-500 dark:text-gray-400">No quiz results found.</p>';
            return;
        }

        const leaderboardHTML = `
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead>
                        <tr class="border-b border-gray-200 dark:border-gray-700">
                            <th class="text-left py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Rank</th>
                            <th class="text-left py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Player</th>
                            <th class="text-center py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Average Score</th>
                            <th class="text-center py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Quizzes</th>
                            <th class="text-center py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Subjects</th>
                            <th class="text-center py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Total Score</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${leaderboard.map((user, index) => `
                            <tr class="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                <td class="py-4 px-4">
                                    <div class="flex items-center">
                                        ${index < 3 ? 
                                            `<div class="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                                                index === 0 ? 'bg-yellow-500 text-white' : 
                                                index === 1 ? 'bg-gray-400 text-white' : 
                                                'bg-orange-500 text-white'
                                            }">${index + 1}</div>` :
                                            `<div class="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 flex items-center justify-center font-bold text-sm">${index + 1}</div>`
                                        }
                                    </div>
                                </td>
                                <td class="py-4 px-4">
                                    <div class="flex items-center">
                                        <div class="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold text-sm mr-3">
                                            ${user.userName.charAt(0).toUpperCase()}
                                        </div>
                                        <div>
                                            <div class="font-semibold text-gray-900 dark:text-gray-100">${user.userName}</div>
                                        </div>
                                    </div>
                                </td>
                                <td class="py-4 px-4 text-center">
                                    <div class="text-2xl font-bold ${
                                        user.averagePercentage >= 90 ? 'text-green-600' :
                                        user.averagePercentage >= 80 ? 'text-blue-600' :
                                        user.averagePercentage >= 70 ? 'text-yellow-600' :
                                        'text-red-600'
                                    }">${user.averagePercentage}%</div>
                                </td>
                                <td class="py-4 px-4 text-center">
                                    <span class="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-1 rounded-full text-sm font-medium">
                                        ${user.totalQuizzes}
                                    </span>
                                </td>
                                <td class="py-4 px-4 text-center">
                                    <span class="bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-2 py-1 rounded-full text-sm font-medium">
                                        ${user.subjectsCount}
                                    </span>
                                </td>
                                <td class="py-4 px-4 text-center">
                                    <div class="text-lg font-semibold text-gray-700 dark:text-gray-300">
                                        ${user.totalScore}/${user.totalQuestions}
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;

        this.globalLeaderboardContent.innerHTML = leaderboardHTML;
    }

    async fetchSubjectLeaderboard(subject) {
        try {
            const snapshot = await db.collection('quizResults')
                .where('subject', '==', subject)
                .orderBy('percentage', 'desc')
                .limit(10)
                .get();

            return snapshot.docs.map(doc => doc.data());
        } catch (error) {
            console.error('Error fetching subject leaderboard:', error);
            throw error;
        }
    }

    async showSubjectLeaderboard(subject) {
        try {
            const leaderboard = await this.fetchSubjectLeaderboard(subject);
            this.displaySubjectLeaderboard(subject, leaderboard);
        } catch (error) {
            console.error('Error showing subject leaderboard:', error);
            alert('Failed to load subject leaderboard.');
        }
    }

    displaySubjectLeaderboard(subject, leaderboard) {
        const subjectName = this.getSubjectDisplayName(subject);
        
        // Create modal for subject leaderboard
        const modalHTML = `
            <div class="fixed inset-0 bg-black bg-opacity-50 z-50">
                <div class="flex items-center justify-center min-h-screen p-4">
                    <div class="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
                        <div class="p-6">
                            <div class="flex justify-between items-center mb-6">
                                <h3 class="text-2xl font-bold">${subjectName} Leaderboard</h3>
                                <button class="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                                    <i class="fas fa-times text-xl"></i>
                                </button>
                            </div>
                            <div class="space-y-3">
                                ${leaderboard.length === 0 ? 
                                    '<p class="text-center text-gray-500 dark:text-gray-400">No results found for this subject.</p>' :
                                    leaderboard.map((result, index) => `
                                        <div class="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                                            <div class="flex items-center">
                                                <div class="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-sm mr-3">
                                                    ${index + 1}
                                                </div>
                                                <div>
                                                    <h4 class="font-semibold">${result.userName}</h4>
                                                    <p class="text-sm text-gray-600 dark:text-gray-400">${result.quizTitle}</p>
                                                </div>
                                            </div>
                                            <div class="text-right">
                                                <div class="text-lg font-bold text-blue-600">${result.percentage}%</div>
                                                <div class="text-sm text-gray-600 dark:text-gray-400">${result.score}/${result.totalQuestions}</div>
                                            </div>
                                        </div>
                                    `).join('')
                                }
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);

        // Add close functionality
        const modal = document.querySelector('.fixed.inset-0.bg-black.bg-opacity-50.z-50');
        const closeBtn = modal.querySelector('button');
        
        closeBtn.addEventListener('click', () => modal.remove());
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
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
}

// Initialize leaderboard manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.leaderboardManager = new LeaderboardManager();
});
