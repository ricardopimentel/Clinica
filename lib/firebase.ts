// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyA-2i3XZbEMFafrf2gm2ICT70LJ6YHNBiQ",
  authDomain: "clinica-hanna.firebaseapp.com",
  projectId: "clinica-hanna",
  storageBucket: "clinica-hanna.firebasestorage.app",
  messagingSenderId: "701092792106",
  appId: "1:701092792106:web:6def6b43918d2a84d98053",
  measurementId: "G-57YSX0XNET"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('https://www.googleapis.com/auth/calendar.events');

export { app, auth, db, analytics, storage, firebaseConfig, googleProvider };
