# MolarMind - Dental Quiz Platform

A modern, responsive quiz platform designed specifically for dental students. Built with HTML, CSS, TailwindCSS, JavaScript, and Firebase.

## Features

- 🏠 **Homepage with Subject Cards**: Clean, card-based layout with 6 dental subjects
- 🌙 **Dark/Light Theme Toggle**: Seamless theme switching with persistent storage
- 🔐 **Google Sign-In**: Firebase Authentication integration
- 📝 **Interactive Quizzes**: Multiple-choice questions with real-time progress tracking
- 🏆 **Leaderboards**: Both subject-specific and global leaderboards
- 📊 **Results Tracking**: Automatic saving of quiz results to Firestore
- 📱 **Responsive Design**: Works perfectly on desktop, tablet, and mobile devices

## Subjects Included

- **Anatomy**: Study of body structures and organs
- **Biochemistry**: Chemical processes in living organisms
- **Oral Surgery**: Surgical procedures in oral cavity
- **Pharmacology**: Study of drugs and medications
- **Pathology**: Study of diseases and their causes
- **Physiology**: Study of body functions and processes

## Setup Instructions

### 1. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or use an existing one
3. Enable Authentication and Firestore Database
4. In Authentication, enable Google Sign-In
5. In Firestore, create the following collections structure:
   ```
   subjects/
     ├── anatomy/
     │   └── quizzes/
     │       ├── lec1/
     │       └── lec2/
     ├── biochemistry/
     │   └── quizzes/
     │       └── lec1/
     ├── oral-surgery/
     │   └── quizzes/
     │       └── lec1/
     ├── pharmacology/
     │   └── quizzes/
     │       └── lec1/
     ├── pathology/
     │   └── quizzes/
     │       └── lec1/
     └── physiology/
         └── quizzes/
             └── lec1/
   quizResults/
     └── (auto-generated documents)
   ```

### 2. Configure Firebase

1. Open `js/firebase-config.js`
2. Replace the placeholder values with your actual Firebase configuration:
   ```javascript
   const firebaseConfig = {
       apiKey: "your-actual-api-key",
       authDomain: "your-project.firebaseapp.com",
       projectId: "your-actual-project-id",
       storageBucket: "your-project.appspot.com",
       messagingSenderId: "your-sender-id",
       appId: "your-app-id"
   };
   ```

### 3. Import Sample Data

1. Use the provided `sample-data.json` file to populate your Firestore database
2. You can use the Firebase Console to import this data, or create a script to upload it programmatically

### 4. Deploy

1. Simply open `index.html` in a web browser
2. Or deploy to any static hosting service (Netlify, Vercel, GitHub Pages, etc.)

## File Structure

```
MolarMind/
├── index.html              # Main HTML file
├── js/
│   ├── firebase-config.js  # Firebase configuration
│   ├── auth.js            # Authentication management
│   ├── theme.js           # Dark/light theme toggle
│   ├── quiz.js            # Quiz functionality
│   ├── leaderboard.js     # Leaderboard management
│   └── app.js             # Main application logic
├── sample-data.json       # Sample quiz data for Firestore
└── README.md              # This file
```

## Usage

1. **Sign In**: Click "Sign In with Google" to authenticate
2. **Select Subject**: Click on any subject card to view available quizzes
3. **Take Quiz**: Select a quiz and answer the multiple-choice questions
4. **View Results**: See your score and percentage after completing a quiz
5. **Check Leaderboards**: View global leaderboard or subject-specific rankings

## Customization

### Adding New Subjects

1. Add a new subject card in `index.html`
2. Update the subject mapping in `js/quiz.js` and `js/leaderboard.js`
3. Add corresponding data to Firestore

### Adding New Quizzes

1. Add quiz data to the appropriate subject collection in Firestore
2. Follow the structure defined in `sample-data.json`

### Styling

The app uses TailwindCSS for styling. You can customize the appearance by:
- Modifying Tailwind classes in the HTML
- Adding custom CSS in the `<style>` section
- Updating the color scheme and theme variables

## Browser Support

- Chrome (recommended)
- Firefox
- Safari
- Edge

## Contributing

Feel free to contribute to this project by:
- Adding new features
- Improving the UI/UX
- Adding more quiz content
- Fixing bugs
- Improving documentation

## License

This project is open source and available under the MIT License.
