import { supabase } from '@/integrations/supabase/client';

/**
 * Test Supabase connection and configuration
 */
export const testSupabaseConnection = async () => {
  try {
    console.log('Testing Supabase connection...');
    
    // Test 1: Basic client initialization
    console.log('Supabase client:', supabase);
    console.log('Supabase URL:', supabase.supabaseUrl);
    console.log('Supabase Key:', supabase.supabaseKey.substring(0, 20) + '...');
    
    // Test 2: Simple query to check connection
    const { data, error } = await supabase
      .from('profiles')
      .select('count')
      .limit(1);
    
    if (error) {
      console.error('Supabase query error:', JSON.stringify(error, null, 2));
      const errorMessage = error.message || error.error_description || error.msg || JSON.stringify(error);
      return { success: false, error: errorMessage };
    }
    
    console.log('Supabase connection successful!', data);
    return { success: true, data };
    
  } catch (error) {
    console.error('Supabase connection test failed:', error);
    const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
    return { success: false, error: errorMessage };
  }
};

/**
 * Test authentication without actually signing in
 */
export const testSupabaseAuth = async () => {
  try {
    console.log('Testing Supabase auth endpoint...');
    
    // Get current session (should not error even if no session)
    const { data: session, error } = await supabase.auth.getSession();
    
    if (error) {
      console.error('Auth session error:', JSON.stringify(error, null, 2));
      const errorMessage = error.message || error.error_description || error.msg || JSON.stringify(error);
      return { success: false, error: errorMessage };
    }
    
    console.log('Auth endpoint accessible, current session:', session);
    return { success: true, session };
    
  } catch (error) {
    console.error('Auth endpoint test failed:', error);
    const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
    return { success: false, error: errorMessage };
  }
};
