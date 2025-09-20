// Firebase configuration
const firebaseConfig = {
    // Replace with your Firebase project configuration
    apiKey: "AIzaSyD2unswHpAyZnqCcfpPvmN23yP0LKEO6KU",
    authDomain: "molarmind-c7de4.firebaseapp.com",
    projectId: "molarmind-c7de4",
    storageBucket: "molarmind-c7de4.firebasestorage.app",
    messagingSenderId: "224128758387",
    appId: "1:224128758387:web:80110d5c24c15beabb7006",
    measurementId: "G-YZM4LLHS7L"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = firebase.auth();
const db = firebase.firestore();

// Export for use in other files
window.auth = auth;
window.db = db;
