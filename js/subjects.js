// Subjects management
class SubjectsManager {
    constructor() {
        this.subjectsGrid = document.getElementById('subjectsGrid');
        this.loadingSubjects = document.getElementById('loadingSubjects');
        this.subjects = [];
        this.init();
    }

    init() {
        // Load subjects when DOM is ready and Firebase is available
        document.addEventListener('DOMContentLoaded', () => {
            // Wait for Firebase to be available
            this.waitForFirebase();
        });
    }

    waitForFirebase() {
        if (typeof db !== 'undefined' && db) {
            console.log('Firebase is ready, loading subjects...');
            this.loadSubjects();
        } else {
            console.log('Waiting for Firebase...');
            setTimeout(() => this.waitForFirebase(), 100);
        }
    }

    async loadSubjects() {
        try {
            console.log('Loading subjects from Firestore...');
            
            // Show loading state
            this.subjectsGrid.innerHTML = `
                <div class="col-span-full text-center py-8">
                    <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p class="text-gray-600 dark:text-gray-400">Loading subjects...</p>
                </div>
            `;
            
            // Fetch subjects from Firestore
            const snapshot = await db.collection('subjects').get();
            console.log('Found', snapshot.size, 'subjects');
            
            if (snapshot.empty) {
                this.subjectsGrid.innerHTML = `
                    <div class="col-span-full text-center py-8">
                        <i class="fas fa-book text-4xl text-gray-400 mb-4"></i>
                        <h3 class="text-xl font-semibold text-gray-600 dark:text-gray-400 mb-2">No Subjects Available</h3>
                        <p class="text-gray-500 dark:text-gray-500">Subjects will appear here once they are added by an admin.</p>
                    </div>
                `;
                return;
            }
            
            // Clear and render subjects directly
            this.subjectsGrid.innerHTML = '';
            this.subjects = [];
            
            snapshot.forEach(doc => {
                const subject = {
                    id: doc.id,
                    ...doc.data()
                };
                this.subjects.push(subject);
                console.log('Rendering subject:', subject);
                
                const subjectCard = this.createSubjectCard(subject);
                this.subjectsGrid.appendChild(subjectCard);
            });
            
            // Set up click handlers
            this.setupSubjectClickHandlers();
            
            console.log('Subjects rendered successfully');
            
        } catch (error) {
            console.error('Error loading subjects:', error);
            this.showError('Failed to load subjects. Please try again.');
        }
    }


    createSubjectCard(subject) {
        const card = document.createElement('div');
        card.className = 'subject-card bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1';
        card.setAttribute('data-subject', subject.id);
        
        // Get icon and color based on subject
        const iconInfo = this.getSubjectIcon(subject.id);
        
        card.innerHTML = `
            <div class="p-6">
                <div class="text-center">
                    <i class="${iconInfo.icon} text-4xl ${iconInfo.color} mb-4"></i>
                    <h3 class="text-xl font-semibold mb-2">${subject.name}</h3>
                    <p class="text-gray-600 dark:text-gray-400 text-sm">${subject.description || 'Test your knowledge'}</p>
                </div>
            </div>
        `;
        
        return card;
    }

    getSubjectIcon(subjectId) {
        // Default icon mapping
        const iconMap = {
            'anatomy': { icon: 'fas fa-heartbeat', color: 'text-red-500' },
            'biochemistry': { icon: 'fas fa-flask', color: 'text-green-500' },
            'oral-surgery': { icon: 'fas fa-cut', color: 'text-blue-500' },
            'pharmacology': { icon: 'fas fa-pills', color: 'text-yellow-500' },
            'pathology': { icon: 'fas fa-microscope', color: 'text-purple-500' },
            'physiology': { icon: 'fas fa-lungs', color: 'text-indigo-500' },
            'microbiology': { icon: 'fas fa-bacteria', color: 'text-pink-500' },
            'histology': { icon: 'fas fa-search', color: 'text-orange-500' },
            'immunology': { icon: 'fas fa-shield-virus', color: 'text-cyan-500' },
            'pharmacology': { icon: 'fas fa-pills', color: 'text-yellow-500' }
        };

        return iconMap[subjectId] || { icon: 'fas fa-book', color: 'text-gray-500' };
    }

    setupSubjectClickHandlers() {
        // Set up click handlers for subject cards
        document.querySelectorAll('.subject-card').forEach(card => {
            card.addEventListener('click', () => {
                const subject = card.dataset.subject;
                console.log('Subject clicked:', subject);
                
                // Check if user is signed in
                if (!window.authManager || !window.authManager.isSignedIn()) {
                    alert('Please sign in to access quizzes.');
                    return;
                }
                
                // Show quiz list for this subject
                if (window.quizManager) {
                    window.quizManager.showQuizList(subject);
                } else {
                    console.error('Quiz manager not available');
                }
            });
        });
    }

    showError(message) {
        this.loadingSubjects.classList.add('hidden');
        this.subjectsGrid.innerHTML = `
            <div class="col-span-full text-center py-8">
                <i class="fas fa-exclamation-triangle text-4xl text-red-400 mb-4"></i>
                <h3 class="text-xl font-semibold text-red-600 dark:text-red-400 mb-2">Error Loading Subjects</h3>
                <p class="text-gray-500 dark:text-gray-500">${message}</p>
                <button onclick="window.location.reload()" class="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                    Try Again
                </button>
            </div>
        `;
    }

    // Method to refresh subjects (can be called from other parts of the app)
    refreshSubjects() {
        this.loadSubjects();
    }
}

// Initialize subjects manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.subjectsManager = new SubjectsManager();
});
