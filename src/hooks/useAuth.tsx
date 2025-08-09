import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  isDemoCredentials,
  isDemoUser,
  enableDemoMode,
  disableDemoMode,
  isDemoModeEnabled,
  createDemoUser,
  createDemoSession
} from '@/utils/demoMode';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isDemoMode: boolean;
  signUp: (email: string, password: string, userData: any) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Check if demo mode is already enabled
    if (isDemoModeEnabled()) {
      const demoUser = createDemoUser();
      const demoSession = createDemoSession();
      setUser(demoUser);
      setSession(demoSession);
      setIsDemoMode(true);
      setLoading(false);
      return;
    }

    // Set up auth state listener for real users
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (isDemoUser(session?.user?.email)) {
          // If somehow a demo user session comes through, switch to demo mode
          enableDemoMode();
          setIsDemoMode(true);
          setUser(createDemoUser());
          setSession(createDemoSession());
        } else {
          setSession(session);
          setUser(session?.user ?? null);
          setIsDemoMode(false);
        }
        setLoading(false);
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (isDemoUser(session?.user?.email)) {
        enableDemoMode();
        setIsDemoMode(true);
        setUser(createDemoUser());
        setSession(createDemoSession());
      } else {
        setSession(session);
        setUser(session?.user ?? null);
        setIsDemoMode(false);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, userData: any) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: userData
      }
    });

    if (error) {
      toast({
        title: "Sign up failed",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Sign up successful!",
        description: "Please check your email to verify your account.",
      });
    }

    return { error };
  };

  const signIn = async (email: string, password: string) => {
    try {
      // Check if this is demo credentials
      if (isDemoCredentials(email, password)) {
        console.log('Demo credentials detected, enabling demo mode');
        enableDemoMode();
        const demoUser = createDemoUser();
        const demoSession = createDemoSession();

        setUser(demoUser);
        setSession(demoSession);
        setIsDemoMode(true);

        toast({
          title: "Demo Mode Activated",
          description: "You are now viewing the app with sample data for demonstration purposes.",
        });

        return { error: null };
      }

      // Regular authentication for non-demo users
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        // Check if this is a network/configuration error
        if (error.message.includes('fetch') || error.message.includes('network') || error.message.includes('Failed to fetch')) {
          toast({
            title: "Connection Error",
            description: "Unable to connect to authentication service. This might be a temporary issue.",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Sign in failed",
            description: error.message,
            variant: "destructive",
          });
        }
      } else {
        // Successful real user login
        setIsDemoMode(false);
        disableDemoMode();
      }

      return { error };
    } catch (error) {
      console.error('Auth error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown authentication error';

      toast({
        title: "Authentication Error",
        description: `Connection failed: ${errorMessage}`,
        variant: "destructive",
      });

      return { error: { message: errorMessage } };
    }
  };

  const signOut = async () => {
    if (isDemoMode) {
      // Demo mode sign out
      disableDemoMode();
      setUser(null);
      setSession(null);
      setIsDemoMode(false);

      toast({
        title: "Signed out",
        description: "Demo session ended.",
      });
      return;
    }

    // Regular sign out
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({
        title: "Sign out failed",
        description: error.message,
        variant: "destructive",
      });
    } else {
      setIsDemoMode(false);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      loading,
      isDemoMode,
      signUp,
      signIn,
      signOut,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
