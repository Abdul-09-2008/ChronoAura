import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBgtuvee8JhPl6Tl6jWtp3rn7IVoeLdhRE",
  authDomain: "chronoaura-ecbb3.firebaseapp.com",
  projectId: "chronoaura-ecbb3",
  storageBucket: "chronoaura-ecbb3.firebasestorage.app",
  messagingSenderId: "321266893558",
  appId: "1:321266893558:web:e566b4d5accd4353b362d7",
  measurementId: "G-04NSPNWP8X",
  firestoreDatabaseId: "(default)"
};

const app = initializeApp(firebaseConfig);
export const db =
  firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Initialize Analytics lazily only when the browser environment supports it
if (typeof window !== 'undefined') {
  import('firebase/analytics')
    .then(async ({ isSupported, getAnalytics }) => {
      if (await isSupported()) {
        getAnalytics(app);
      }
    })
    .catch(() => {
      // Analytics is optional and may be blocked in sandboxed iframes or by ad blockers
    });
}

export type OperationType = 'read' | 'write' | 'delete' | 'list';

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string;
  authInfo: {
    userId?: string;
    email?: string;
    emailVerified?: boolean;
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string): FirestoreErrorInfo {
  const errMessage = error instanceof Error ? error.message : String(error);
  const currentUser = auth.currentUser;
  
  const errorInfo: FirestoreErrorInfo = {
    error: errMessage,
    operationType,
    path,
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email || undefined,
      emailVerified: currentUser?.emailVerified
    }
  };

  console.error('Firestore Error Details:', errorInfo);
  return errorInfo;
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('offline')) {
      console.warn('Firestore is offline:', error.message);
      return false;
    }
    return true;
  }
}
