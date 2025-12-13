import React, { useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import Loader from './Loader';
import ErrorMessage from './ErrorMessage';

const VerifyPage: React.FC = () => {
  const [status, setStatus] =
    useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('Verifying your email...');

  useEffect(() => {
    const verifyToken = async () => {
      try {
        const params = new URLSearchParams(
          window.location.hash.split('?')[1]
        );
        const token = params.get('token');

        if (!token) {
          setMessage('No verification token found.');
          setStatus('error');
          return;
        }

        const tokenRef = doc(db, 'emailTokens', token);
        const tokenSnap = await getDoc(tokenRef);

        if (!tokenSnap.exists()) {
          setMessage('Invalid or expired verification link.');
          setStatus('error');
          return;
        }

        const tokenData = tokenSnap.data();
        const { resultId, used } = tokenData;

        // If the link was already used, skip straight to the result
        if (used) {
          window.location.hash = `/r/${resultId}`;
          return;
        }

        // Mark the token as used
        await updateDoc(tokenRef, { used: true });

        // 🔥 GLOBAL RESULT UNLOCK — the missing piece
        await updateDoc(doc(db, 'results', resultId), {
          isVerified: true,
        });

        setStatus('success');
        setMessage(
          'Verification successful! Redirecting to your results...'
        );

        // Redirect straight to the results page
        setTimeout(() => {
          window.location.hash = `/r/${resultId}`;
        }, 1200);
      } catch (err) {
        console.error('Verification failed:', err);
        setMessage(
          'An error occurred during verification. Please try again.'
        );
        setStatus('error');
      }
    };

    verifyToken();
  }, []);

  return (
    <div className="app-shell min-h-screen text-gray-100">
      <div className="aurora" />
      <div className="page-container flex items-center justify-center px-4 py-12">
        <div className="glass-card w-full max-w-lg p-8 text-center space-y-6">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.2em] text-gray-400">Email verification</p>
            <h1 className="text-3xl font-bold text-white">Verify your inbox</h1>
          </div>

          {status === 'verifying' && <Loader />}

          {status === 'success' && (
            <div className="soft-card p-4 border border-emerald-500/40 text-emerald-200 rounded-xl">
              <p className="font-semibold">{message}</p>
              <p className="text-sm text-emerald-100/80 mt-1">Taking you to your unlocked results…</p>
            </div>
          )}

          {status === 'error' && <ErrorMessage message={message} />}
        </div>
      </div>
    </div>
  );
};

export default VerifyPage;
