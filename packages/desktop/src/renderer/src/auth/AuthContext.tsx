import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Usuario } from '@turnos/shared';
import { apiClient, TOKEN_STORAGE_KEY } from '../api/client';

interface AuthContextValue {
  usuario: Usuario | null;
  /** true mientras se valida un token guardado de una sesión anterior. */
  cargando: boolean;
  login: (email: string, password: string) => Promise<void>;
  registrarse: (nombre: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  // Al arrancar la app: si hay un token guardado de una sesión anterior, se
  // valida contra /api/auth/me en vez de asumir que sigue siendo válido (pudo
  // expirar). Mientras tanto `cargando` evita un parpadeo hacia /login.
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setCargando(false);
      return;
    }

    apiClient.auth
      .me()
      .then(({ usuario }) => setUsuario(usuario))
      .catch(() => localStorage.removeItem(TOKEN_STORAGE_KEY))
      .finally(() => setCargando(false));
  }, []);

  async function login(email: string, password: string): Promise<void> {
    const { usuario, token } = await apiClient.auth.login({ email, password });
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    setUsuario(usuario);
  }

  async function registrarse(nombre: string, email: string, password: string): Promise<void> {
    const { usuario, token } = await apiClient.auth.registro({ nombre, email, password });
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    setUsuario(usuario);
  }

  function logout(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUsuario(null);
  }

  return (
    <AuthContext.Provider value={{ usuario, cargando, login, registrarse, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return contexto;
}
