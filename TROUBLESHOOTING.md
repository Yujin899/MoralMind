# MolarMind Authentication Troubleshooting Guide

## Issue: Google Sign-In Popup Appears but Nothing Happens After Clicking "Allow"

This is a common issue with Firebase Authentication. Here are the steps to resolve it:

### 1. Check Firebase Console Settings

1. **Go to Firebase Console**: https://console.firebase.google.com/
2. **Select your project**: `molarmind-c7de4`
3. **Go to Authentication > Sign-in method**
4. **Enable Google Sign-In**:
   - Click on "Google" in the providers list
   - Toggle "Enable" to ON
   - Add your domain to "Authorized domains" if not already there:
     - `localhost` (for local testing)
     - Your actual domain (if deployed)
   - Click "Save"

### 2. Check Authorized Domains

In Firebase Console > Authentication > Settings > Authorized domains, make sure you have:
- `localhost` (for local development)
- Your actual domain (if deployed)
- `molarmind-c7de4.firebaseapp.com` (should be there by default)

### 3. Check OAuth Consent Screen

1. **Go to Google Cloud Console**: https://console.cloud.google.com/
2. **Select your project**: `molarmind-c7de4`
3. **Go to APIs & Services > OAuth consent screen**
4. **Make sure the OAuth consent screen is configured**:
   - User Type: External (unless you have a Google Workspace)
   - App name: MolarMind (or any name you prefer)
   - User support email: Your email
   - Developer contact information: Your email
   - Add scopes: `email`, `profile`, `openid`
   - Add test users: Add your email address

### 4. Check OAuth 2.0 Client IDs

1. **In Google Cloud Console, go to APIs & Services > Credentials**
2. **Find your OAuth 2.0 Client ID** (should be auto-created by Firebase)
3. **Click on it and check**:
   - Authorized JavaScript origins should include:
     - `http://localhost` (for local testing)
     - `https://yourdomain.com` (if deployed)
   - Authorized redirect URIs should include:
     - `https://molarmind-c7de4.firebaseapp.com/__/auth/handler`

### 5. Test with Debug Pages

Use the provided test pages to debug:

1. **Open `test-auth.html`** in your browser
2. **Check the console logs** for any errors
3. **Try the sign-in process** and see what happens
4. **Open `verify-firebase.html`** to test Firebase configuration

### 6. Common Error Codes and Solutions

| Error Code | Description | Solution |
|------------|-------------|----------|
| `auth/popup-closed-by-user` | User closed the popup | Normal behavior, user cancelled |
| `auth/popup-blocked` | Browser blocked the popup | Allow popups for your site |
| `auth/network-request-failed` | Network error | Check internet connection |
| `auth/unauthorized-domain` | Domain not authorized | Add domain to Firebase Console |
| `auth/operation-not-allowed` | Sign-in method not enabled | Enable Google Sign-in in Firebase Console |
| `auth/invalid-email` | Invalid email format | Check email validation |
| `auth/user-disabled` | User account disabled | Check user account status |

### 7. Browser-Specific Issues

**Chrome:**
- Make sure popups are allowed for your site
- Check if any extensions are blocking popups
- Try in incognito mode

**Firefox:**
- Check popup blocker settings
- Add your site to exceptions

**Safari:**
- Check popup blocker settings
- Make sure JavaScript is enabled

### 8. Debug Steps

1. **Open Browser Developer Tools** (F12)
2. **Go to Console tab**
3. **Try signing in** and watch for error messages
4. **Check Network tab** for failed requests
5. **Look for CORS errors** or authentication errors

### 9. Quick Fixes to Try

1. **Clear browser cache and cookies**
2. **Try in incognito/private mode**
3. **Disable browser extensions temporarily**
4. **Try a different browser**
5. **Check if you're using HTTPS** (required for production)

### 10. Verify Firebase Project

Make sure your Firebase project is properly set up:

1. **Project ID**: `molarmind-c7de4` ✅
2. **Authentication enabled**: ✅
3. **Google Sign-in enabled**: ✅
4. **Firestore Database enabled**: ✅
5. **Web app registered**: ✅

### 11. Test the Complete Flow

1. Open `test-auth.html`
2. Click "Sign In with Google"
3. Complete the Google sign-in process
4. Check if the user information appears
5. If successful, try the main application

### 12. If Still Not Working

If the issue persists:

1. **Check Firebase Console logs** for any errors
2. **Verify your Google Cloud Console settings**
3. **Try creating a new Firebase project** with a different Google account
4. **Check if there are any quota limits** on your Google Cloud project
5. **Contact Firebase support** if the issue is on their end

### 13. Alternative Sign-in Methods

If Google Sign-in continues to have issues, you can temporarily use email/password authentication:

1. Enable Email/Password in Firebase Console
2. Modify the auth.js file to use email/password instead
3. This can help isolate if the issue is Google-specific

### 14. Production Deployment

When deploying to production:

1. **Update authorized domains** in Firebase Console
2. **Use HTTPS** (required for production)
3. **Update OAuth redirect URIs** in Google Cloud Console
4. **Test thoroughly** before going live

Remember to check the browser console for specific error messages, as they will give you the exact cause of the authentication failure.
