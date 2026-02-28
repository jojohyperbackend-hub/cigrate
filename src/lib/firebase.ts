import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

// Set cookie agar middleware bisa baca status login
function setSessionCookie(value: string | null) {
  if (typeof document === "undefined") return;
  if (value) {
    // Expire 7 hari
    const expires = new Date();
    expires.setDate(expires.getDate() + 7);
    document.cookie = `cigrate_session=${value}; path=/; expires=${expires.toUTCString()}; SameSite=Lax`;
  } else {
    // Hapus cookie
    document.cookie = "cigrate_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  }
}

// Auto sync cookie dengan Firebase Auth state
if (typeof window !== "undefined") {
  onAuthStateChanged(auth, (user) => {
    if (user) {
      // Pakai uid sebagai token session (bukan Firebase ID token)
      setSessionCookie(user.uid);
    } else {
      setSessionCookie(null);
    }
  });
}

export const loginGoogle = async () => {
  const result = await signInWithPopup(auth, provider);
  setSessionCookie(result.user.uid);
  return result;
};

export const logout = async () => {
  await signOut(auth);
  setSessionCookie(null);
};

export { auth };