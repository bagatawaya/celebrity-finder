import React, { useState, useEffect, useCallback } from 'react';
import { db } from '../lib/firebase';
import {
  collection,
  query,
  orderBy,
  getDocs,
  Timestamp,
  doc,
  updateDoc,
} from 'firebase/firestore';
import ErrorMessage from './ErrorMessage';
import { CelebrityMatch } from '../types';

type ViewMode = 'local' | 'firestore';

interface FirestoreResult {
  id: string;
  image: string;
  matches: CelebrityMatch[];
  createdAt: Date;
  isVerified?: boolean;   // 🔥 ADDED
}

const AdminPage: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(
    sessionStorage.getItem('isAdminLoggedIn') === 'true'
  );
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const [viewMode, setViewMode] = useState<ViewMode>('firestore');
  const [items, setItems] = useState<FirestoreResult[] | string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Track clicking state only
  const [unlocking, setUnlocking] = useState<{ [id: string]: boolean }>({});

  const fetchLocalResults = useCallback(() => {
    setIsLoading(true);
    const raw = localStorage.getItem('uploaded_images');
    const stored = raw ? JSON.parse(raw) : [];
    setItems(stored.reverse());
    setIsLoading(false);
  }, []);

  const fetchFirestoreResults = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const q = query(collection(db, 'results'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);

      const firestoreItems = snap.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          image: data.image,
          matches: data.matches,
          createdAt: (data.createdAt as Timestamp)?.toDate(),
          isVerified: data.isVerified ?? false,   // 🔥 READ REAL VALUE
        } as FirestoreResult;
      });

      setItems(firestoreItems);
    } catch (err) {
      console.error('Error fetching Firestore results:', err);
      setError('Failed to fetch results from Firestore.');
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const unlockSingle = async (id: string) => {
    if (unlocking[id]) return;

    setUnlocking((prev) => ({ ...prev, [id]: true }));

    try {
      const ref = doc(db, 'results', id);
      await updateDoc(ref, { isVerified: true });   // FIRESTORE RULE OK

      // Refresh from DB so UI matches real data
      fetchFirestoreResults();
    } catch (err) {
      console.error('Unlock error:', err);
      alert('Failed to unlock this result.');
    } finally {
      setUnlocking((prev) => ({ ...prev, [id]: false }));
    }
  };

  useEffect(() => {
    if (isLoggedIn) {
      viewMode === 'local' ? fetchLocalResults() : fetchFirestoreResults();
    }
  }, [isLoggedIn, viewMode, fetchLocalResults, fetchFirestoreResults]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username === 'admin' && password === 'admin1234') {
      sessionStorage.setItem('isAdminLoggedIn', 'true');
      setIsLoggedIn(true);
      setError('');
    } else {
      setError('Invalid username or password.');
      setPassword('');
    }
  };

  const handleClearLocal = () => {
    if (window.confirm('Delete ALL LOCAL results?')) {
      localStorage.removeItem('uploaded_images');
      if (viewMode === 'local') setItems([]);
    }
  };

  const navigateHome = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    window.location.hash = '/';
  };

  const renderFirestoreResults = () => {
    return (
      <div className="space-y-4">
        {(items as FirestoreResult[]).map((item) => (
          <div
            key={item.id}
            className="soft-card p-4 rounded-xl flex items-center justify-between gap-6 hover:bg-white/5 transition-colors duration-200 border border-white/10"
          >
            <div className="flex items-center gap-4 flex-grow min-w-0">
              <img
                src={item.image}
                className="w-24 h-24 object-cover rounded-lg flex-shrink-0 border border-white/10"
                alt="User upload"
              />

              <div className="flex-grow min-w-0">
                <div className="text-xs text-gray-400 mb-2 font-mono">
                  {item.createdAt?.toLocaleString() ?? 'No date'}
                </div>

                <div className="space-y-1">
                  {item.matches.slice(0, 3).map((match) => (
                    <p key={match.name} className="text-sm text-gray-200 truncate">
                      <span className="font-semibold text-white">{match.name}</span>{' '}
                      - {match.likeness_percentage}%
                    </p>
                  ))}
                  {item.matches.length > 3 && (
                    <p className="text-xs text-gray-400">
                      ...and {item.matches.length - 3} more.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col items-end gap-2 flex-shrink-0">
              <a
                href={`/#/r/${item.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 btn-secondary font-semibold"
              >
                View Report
              </a>

              {/* UNLOCK BUTTON – tied to Firestore, not temp UI state */}
              <button
                onClick={() => unlockSingle(item.id)}
                disabled={item.isVerified || unlocking[item.id]}
                className={`px-3 py-2 text-sm rounded-md font-semibold border ${
                  item.isVerified
                    ? 'bg-emerald-800 text-white border-emerald-500/60'
                    : 'bg-indigo-700 text-white hover:bg-indigo-800 border-indigo-500/50'
                } disabled:opacity-50`}
              >
                {item.isVerified
                  ? 'Unlocked ✓'
                  : unlocking[item.id]
                  ? 'Unlocking...'
                  : 'Unlock This Result'}
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderLocalResults = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {(items as string[]).map((src, i) => (
        <a
          key={i}
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="block soft-card p-3 rounded-lg text-purple-200 hover:text-white break-all border border-white/10"
        >
          {src}
        </a>
      ))}
    </div>
  );

  // ------------------
  // LOGIN PAGE
  // ------------------
  if (!isLoggedIn) {
    return (
      <div className="app-shell min-h-screen text-gray-100">
        <div className="aurora" />
        <div className="page-container flex flex-col items-center justify-center p-6">
          <div className="glass-card w-full max-w-sm p-8">
            <h1 className="text-2xl font-bold text-center mb-6 text-white">Admin Login</h1>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-gray-300 mb-2">Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-2 bg-white/5 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div className="mb-2">
                <label className="block text-gray-300 mb-2">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-white/5 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              {error && <p className="text-red-400 text-sm text-center">{error}</p>}

              <button
                type="submit"
                className="btn-primary w-full py-3 font-semibold"
              >
                Login
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ------------------
  // MAIN ADMIN PAGE
  // ------------------
  return (
    <div className="app-shell min-h-screen text-gray-100">
      <div className="aurora" />
      <div className="page-container p-4 sm:p-6 lg:p-10 space-y-8">
        <header className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-white/10 pb-4">
          <h1 className="text-3xl font-bold text-white">
            Admin Panel <span className="text-gray-400">({items.length})</span>
          </h1>

          <div className="flex items-center flex-wrap gap-3">
            <div className="flex items-center gap-2 bg-white/5 p-1 rounded-lg border border-white/10">
              <button
                onClick={() => setViewMode('firestore')}
                className={`px-3 py-1 text-sm font-medium rounded-md ${
                  viewMode === 'firestore'
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-300 hover:bg-white/10'
                }`}
              >
                Firestore
              </button>
              <button
                onClick={() => setViewMode('local')}
                className={`px-3 py-1 text-sm font-medium rounded-md ${
                  viewMode === 'local'
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-300 hover:bg-white/10'
                }`}
              >
                Local
              </button>
            </div>

            <a
              href="#/"
              onClick={navigateHome}
              className="btn-secondary px-3 py-2 text-sm"
            >
              Back to App
            </a>

            <button
              onClick={handleClearLocal}
              className="px-4 py-2 bg-red-900/70 text-white font-semibold rounded-lg shadow-lg hover:bg-red-900 disabled:opacity-40"
              disabled={viewMode !== 'local'}
            >
              Clear Local
            </button>
          </div>
        </header>

        {error && (
          <div className="mb-4">
            <ErrorMessage message={error} />
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-16 text-gray-400">Loading results...</div>
        ) : items.length > 0 ? (
          viewMode === 'firestore'
            ? renderFirestoreResults()
            : renderLocalResults()
        ) : (
          <div className="text-center py-16 text-gray-400 text-lg">
            No results found for '{viewMode}'.
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPage;
