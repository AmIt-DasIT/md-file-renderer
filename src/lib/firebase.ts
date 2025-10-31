import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyAyApb3CBHbk18MOkPOk9ReznkuSRXH4s4",
  authDomain: "md-file-renderer.firebaseapp.com",
  projectId: "md-file-renderer",
  storageBucket: "md-file-renderer.firebasestorage.app",
  messagingSenderId: "825780967909",
  appId: "1:825780967909:web:b1d5cdb3a3e935319ef70c",
  measurementId: "G-1Z8PBEKZ6D"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
