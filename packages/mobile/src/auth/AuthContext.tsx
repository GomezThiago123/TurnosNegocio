import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Usuario } from '@turnos/shared';
import { apiClient, borrarToken, guardarToken, leerToken } from '../api/client';

interface AuthContextValue {
  usuario: Usuario | null;
  /** true mientras se valida un token guardado de una sesión anterior. */
  cargando: boolean;
  login: (email: string, password: string) => Promise<void>;
  registrarse: (nombre: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    (async () => {
      const token = await leerToken();
      if (!token) {
        setCargando(false);
        return;
      }
      try {
        const { usuario } = await apiClient.auth.me();
        setUsuario(usuario);
      } catch {
        await borrarToken();
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  async function login(email: string, password: string): Promise<void> {
    const { usuario, token } = await apiClient.auth.login({ email, password });
    await guardarToken(token);
    setUsuario(usuario);
  }

  async function registrarse(nombre: string, email: string, password: string): Promise<void> {
    const { usuario, token } = await apiClient.auth.registro({ nombre, email, password });
    await guardarToken(token);
    setUsuario(usuario);
  }

  async function logout(): Promise<void> {
    await borrarToken();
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
