import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types/user';
import { userService, normalizeUser } from '../services/userService';
import { ApiError, apiRequest, isApiEnabled } from '../services/apiClient';
import {
  googleSignIn,
  googleSignOut,
  isFirebaseConfigured,
  describeFirebaseError,
} from '../services/firebase';

export interface GoogleLoginResult {
  ok: boolean;
  error?: string;
  user?: User;
}

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
  user?: User;
}

/** Credenciales de demostración mostradas en la pantalla de login. */
const DEMO_PASSWORDS: Record<string, string> = {
  'superadmin@plataforma.com': 'super123',
  'docente1@plataforma.com': 'docente123',
  'docente2@plataforma.com': 'docente123',
  'alumno1@plataforma.com': 'alumno123',
  'alumno2@plataforma.com': 'alumno123',
};

interface AuthResponse {
  token?: string;
  user?: unknown;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<User | null>;
  register: (input: RegisterInput) => Promise<AuthResult>;
  loginWithGoogle: () => Promise<GoogleLoginResult>;
  updateProfile: (updates: Partial<User>) => Promise<User | null>;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAdmin: boolean;
  isInstructor: boolean;
  isSuperAdmin: boolean;
  isStudent: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

/** Normaliza la respuesta de autenticación del backend. */
const readAuthUser = (data: AuthResponse | unknown): User => {
  const payload = (data ?? {}) as AuthResponse & Record<string, unknown>;
  return normalizeUser(payload.user ?? payload);
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  // Evita que las rutas protegidas redirijan al login antes de restaurar la sesión.
  const [isLoading, setIsLoading] = useState(true);

  /** Guarda la sesión actual en memoria y localStorage. */
  const persistSession = (account: User, token?: string) => {
    setUser(account);
    localStorage.setItem('user', JSON.stringify(account));
    if (token) localStorage.setItem('authToken', token);
  };

  useEffect(() => {
    let cancelled = false;

    const restoreSession = async () => {
      const withApi = isApiEnabled();

      if (withApi) {
        const token = localStorage.getItem('authToken');

        if (!token) {
          localStorage.removeItem('user');
          if (!cancelled) setIsLoading(false);
          return;
        }

        try {
          const data = await apiRequest<AuthResponse>('/auth/me');
          const account = readAuthUser(data);
          if (!account.id || account.isActive === false) {
            throw new Error('Sesión no válida');
          }
          if (!cancelled) {
            persistSession(account);
          }
        } catch {
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
          if (!cancelled) setUser(null);
        } finally {
          if (!cancelled) setIsLoading(false);
        }

        return;
      }

      // Respaldo local (sin backend).
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser) as User;
          if (!parsedUser?.id || !parsedUser?.role) {
            localStorage.removeItem('user');
          } else {
            // Refresca rol/estado por si un super admin los cambió en otra sesión.
            const currentUser = userService.getUserById(parsedUser.id);
            if (!currentUser || currentUser.isActive === false) {
              localStorage.removeItem('user');
            } else {
              const account: User = {
                ...parsedUser,
                role: currentUser.role,
                isActive: currentUser.isActive,
              };
              setUser(account);
              localStorage.setItem('user', JSON.stringify(account));
            }
          }
        } catch {
          localStorage.removeItem('user');
        }
      }

      if (!cancelled) setIsLoading(false);
    };

    restoreSession();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (email: string, password: string): Promise<User | null> => {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPassword = password.trim();

    if (isApiEnabled()) {
      try {
        const data = await apiRequest<AuthResponse>('/auth/login', {
          method: 'POST',
          body: { email: normalizedEmail, password: normalizedPassword },
        });
        const account = readAuthUser(data);
        if (!account.id || account.isActive === false) return null;
        persistSession(account, data?.token);
        return account;
      } catch {
        return null;
      }
    }

    // Las cuentas demo se resuelven por correo, no por ID, para que las
    // credenciales publicadas sigan funcionando aunque el localStorage cambie.
    if (DEMO_PASSWORDS[normalizedEmail] !== normalizedPassword) return null;

    // Super Admin
    if (normalizedEmail === 'superadmin@plataforma.com') {
      const superAdminUser: User = {
        id: '0',
        email: 'superadmin@plataforma.com',
        firstName: 'Super',
        lastName: 'Admin',
        avatar: 'https://images.unsplash.com/photo-1518791841217-8f162f221734?w=150&h=150&fit=crop',
        role: 'super_admin',
        createdAt: new Date().toISOString(),
        isActive: true,
      };
      persistSession(superAdminUser);
      return superAdminUser;
    }

    // Docente y alumno: restaura la cuenta demo con su rol canónico.
    const account = userService.restoreDemoUser(normalizedEmail);
    if (!account) return null;

    persistSession(account);
    return account;
  };

