// Authentication management
class AuthManager {
    constructor() {
        this.signInBtn = document.getElementById('signInBtn');
        this.signOutBtn = document.getElementById('signOutBtn');
        this.userInfo = document.getElementById('userInfo');
        this.userName = document.getElementById('userName');
        
        // Mobile elements
        this.signInBtnMobile = document.getElementById('signInBtnMobile');
        this.signOutBtnMobile = document.getElementById('signOutBtnMobile');
        this.userInfoMobile = document.getElementById('userInfoMobile');
        
        this.currentUser = null;
        this.isInitializing = true; // Flag to prevent profile modal during initialization
        this.init();
    }

    init() {
        // Set up event listeners
        this.signInBtn.addEventListener('click', () => this.signInWithGoogle());
        this.signOutBtn.addEventListener('click', () => this.signOut());
        
        // Set up mobile event listeners
        if (this.signInBtnMobile) {
            this.signInBtnMobile.addEventListener('click', () => this.signInWithGoogle());
        }
        if (this.signOutBtnMobile) {
            this.signOutBtnMobile.addEventListener('click', () => this.signOut());
        }
        
        // Set up main sign-in button
        const signInBtnMain = document.getElementById('signInBtnMain');
        if (signInBtnMain) {
            signInBtnMain.addEventListener('click', () => this.signInWithGoogle());
        }

        // Set up persistent authentication
        this.setupPersistentAuth();
        
        // Listen for auth state changes
        auth.onAuthStateChanged((user) => {
            console.log('Auth state changed:', user ? 'User signed in' : 'User signed out');
            if (user) {
                console.log('User details:', {
                    uid: user.uid,
                    email: user.email,
                    displayName: user.displayName,
                    emailVerified: user.emailVerified
                });
                console.log('✅ User session restored from local storage');
            }
            this.currentUser = user;
            this.updateUI();
        });
    }

    async signInWithGoogle() {
        try {
            console.log('Starting Google sign in...');
            
            // Set persistence to LOCAL for long-term sign-in
            await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
            console.log('✅ Auth persistence set to LOCAL');
            
            const provider = new firebase.auth.GoogleAuthProvider();
            
            // Add additional scopes
            provider.addScope('email');
            provider.addScope('profile');
            
            console.log('Calling signInWithPopup...');
            const result = await auth.signInWithPopup(provider);
            console.log('Sign in successful:', result.user);
        } catch (error) {
            console.error('Sign in error:', error);
            console.error('Error code:', error.code);
            console.error('Error message:', error.message);
            
            let errorMessage = 'Sign in failed. Please try again.';
            if (error.code === 'auth/popup-closed-by-user') {
                errorMessage = 'Sign in was cancelled. Please try again.';
            } else if (error.code === 'auth/popup-blocked') {
                errorMessage = 'Popup was blocked. Please allow popups and try again.';
            } else if (error.code === 'auth/network-request-failed') {
                errorMessage = 'Network error. Please check your connection and try again.';
            }
            
            alert(errorMessage);
        }
    }

    async signOut() {
        try {
            console.log('Signing out user...');
            await auth.signOut();
            
            // Clear any local storage related to the app
            localStorage.removeItem('molarMind_userStats');
            localStorage.removeItem('molarMind_gameData');
            
            console.log('✅ User signed out and local data cleared');
        } catch (error) {
            console.error('Sign out error:', error);
        }
    }

