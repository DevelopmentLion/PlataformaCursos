import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types/user';
import { userService } from '../services/userService';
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

/** Credenciales de demostración mostradas en la pantalla de login. */
const DEMO_PASSWORDS: Record<string, string> = {
  'superadmin@plataforma.com': 'super123',
  'docente1@plataforma.com': 'docente123',
  'docente2@plataforma.com': 'docente123',
  'alumno1@plataforma.com': 'alumno123',
  'alumno2@plataforma.com': 'alumno123',
};

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<User | null>;
  loginWithGoogle: () => Promise<GoogleLoginResult>;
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

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  // Evita que las rutas protegidas redirijan al login antes de restaurar la sesión.
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Cargar usuario del localStorage al iniciar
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
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<User | null> => {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPassword = password.trim();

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
      setUser(superAdminUser);
      localStorage.setItem('user', JSON.stringify(superAdminUser));
      return superAdminUser;
    }

    // Docente y alumno: restaura la cuenta demo con su rol canónico.
    const account = userService.restoreDemoUser(normalizedEmail);
    if (!account) return null;

    setUser(account);
    localStorage.setItem('user', JSON.stringify(account));
    return account;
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
        : userService.createUser({
            email: profile.email,
            firstName: profile.firstName,
            lastName: profile.lastName,
            avatar: profile.avatar,
            role: 'student',
          });

      setUser(userAccount);
      localStorage.setItem('user', JSON.stringify(userAccount));
      return { ok: true, user: userAccount };
    } catch (error) {
      return { ok: false, error: describeFirebaseError(error) };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    // Cierra también la sesión de Google en Firebase (silencioso)
    googleSignOut().catch(() => undefined);
  };

  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        login, 
        loginWithGoogle, 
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
