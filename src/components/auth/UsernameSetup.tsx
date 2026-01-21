import { useState, useEffect } from 'react';
import { z } from 'zod';
import { useAuthContext } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Headphones, User, Check, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const usernameSchema = z.string()
  .min(3, 'Username must be at least 3 characters')
  .max(20, 'Username must be 20 characters or less')
  .regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers, and underscores allowed');

export function UsernameSetup() {
  const { createProfile, checkUsernameAvailable, signOut } = useAuthContext();
  
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkUsername = async () => {
      const trimmed = username.trim().toLowerCase();
      
      // Validate format first
      const result = usernameSchema.safeParse(trimmed);
      if (!result.success) {
        setError(result.error.errors[0].message);
        setIsAvailable(null);
        return;
      }
      
      setError(null);
      setIsChecking(true);
      
      const { available } = await checkUsernameAvailable(trimmed);
      setIsAvailable(available);
      setIsChecking(false);
      
      if (!available) {
        setError('This username is taken');
      }
    };

    const debounce = setTimeout(checkUsername, 300);
    return () => clearTimeout(debounce);
  }, [username, checkUsernameAvailable]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isAvailable) return;
    
    setIsSubmitting(true);
    const { error } = await createProfile(username.trim(), displayName.trim() || undefined);
    setIsSubmitting(false);
    
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Profile created! Welcome to TuneLink.');
    }
  };

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md glass-card animate-fade-scale">
        <CardHeader className="text-center pb-2">
          <div className="inline-flex items-center justify-center gap-2 mb-4">
            <Headphones className="w-8 h-8 text-primary" />
            <span className="font-display font-bold text-2xl">TuneLink</span>
          </div>
          <CardTitle className="text-xl">Choose your username</CardTitle>
          <CardDescription>
            This is how others will find you on TuneLink
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">@</span>
                <Input
                  id="username"
                  placeholder="yourname"
                  className="pl-8 pr-10"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  maxLength={20}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  {isChecking && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
                  {!isChecking && isAvailable === true && <Check className="w-4 h-4 text-green-500" />}
                  {!isChecking && isAvailable === false && <X className="w-4 h-4 text-destructive" />}
                </div>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              {isAvailable && !error && (
                <p className="text-sm text-green-500">Username is available!</p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="displayName">Display Name (optional)</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="displayName"
                  placeholder="Your Name"
                  className="pl-10"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={50}
                />
              </div>
              <p className="text-xs text-muted-foreground">You can change this anytime</p>
            </div>
            
            <Button 
              type="submit" 
              className="w-full btn-hover" 
              disabled={isSubmitting || !isAvailable || !!error}
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Continue
            </Button>
          </form>
          
          <div className="mt-4 text-center">
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              Sign out
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