    updateUI() {
        const signInRequired = document.getElementById('signInRequired');
        const mainContent = document.getElementById('mainContent');
        const signInBtnMain = document.getElementById('signInBtnMain');
        
        if (this.currentUser) {
            // User is signed in
            this.signInBtn.classList.add('hidden');
            this.userInfo.classList.remove('hidden');
            
            // Mobile elements
            if (this.signInBtnMobile) this.signInBtnMobile.classList.add('hidden');
            if (this.userInfoMobile) this.userInfoMobile.classList.remove('hidden');
            
            this.updateUserAvatar();
            
            // Hide sign-in required message and show main content
            if (signInRequired) signInRequired.classList.add('hidden');
            if (mainContent) mainContent.classList.remove('hidden');
            
            // Ensure profile modal is hidden by default (only show when avatar is clicked)
            const profileModal = document.getElementById('profileModal');
            if (profileModal) {
                profileModal.classList.add('hidden');
                profileModal.style.display = 'none';
                console.log('✅ Profile modal explicitly hidden after sign in');
            }
            
            // Load subjects and leaderboard now that user is signed in
            this.loadContentAfterSignIn();
            
            // Mark initialization as complete
            this.isInitializing = false;
            
            // Initialize game manager if available
            if (window.gameManager) {
                console.log('Updating game manager for signed in user');
                window.gameManager.updateUser(this.currentUser);
            } else {
                console.log('Game manager not available yet, will retry...');
                // Retry after a short delay
                setTimeout(() => {
                    if (window.gameManager) {
                        console.log('Game manager now available, updating for signed in user');
                        window.gameManager.updateUser(this.currentUser);
                    }
                }, 1000);
            }
        } else {
            // User is not signed in
            this.signInBtn.classList.remove('hidden');
            this.userInfo.classList.add('hidden');
            
            // Mobile elements
            if (this.signInBtnMobile) this.signInBtnMobile.classList.remove('hidden');
            if (this.userInfoMobile) this.userInfoMobile.classList.add('hidden');
            
            // Show sign-in required message and hide main content
            if (signInRequired) signInRequired.classList.remove('hidden');
            if (mainContent) mainContent.classList.add('hidden');
            
            // Ensure profile modal is hidden when user is not signed in
            const profileModal = document.getElementById('profileModal');
            if (profileModal) {
                profileModal.classList.add('hidden');
                profileModal.style.display = 'none';
            }
            
            // Mark initialization as complete
            this.isInitializing = false;
            
            // Mark interface as complete if user not signed in
            if (window.loadingManager) {
                window.loadingManager.completeStep('interface');
            }
        }
    }

    updateUserAvatar() {
        const userAvatar = document.getElementById('userAvatar');
        const userAvatarMobile = document.getElementById('userAvatarMobile');
        
        if (!userAvatar && !userAvatarMobile) return;

        // Get user's display name or email
        const displayName = this.currentUser.displayName || this.currentUser.email;
        
        // Get first letter of name or email
        const firstLetter = displayName.charAt(0).toUpperCase();
        
        // Set avatar content for desktop
        if (userAvatar) {
            userAvatar.textContent = firstLetter;
            // Remove any existing click handlers first
            userAvatar.onclick = null;
            // Add click handler with a small delay to ensure modal is hidden
            setTimeout(() => {
                userAvatar.onclick = () => {
                    console.log('🖱️ Desktop avatar clicked');
                    this.showProfile();
                };
            }, 100);
        }
        
        // Set avatar content for mobile
        if (userAvatarMobile) {
            userAvatarMobile.textContent = firstLetter;
            // Remove any existing click handlers first
            userAvatarMobile.onclick = null;
            // Add click handler with a small delay to ensure modal is hidden
            setTimeout(() => {
                userAvatarMobile.onclick = () => {
                    console.log('🖱️ Mobile avatar clicked');
                    this.showProfile();
                };
            }, 100);
        }
    }

    async checkIfAdmin() {
        if (!this.currentUser) return false;
        
        try {
            const userDoc = await db.collection('users').doc(this.currentUser.uid).get();
            if (userDoc.exists) {
                const userData = userDoc.data();
                return userData.isAdmin === true;
            }
            return false;
        } catch (error) {
            console.error('Error checking admin status:', error);
            return false;
        }
    }

    async showProfile() {
        console.log('🔍 showProfile() called - this should only happen when avatar is clicked');
        
        // Prevent profile modal from showing during initialization
        if (this.isInitializing) {
            console.log('🚫 Profile modal blocked during initialization');
            return;
        }
        
        const profileModal = document.getElementById('profileModal');
        const profileContent = document.getElementById('profileContent');
        
        if (!profileModal || !profileContent) {
            console.error('Profile modal elements not found');
            return;
        }

        try {
            // Show loading
            profileContent.innerHTML = '<div class="text-center py-8"><div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div><p>Loading profile...</p></div>';
            profileModal.classList.remove('hidden');
            profileModal.style.display = 'flex';

            // Check if user is admin
            const isAdmin = await this.checkIfAdmin();
            console.log('User is admin:', isAdmin);

            // Get user's quiz results
            console.log('Loading user results...');
            const userResults = await this.getUserResults();
            console.log('User results loaded:', userResults.length, 'results');
            
            // Calculate stats
            const stats = this.calculateUserStats(userResults);
            console.log('Stats calculated:', stats);
            
            // Render profile
            this.renderProfile(stats, userResults, isAdmin);
            
        } catch (error) {
            console.error('Error loading profile:', error);
            profileContent.innerHTML = `
                <div class="text-center py-8">
                    <i class="fas fa-exclamation-triangle text-4xl text-red-400 mb-4"></i>
                    <h3 class="text-lg font-semibold text-red-600 mb-2">Error Loading Profile</h3>
                    <p class="text-gray-600 dark:text-gray-400 mb-4">${error.message}</p>
                    <button onclick="window.authManager.showProfile()" class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                        Try Again
                    </button>
                </div>
            `;
        }
    }

