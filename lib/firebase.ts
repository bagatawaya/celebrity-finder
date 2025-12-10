import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDvYGYSyKrU7dTL5IZ-KyRX4OwTP4ci9l8",
  authDomain: "celebrity-48716.firebaseapp.com",
  projectId: "celebrity-48716",
  storageBucket: "celebrity-48716.firebasestorage.app",
  messagingSenderId: "842195146132",
  appId: "1:842195146132:web:3037dc6830255ec4732b81",
  measurementId: "G-EWL9JSG9H7"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db };
