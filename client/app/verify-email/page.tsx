'use client';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';

export default function VerifyEmailPage() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const { verifyEmail } = useAuth();
  const searchParams = useSearchParams();
  const hasVerified = useRef(false);

  useEffect(() => {
    const verifyUserEmail = async () => {
      // Prevent multiple verification attempts
      if (hasVerified.current) return;

      const code = searchParams.get('code');

      if (!code) {
        setStatus('error');
        setMessage('Invalid verification link. No verification code provided.');
        return;
      }

      hasVerified.current = true;

      try {
        console.log('Verifying email with code:', code);
        const result = await verifyEmail(code);
        console.log('Verification result:', result);

        if (result.success) {
          setStatus('success');
          setMessage('Email verified successfully! You can now sign in to your account.');
        } else {
          setStatus('error');
          setMessage(result.error || 'Email verification failed.');
        }
      } catch (error) {
        console.error('Verification error:', error);
        setStatus('error');
        setMessage('An unexpected error occurred during verification.');
      }
    };

    verifyUserEmail();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
        <div className="text-center">
          {status === 'loading' && (
            <>
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-6"></div>
              <h1 className="text-2xl font-bold text-gray-900 mb-4">Verifying Email</h1>
              <p className="text-gray-600">Please wait while we verify your email address...</p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-4">Email Verified!</h1>
              <p className="text-gray-600 mb-6">{message}</p>
              <Link href="/signin">
                <Button className="w-full">Sign In to Your Account</Button>
              </Link>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-4">Verification Failed</h1>
              <p className="text-gray-600 mb-6">{message}</p>
              <div className="space-y-3">
                <Link href="/signup">
                  <Button variant="outline" className="w-full">Sign Up Again</Button>
                </Link>
                <Link href="/signin">
                  <Button className="w-full">Back to Sign In</Button>
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