  const register = async (input: RegisterInput): Promise<AuthResult> => {
    const email = input.email.trim().toLowerCase();

    if (isApiEnabled()) {
      try {
        const data = await apiRequest<AuthResponse>('/auth/register', {
          method: 'POST',
          body: {
            firstName: input.firstName.trim(),
            lastName: input.lastName.trim(),
            email,
            password: input.password,
            role: 'student',
          },
        });
        const account = readAuthUser(data);
        persistSession(account, data?.token);
        return { ok: true, user: account };
      } catch (error) {
        const message =
          error instanceof ApiError
            ? error.message
            : error instanceof Error
            ? error.message
            : 'No se pudo crear la cuenta.';
        return { ok: false, error: message };
      }
    }

    if (userService.getUserByEmail(email)) {
      return { ok: false, error: 'Ya existe una cuenta con ese correo.' };
    }

    const account = await userService.createUser({
      email,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      role: 'student',
      isActive: true,
    });
    persistSession(account);
    return { ok: true, user: account };
  };

  const loginWithGoogle = async (): Promise<GoogleLoginResult> => {
    if (!isFirebaseConfigured()) {
      return {
        ok: false,
        error:
          'El inicio de sesión con Google aún no está configurado. Copia la configuración de tu proyecto de Firebase en el archivo .env (guíate de .env.example) y reinicia el servidor.',
      };
    }

    try {
      const profile = await googleSignIn();

      if (isApiEnabled()) {
        // El backend verifica el ID token de Firebase y emite el JWT de EDUNOVA.
        // La cuenta se crea en D1 la primera vez o se reutiliza si el correo ya existe.
        const data = await apiRequest<AuthResponse>('/auth/google', {
          method: 'POST',
          body: {
            idToken: profile.idToken,
          },
        });
        const account = readAuthUser(data);
        if (!account.id || account.isActive === false) {
          return {
            ok: false,
            error:
              'Tu cuenta está desactivada. Contacta al administrador de la plataforma.',
          };
        }
        persistSession(account, data?.token);
        return { ok: true, user: account };
      }

      // Si ya existe una cuenta con ese correo se reutiliza (conserva rol y progreso);
      // si no, se crea una cuenta nueva con rol de alumno.
      const existing = userService
        .getAllUsers()
        .find((u) => u.email.toLowerCase() === profile.email.toLowerCase());

      if (existing && existing.isActive === false) {
        return {
          ok: false,
          error: 'Tu cuenta está desactivada. Contacta al administrador de la plataforma.',
        };
      }

      const userAccount: User = existing
        ? { ...existing, avatar: profile.avatar || existing.avatar }
        : await userService.createUser({
            email: profile.email,
            firstName: profile.firstName,
            lastName: profile.lastName,
            avatar: profile.avatar,
            role: 'student',
          });

      persistSession(userAccount);
      return { ok: true, user: userAccount };
    } catch (error) {
      if (error instanceof ApiError) {
        return { ok: false, error: error.message };
      }
      return { ok: false, error: describeFirebaseError(error) };
    }
  };

  /** Actualiza el perfil del usuario actual y refresca la sesión. */
  const updateProfile = async (updates: Partial<User>): Promise<User | null> => {
    if (!user) return null;

    const updated = await userService.updateUser(user.id, updates);
    if (!updated) return null;

    // Conserva campos de sesión que la respuesta del backend no devuelve.
    const merged: User = { ...user, ...updated };
    persistSession(merged);
    return merged;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('authToken');
    // Cierra también la sesión de Google en Firebase (silencioso)
    googleSignOut().catch(() => undefined);
  };

  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        login, 
        register,
        loginWithGoogle, 
        updateProfile,
        logout, 
        isAuthenticated: !!user, 
        isLoading,
        isAdmin: user?.role === 'super_admin' || user?.role === 'instructor',
        isInstructor: user?.role === 'instructor',
        isSuperAdmin: user?.role === 'super_admin',
        isStudent: user?.role === 'student',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
