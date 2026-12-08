import React, { createContext, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const LOCAL_USERS_KEY = 'simplifyme_local_users_v1';
const LOCAL_SESSION_KEY = 'simplifyme_local_session_v1';

const DEMO_USER = {
  id: 'demo-user-simplifyme',
  email: 'learner@simplifyme.app',
  user_metadata: { full_name: 'Alex Learner' },
  isDemo: true,
};

const AuthContext = createContext(null);

function readLocalUsers() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
  } catch {
    return [];
  }
}

function readLocalSession() {
  try {
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      const localSess = readLocalSession();
      if (localSess?.user) {
        setSession(localSess);
        setUser(localSess.user);
      }
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session || null);
      setUser(data.session?.user || null);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession || null);
      setUser(nextSession?.user || null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  function startLocalSession(nextUser) {
    const localSess = {
      access_token: 'local-workspace-token',
      user: nextUser,
    };
    try {
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(localSess));
    } catch {
      // ignore storage errors
    }
    setSession(localSess);
    setUser(nextUser);
    return { session: localSess, user: nextUser };
  }

  function enterDemoMode() {
    return startLocalSession(DEMO_USER);
  }

  async function signUp({ email, password, fullName }) {
    if (!isSupabaseConfigured || !supabase) {
      const cleanEmail = email.trim().toLowerCase();
      const users = readLocalUsers();
      if (users.some((u) => u.email === cleanEmail)) {
        throw new Error('An account with this email already exists. Please sign in instead.');
      }
      const newUser = {
        id: `local_${Date.now()}`,
        email: cleanEmail,
        password,
        user_metadata: { full_name: fullName || cleanEmail.split('@')[0] },
        isLocal: true,
      };
      try {
        localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify([...users, newUser]));
      } catch {
        // ignore
      }
      const { password: _pw, ...safeUser } = newUser;
      return startLocalSession(safeUser);
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName || '' },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    if (error) throw error;
    return data;
  }

  async function signIn({ email, password }) {
    if (!isSupabaseConfigured || !supabase) {
      const cleanEmail = email.trim().toLowerCase();
      if (cleanEmail === DEMO_USER.email) {
        return startLocalSession(DEMO_USER);
      }
      const users = readLocalUsers();
      const match = users.find((u) => u.email === cleanEmail && u.password === password);
      if (!match) {
        throw new Error('Invalid email or password. Try creating an account or use Instant Demo Mode.');
      }
      const { password: _pw, ...safeUser } = match;
      return startLocalSession(safeUser);
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async function signOut() {
    try {
      localStorage.removeItem(LOCAL_SESSION_KEY);
    } catch {
      // ignore
    }
    if (!isSupabaseConfigured || !supabase) {
      setSession(null);
      setUser(null);
      return;
    }
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
  }

  async function sendPasswordReset(email) {
    if (!isSupabaseConfigured || !supabase) {
      const cleanEmail = email.trim().toLowerCase();
      const users = readLocalUsers();
      const exists = users.some((u) => u.email === cleanEmail) || cleanEmail === DEMO_USER.email;
      if (!exists) {
        throw new Error('No local account found for that email address.');
      }
      return { ok: true, localReset: true };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  }

  async function updatePassword(newPassword) {
    if (!isSupabaseConfigured || !supabase) {
      const users = readLocalUsers();
      const updated = users.map((u) =>
        u.email === user?.email ? { ...u, password: newPassword } : u
      );
      try {
        localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return { user };
    }
    const { data, error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
    return data;
  }

  const isLocalMode = !isSupabaseConfigured || Boolean(user?.isDemo || user?.isLocal);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isConfigured: isSupabaseConfigured,
        isLocalMode,
        enterDemoMode,
        signUp,
        signIn,
        signOut,
        sendPasswordReset,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