    async getUserResults() {
        const snapshot = await db.collection('quizResults')
            .where('userId', '==', this.currentUser.uid)
            .get();
        
        // Sort by timestamp manually to avoid index requirement
        const results = snapshot.docs.map(doc => doc.data());
        return results.sort((a, b) => {
            if (a.timestamp && b.timestamp) {
                return b.timestamp.seconds - a.timestamp.seconds;
            }
            return 0;
        });
    }

    calculateUserStats(results) {
        if (results.length === 0) {
            return {
                totalQuizzes: 0,
                averageScore: 0,
                totalQuestions: 0,
                correctAnswers: 0,
                subjects: []
            };
        }

        const totalQuizzes = results.length;
        const totalQuestions = results.reduce((sum, result) => sum + result.totalQuestions, 0);
        const correctAnswers = results.reduce((sum, result) => sum + result.score, 0);
        const averageScore = Math.round((correctAnswers / totalQuestions) * 100);
        
        // Get unique subjects
        const subjects = [...new Set(results.map(result => result.subject))];

        return {
            totalQuizzes,
            averageScore,
            totalQuestions,
            correctAnswers,
            subjects
        };
    }

    renderProfile(stats, results, isAdmin = false) {
        const profileContent = document.getElementById('profileContent');
        const displayName = this.currentUser.displayName || this.currentUser.email;
        const firstLetter = displayName.charAt(0).toUpperCase();

        const recentResultsHTML = results.length > 0 ? `
            <div>
                <h3 class="text-lg font-semibold mb-4">Recent Quiz Results</h3>
                <div class="space-y-2 max-h-64 overflow-y-auto">
                    ${results.slice(0, 10).map(result => `
                        <div class="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                            <div>
                                <div class="font-medium">${result.quizTitle || 'Quiz'}</div>
                                <div class="text-sm text-gray-600 dark:text-gray-400">${result.subject || 'Unknown Subject'}</div>
                            </div>
                            <div class="text-right">
                                <div class="font-bold ${result.percentage >= 70 ? 'text-green-600' : result.percentage >= 50 ? 'text-yellow-600' : 'text-red-600'}">
                                    ${result.percentage || 0}%
                                </div>
                                <div class="text-sm text-gray-600 dark:text-gray-400">${result.score || 0}/${result.totalQuestions || 0}</div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : `
            <div class="text-center py-8">
                <i class="fas fa-chart-line text-4xl text-gray-400 mb-4"></i>
                <h3 class="text-lg font-semibold text-gray-600 dark:text-gray-400 mb-2">No Quiz Results Yet</h3>
                <p class="text-gray-500 dark:text-gray-500">Take some quizzes to see your results here!</p>
            </div>
        `;

        profileContent.innerHTML = `
            <div class="space-y-6">
                <!-- Profile Header -->
                <div class="text-center">
                    <div class="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center text-white text-3xl font-bold mx-auto mb-4">
                        ${firstLetter}
                    </div>
                    <h2 class="text-2xl font-bold" id="profileDisplayName">${displayName}</h2>
                    <p class="text-gray-600 dark:text-gray-400">${this.currentUser.email}</p>
                    <div class="flex justify-center space-x-2 mt-2">
                        <button id="editNameBtn" class="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
                            <i class="fas fa-edit mr-1"></i>Edit Name
                        </button>
                        ${isAdmin ? `
                            <button id="adminBtn" class="px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm">
                                <i class="fas fa-cog mr-1"></i>Admin Panel
                            </button>
                        ` : ''}
                    </div>
                </div>

                <!-- Edit Name Form (Hidden by default) -->
                <div id="editNameForm" class="hidden bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                    <h3 class="text-lg font-semibold mb-3">Change Display Name</h3>
                    <div class="space-y-3">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Display Name</label>
                            <input type="text" id="newDisplayName" class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white" placeholder="Enter your display name" value="${displayName}">
                            <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">This name will be shown in leaderboards</p>
                        </div>
                        <div class="flex space-x-2">
                            <button id="saveNameBtn" class="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                                <i class="fas fa-save mr-1"></i>Save
                            </button>
                            <button id="cancelEditBtn" class="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600">
                                <i class="fas fa-times mr-1"></i>Cancel
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Stats Grid -->
                <div class="grid grid-cols-2 gap-4">
                    <div class="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 text-center">
                        <div class="text-2xl font-bold text-blue-600">${stats.totalQuizzes}</div>
                        <div class="text-sm text-gray-600 dark:text-gray-400">Quizzes Taken</div>
                    </div>
                    <div class="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 text-center">
                        <div class="text-2xl font-bold text-green-600">${stats.averageScore}%</div>
                        <div class="text-sm text-gray-600 dark:text-gray-400">Average Score</div>
                    </div>
                    <div class="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 text-center">
                        <div class="text-2xl font-bold text-purple-600">${stats.correctAnswers}</div>
                        <div class="text-sm text-gray-600 dark:text-gray-400">Correct Answers</div>
                    </div>
                    <div class="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 text-center">
                        <div class="text-2xl font-bold text-orange-600">${stats.subjects.length}</div>
                        <div class="text-sm text-gray-600 dark:text-gray-400">Subjects Studied</div>
                    </div>
                </div>

                <!-- Game Stats -->
                ${window.gameManager && window.gameManager.userStats ? `
                <div class="bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg p-4 text-white">
                    <h3 class="text-lg font-semibold mb-3">🎮 Game Stats</h3>
                    <div class="grid grid-cols-2 gap-4">
                        <div class="text-center">
                            <div class="text-2xl font-bold text-yellow-300">Level ${window.gameManager.userStats.level}</div>
                            <div class="text-sm opacity-75">Current Level</div>
                        </div>
                        <div class="text-center">
                            <div class="text-2xl font-bold text-yellow-300">${window.gameManager.userStats.gold} 🪙</div>
                            <div class="text-sm opacity-75">Gold</div>
                        </div>
                        <div class="text-center">
                            <div class="text-2xl font-bold text-yellow-300">${window.gameManager.userStats.stats.streak}</div>
                            <div class="text-sm opacity-75">Current Streak</div>
                        </div>
                        <div class="text-center">
                            <div class="text-2xl font-bold text-yellow-300">${window.gameManager.userStats.stats.perfectScores}</div>
                            <div class="text-sm opacity-75">Perfect Scores</div>
                        </div>
                    </div>
                    <div class="mt-3">
                        <div class="text-sm opacity-75 mb-1">XP Progress</div>
                        <div class="w-full bg-white bg-opacity-20 rounded-full h-2">
                            <div class="bg-yellow-300 h-2 rounded-full" style="width: ${window.gameManager.getXPProgress().percentage}%"></div>
                        </div>
                        <div class="text-xs opacity-75 mt-1">${window.gameManager.getXPProgress().current}/${window.gameManager.getXPProgress().required} XP</div>
                    </div>
                </div>
                ` : ''}

                <!-- Recent Results -->
                ${recentResultsHTML}
            </div>
        `;

        // Add event listeners for name editing
        this.setupNameEditListeners();
    }

