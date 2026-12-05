import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';

/**
 * Configuración de Firebase tomada de variables de entorno (ver .env.example).
 * Estos valores son públicos: Firebase los valida por dominio autorizado.
 */
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
};

/** Indica si el usuario ya llenó la configuración en el archivo .env */
export const isFirebaseConfigured = (): boolean =>
  Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId,
  );

/** Inicializa Firebase solo cuando se necesita (y una sola vez) */
const getFirebaseApp = (): FirebaseApp => {
  const existing = getApps()[0];
  if (existing) return existing;
  return initializeApp(firebaseConfig);
};

/** Perfil normalizado a partir de la cuenta de Google */
export interface GoogleProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  /** ID token firmado por Firebase; el backend lo verifica antes de crear la sesión. */
  idToken: string;
}

/**
 * Abre el popup "Continuar con Google" y devuelve el perfil verificado.
 * Firebase valida el token del lado del SDK, así que los datos son confiables.
 */
export const googleSignIn = async (): Promise<GoogleProfile> => {
  const auth = getAuth(getFirebaseApp());
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);

  const { uid, email, displayName, photoURL } = result.user;
  const safeEmail = email || '';
  const nameParts = (displayName || '').trim().split(/\s+/);
  const firstName = nameParts[0] || safeEmail.split('@')[0] || 'Alumno';
  const lastName = nameParts.slice(1).join(' ') || 'Google';
  const idToken = await result.user.getIdToken();

  return {
    id: uid,
    email: safeEmail,
    firstName,
    lastName,
    avatar: photoURL || undefined,
    idToken,
  };
};

/** Cierra la sesión de Google en Firebase (para usar en el logout global) */
export const googleSignOut = async (): Promise<void> => {
  if (!isFirebaseConfigured()) return;
  await firebaseSignOut(getAuth(getFirebaseApp()));
};

/** Mensajes de error en español para los fallos más comunes del popup */
export const describeFirebaseError = (error: unknown): string => {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Cancelaste el inicio de sesión con Google.';
    case 'auth/popup-blocked':
      return 'Tu navegador bloqueó la ventana emergente. Permite ventanas emergentes para este sitio e intenta de nuevo.';
    case 'auth/unauthorized-domain':
      return 'Este dominio no está autorizado en Firebase. Agrégalo en Authentication → Settings → Authorized domains.';
    case 'auth/operation-not-allowed':
      return 'El proveedor de Google no está habilitado en Firebase (Authentication → Sign-in method).';
    case 'auth/network-request-failed':
      return 'Error de red al contactar Google. Revisa tu conexión.';
    default:
      return 'No se pudo iniciar sesión con Google. Intenta de nuevo.';
  }
};
