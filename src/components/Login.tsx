import React, { useState } from 'react';
import { auth, googleProvider } from '../firebase';
import { signInWithPopup } from 'firebase/auth';
import { motion } from 'motion/react';
import { ShieldCheck, Loader2, Chrome } from 'lucide-react';
import { LeoLogo } from './LeoLogo';

interface LoginProps {
  onLoginSuccess: () => void;
}

export function Login({ onLoginSuccess }: LoginProps) {
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setError('');
    setIsLoading(true);
    
    try {
      await signInWithPopup(auth, googleProvider);
      onLoginSuccess();
    } catch (err: any) {
      console.error("Login error:", err);
      if (err.code === 'auth/popup-blocked') {
        setError('Login popup was blocked by your browser. Please allow popups for this site.');
      } else {
        setError(err.message || 'Authentication failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-warm-50 dark:bg-warm-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative elements for "human nature" attraction */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-brand-100/30 dark:bg-brand-900/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 animate-pulse"></div>
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-warm-200/30 dark:bg-warm-800/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2 animate-pulse" style={{ animationDelay: '1s' }}></div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white/80 dark:bg-warm-900/80 backdrop-blur-xl rounded-[2.5rem] shadow-2xl overflow-hidden border border-warm-100 dark:border-warm-800 relative z-10"
      >
        <div className="p-10">
          <div className="flex justify-center mb-8">
            <LeoLogo className="w-20 h-20" />
          </div>
          
          <h2 className="text-3xl font-serif font-medium text-center text-warm-900 dark:text-warm-50 mb-3 tracking-tight">
            Welcome to Leo
          </h2>
          <p className="text-center text-sm text-warm-500 dark:text-warm-400 mb-10 leading-relaxed max-w-[280px] mx-auto">
            Your warm, supportive AI companion for a more mindful learning journey.
          </p>

          {error && (
            <div className="mb-8 p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-xs rounded-2xl border border-red-100 dark:border-red-800/50 flex items-center gap-3">
              <div className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
              {error}
            </div>
          )}

          <div className="space-y-6">
            <button 
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="w-full py-4 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl font-semibold text-sm transition-all flex items-center justify-center gap-3 shadow-lg shadow-brand-600/20 hover:shadow-brand-600/30 disabled:opacity-70 active:scale-[0.98]"
            >
              {isLoading ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <>
                  <Chrome size={20} />
                  Continue with Google
                </>
              )}
            </button>
            
            <div className="flex flex-col items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-warm-50 dark:bg-warm-800/50 rounded-full border border-warm-100 dark:border-warm-700/50">
                <ShieldCheck size={14} className="text-brand-600 dark:text-brand-400" />
                <span className="text-[10px] font-bold text-warm-600 dark:text-warm-400 uppercase tracking-widest">Secure & Private</span>
              </div>
              
              <p className="text-[10px] text-center text-warm-400 dark:text-warm-500 px-8 leading-relaxed">
                By continuing, you agree to our terms and privacy policy. 
                Your data is encrypted and protected by enterprise-grade security.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
