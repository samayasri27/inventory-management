/**
 * Demo Mode Management System
 * Handles demo user detection, mock data provision, and read-only restrictions
 */

export const DEMO_CREDENTIALS = {
  email: 'demo@example.com',
  password: 'demopass123',
};

export const DEMO_USER_ID = 'demo-user-mock-id';
export const DEMO_GROUP_ID = 'demo-group-mock-id';

/**
 * Check if email/password combination is for demo user
 */
export const isDemoCredentials = (email: string, password: string): boolean => {
  return email === DEMO_CREDENTIALS.email && password === DEMO_CREDENTIALS.password;
};

/**
 * Check if current user is demo user based on email
 */
export const isDemoUser = (userEmail?: string | null): boolean => {
  return userEmail === DEMO_CREDENTIALS.email;
};

/**
 * Check if user ID is demo user ID
 */
export const isDemoUserId = (userId?: string | null): boolean => {
  return userId === DEMO_USER_ID;
};

/**
 * Demo mode state management
 */
let demoModeEnabled = false;

export const enableDemoMode = () => {
  demoModeEnabled = true;
  localStorage.setItem('demo-mode', 'true');
  console.log('Demo mode enabled');
};

export const disableDemoMode = () => {
  demoModeEnabled = false;
  localStorage.removeItem('demo-mode');
  console.log('Demo mode disabled');
};

export const isDemoModeEnabled = (): boolean => {
  if (demoModeEnabled) return true;
  
  // Check localStorage for persistence across page reloads
  return localStorage.getItem('demo-mode') === 'true';
};

/**
 * Create mock user object for demo mode
 */
export const createDemoUser = () => ({
  id: DEMO_USER_ID,
  email: DEMO_CREDENTIALS.email,
  user_metadata: {
    full_name: 'Demo User',
  },
  app_metadata: {},
  aud: 'authenticated',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  phone: null,
  confirmation_sent_at: null,
  confirmed_at: new Date().toISOString(),
  recovery_sent_at: null,
  email_change_sent_at: null,
  new_email: null,
  invited_at: null,
  action_link: null,
  email_confirmed_at: new Date().toISOString(),
  phone_confirmed_at: null,
  last_sign_in_at: new Date().toISOString(),
  role: 'authenticated',
  factors: [],
});

/**
 * Create mock session object for demo mode
 */
export const createDemoSession = () => ({
  access_token: 'demo-access-token',
  refresh_token: 'demo-refresh-token',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  token_type: 'bearer' as const,
  user: createDemoUser(),
});

/**
 * Check if an operation should be restricted in demo mode
 */
export const isDemoModeRestricted = (operation: 'create' | 'update' | 'delete'): boolean => {
  if (!isDemoModeEnabled()) return false;
  
  // In demo mode, restrict all modifications
  return ['create', 'update', 'delete'].includes(operation);
};

/**
 * Show demo mode notification
 */
export const showDemoModeToast = (toast: any, operation?: string) => {
  if (!isDemoModeEnabled()) return;
  
  toast({
    title: "Demo Mode",
    description: operation 
      ? `${operation} is disabled in demo mode. This is read-only data for showcase purposes.`
      : "You are in demo mode with sample data for showcase purposes.",
    variant: "default",
  });
};
