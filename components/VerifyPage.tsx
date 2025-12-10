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
    <div className="min-h-screen bg-gray-900 text-gray-200 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md mx-auto text-center">
        {status === 'verifying' && <Loader />}
        {status === 'success' && (
          <div className="bg-green-900/50 border border-green-500 text-green-300 p-4 rounded-lg">
            <p>{message}</p>
          </div>
        )}
        {status === 'error' && <ErrorMessage message={message} />}
      </div>
    </div>
  );
};

export default VerifyPage;

