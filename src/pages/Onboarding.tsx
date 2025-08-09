
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Package } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

const Onboarding = () => {
  const [userType, setUserType] = useState('individual');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    
    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        user_type: userType,
        full_name: fullName,
        company_name: userType === 'business' ? companyName : null,
      });

    if (error) {
      toast({
        title: "Setup failed",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Profile setup complete!",
        description: "Welcome to Inventory Master",
      });
      navigate('/dashboard');
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <Package className="h-10 w-10 text-blue-600" />
            <span className="text-2xl font-bold text-gray-900">Inventory Master</span>
          </div>
          <p className="text-gray-600">Let's set up your account</p>
        </div>

        <Card className="backdrop-blur-sm bg-white/90 shadow-xl border-0">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold">Account Setup</CardTitle>
            <CardDescription>
              Tell us a bit about yourself to customize your experience
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="bg-white/80"
                />
              </div>

              <div className="space-y-3">
                <Label>I'm using this for:</Label>
                <RadioGroup value={userType} onValueChange={setUserType} className="space-y-3">
                  <div className="flex items-start space-x-3 p-3 border rounded-lg bg-white/60">
                    <RadioGroupItem value="individual" id="individual" className="mt-1" />
                    <div className="space-y-1">
                      <Label htmlFor="individual" className="font-medium cursor-pointer">
                        Personal Inventory
                      </Label>
                      <p className="text-sm text-gray-600">
                        Perfect for personal collections, hobby projects, or home organization
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 p-3 border rounded-lg bg-white/60">
                    <RadioGroupItem value="business" id="business" className="mt-1" />
                    <div className="space-y-1">
                      <Label htmlFor="business" className="font-medium cursor-pointer">
                        Small Business
                      </Label>
                      <p className="text-sm text-gray-600">
                        Includes supplier management, purchase orders, and advanced reporting
                      </p>
                    </div>
                  </div>
                </RadioGroup>
              </div>

              {userType === 'business' && (
                <div className="space-y-2">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input
                    id="companyName"
                    type="text"
                    placeholder="Enter your company name"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    required={userType === 'business'}
                    className="bg-white/80"
                  />
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                disabled={loading}
              >
                {loading ? 'Setting up...' : 'Complete Setup'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Onboarding;
