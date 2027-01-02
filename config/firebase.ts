import { initializeApp } from "firebase/app";
import { getInstallations, Installations } from "firebase/installations";
import { getMessaging, Messaging } from "firebase/messaging";

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);

export const messaging: Messaging | null =
  typeof window !== "undefined" ? getMessaging(app) : null;

// Firebase Installation ID (FID) source. The backend identifies push devices by FID.
export const installations: Installations | null =
  typeof window !== "undefined" ? getInstallations(app) : null;