    setupNameEditListeners() {
        const editNameBtn = document.getElementById('editNameBtn');
        const editNameForm = document.getElementById('editNameForm');
        const saveNameBtn = document.getElementById('saveNameBtn');
        const cancelEditBtn = document.getElementById('cancelEditBtn');
        const newDisplayNameInput = document.getElementById('newDisplayName');

        if (editNameBtn) {
            editNameBtn.addEventListener('click', () => {
                editNameForm.classList.remove('hidden');
                newDisplayNameInput.focus();
            });
        }

        if (cancelEditBtn) {
            cancelEditBtn.addEventListener('click', () => {
                editNameForm.classList.add('hidden');
                newDisplayNameInput.value = this.currentUser.displayName || this.currentUser.email;
            });
        }

        if (saveNameBtn) {
            saveNameBtn.addEventListener('click', () => {
                this.saveDisplayName(newDisplayNameInput.value.trim());
            });
        }

        if (newDisplayNameInput) {
            newDisplayNameInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.saveDisplayName(newDisplayNameInput.value.trim());
                }
            });
        }

        // Admin button listener
        const adminBtn = document.getElementById('adminBtn');
        if (adminBtn) {
            adminBtn.addEventListener('click', () => {
                window.open('admin.html', '_blank');
            });
        }
    }

    async saveDisplayName(newName) {
        if (!newName) {
            alert('Please enter a display name');
            return;
        }

        if (newName.length > 50) {
            alert('Display name must be 50 characters or less');
            return;
        }

        try {
            // Update user profile in Firebase Auth
            await this.currentUser.updateProfile({
                displayName: newName
            });

            // Update the UI
            document.getElementById('profileDisplayName').textContent = newName;
            document.getElementById('editNameForm').classList.add('hidden');
            
            // Update avatar in header
            this.updateUserAvatar();

            // Show success message
            const saveBtn = document.getElementById('saveNameBtn');
            const originalText = saveBtn.innerHTML;
            saveBtn.innerHTML = '<i class="fas fa-check mr-1"></i>Saved!';
            saveBtn.classList.remove('bg-green-600', 'hover:bg-green-700');
            saveBtn.classList.add('bg-green-500');
            
            setTimeout(() => {
                saveBtn.innerHTML = originalText;
                saveBtn.classList.remove('bg-green-500');
                saveBtn.classList.add('bg-green-600', 'hover:bg-green-700');
            }, 2000);

            console.log('Display name updated successfully');

        } catch (error) {
            console.error('Error updating display name:', error);
            alert('Failed to update display name. Please try again.');
        }
    }

    getCurrentUser() {
        return this.currentUser;
    }

    isSignedIn() {
        return this.currentUser !== null;
    }

    loadContentAfterSignIn() {
        // Load subjects
        if (typeof loadSubjects === 'function') {
            console.log('Loading subjects after sign in...');
            loadSubjects();
        }
        
        // Load leaderboard
        if (window.leaderboardManager && typeof window.leaderboardManager.loadGlobalLeaderboard === 'function') {
            console.log('Loading leaderboard after sign in...');
            window.leaderboardManager.loadGlobalLeaderboard();
        } else {
            // Mark leaderboard as complete if not available
            if (window.loadingManager) {
                window.loadingManager.completeStep('leaderboard');
            }
        }
    }

    async setupPersistentAuth() {
        try {
            // Set persistence to LOCAL for long-term sign-in
            await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
            console.log('✅ Auth persistence configured for long-term sign-in');
            
            // Check if user is already signed in
            const currentUser = auth.currentUser;
            if (currentUser) {
                console.log('✅ User already signed in, restoring session...');
                this.currentUser = currentUser;
                this.updateUI();
                
                // Show a brief notification that session was restored
                this.showSessionRestoredNotification();
            } else {
                console.log('ℹ️ No existing session found');
            }
        } catch (error) {
            console.error('Error setting up persistent auth:', error);
        }
    }

    showSessionRestoredNotification() {
        // Create a subtle notification that session was restored
        const notification = document.createElement('div');
        notification.className = 'fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg z-50 flex items-center';
        notification.innerHTML = `
            <i class="fas fa-check-circle mr-2"></i>
            <span>Welcome back! Session restored</span>
        `;
        
        document.body.appendChild(notification);
        
        // Remove notification after 3 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
    }

    // Method to check if user session is still valid
    async checkSessionValidity() {
        if (!this.currentUser) return false;
        
        try {
            // Refresh the user's token to check if it's still valid
            await this.currentUser.getIdToken(true);
            console.log('✅ User session is still valid');
            return true;
        } catch (error) {
            console.log('❌ User session expired or invalid');
            return false;
        }
    }

    // Method to handle token refresh
    async refreshUserToken() {
        if (!this.currentUser) return null;
        
        try {
            const token = await this.currentUser.getIdToken(true);
            console.log('✅ User token refreshed');
            return token;
        } catch (error) {
            console.error('Error refreshing token:', error);
            return null;
        }
    }
}

// Initialize auth manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.authManager = new AuthManager();
});
