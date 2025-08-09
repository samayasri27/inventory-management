import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Package, User, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { testSupabaseConnection, testSupabaseAuth } from '@/utils/supabaseTest';

const SignIn = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'testing' | 'success' | 'error' | null>(null);
  const [debugInfo, setDebugInfo] = useState<string>('');
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await signIn(email, password);

      if (!error) {
        navigate('/dashboard');
      }
    } catch (error) {
      console.error('Sign in error:', error);
      setDebugInfo(`Sign in failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    setLoading(false);
  };

  const useDemoAccount = () => {
    setEmail('demo@example.com');
    setPassword('demopass123');
  };

  useEffect(() => {
    // Test Supabase connection on component mount
    const testConnection = async () => {
      setConnectionStatus('testing');
      setDebugInfo('Testing Supabase connection...');

      const connectionTest = await testSupabaseConnection();
      const authTest = await testSupabaseAuth();

      if (connectionTest.success && authTest.success) {
        setConnectionStatus('success');
        setDebugInfo('Supabase connection successful');
      } else {
        setConnectionStatus('error');
        const errorDetails = [];
        if (!connectionTest.success) errorDetails.push(`DB: ${connectionTest.error}`);
        if (!authTest.success) errorDetails.push(`Auth: ${authTest.error}`);
        setDebugInfo(`Connection failed - ${errorDetails.join(', ')}`);
      }
    };

    testConnection();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="flex items-center justify-center space-x-2 mb-4">
            <Package className="h-10 w-10 text-blue-600" />
            <span className="text-2xl font-bold text-gray-900">Inventory Master</span>
          </Link>
          <p className="text-gray-600">Welcome back to your inventory dashboard</p>
        </div>

        {/* Connection Status */}
        {connectionStatus && (
          <Card className={`backdrop-blur-sm shadow-lg border mb-4 ${
            connectionStatus === 'success'
              ? 'bg-green-50/90 border-green-200'
              : connectionStatus === 'error'
              ? 'bg-red-50/90 border-red-200'
              : 'bg-yellow-50/90 border-yellow-200'
          }`}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-sm">
                <AlertTriangle className="h-4 w-4" />
                <span className="font-medium">
                  {connectionStatus === 'testing' && 'Testing connection...'}
                  {connectionStatus === 'success' && 'Database connected'}
                  {connectionStatus === 'error' && 'Connection error'}
                </span>
              </div>
              {debugInfo && (
                <p className="text-xs mt-1 opacity-80">{debugInfo}</p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Demo Credentials Section */}
        <Card className="backdrop-blur-sm bg-blue-50/90 shadow-lg border border-blue-200 mb-4">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-3">
                <User className="h-5 w-5 text-blue-600" />
                <h3 className="text-lg font-semibold text-blue-900">🔐 Demo Credentials</h3>
              </div>
              <div className="space-y-2 text-sm">
                <div className="bg-white/80 rounded-lg p-3 border border-blue-200">
                  <p className="text-gray-700"><strong>Email:</strong> demo@example.com</p>
                  <p className="text-gray-700"><strong>Password:</strong> demopass123</p>
                </div>
                <p className="text-blue-700 text-xs">
                  Use these credentials to explore the app with pre-filled sample data
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={useDemoAccount}
                  className="mt-2 border-blue-300 text-blue-700 hover:bg-blue-100"
                >
                  Use Demo Account
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="backdrop-blur-sm bg-white/90 shadow-xl border-0">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold">Sign In</CardTitle>
            <CardDescription>
              Enter your credentials to access your account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="bg-white/80"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="bg-white/80"
                />
              </div>

              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                disabled={loading}
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
            
            <div className="mt-6 text-center">
              <p className="text-gray-600">
                Don't have an account?{" "}
                <Link to="/signup" className="text-blue-600 hover:text-blue-700 font-medium">
                  Sign up here
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SignIn;
