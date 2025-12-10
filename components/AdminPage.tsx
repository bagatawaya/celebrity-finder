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
            className="bg-gray-800 p-4 rounded-lg flex items-center justify-between gap-6 hover:bg-gray-700/50 transition-colors duration-200"
          >
            <div className="flex items-center gap-4 flex-grow min-w-0">
              <img
                src={item.image}
                className="w-24 h-24 object-cover rounded-md flex-shrink-0 border-2 border-gray-700"
                alt="User upload"
              />

              <div className="flex-grow min-w-0">
                <div className="text-xs text-gray-500 mb-2 font-mono">
                  {item.createdAt?.toLocaleString() ?? 'No date'}
                </div>

                <div className="space-y-1">
                  {item.matches.slice(0, 3).map((match) => (
                    <p key={match.name} className="text-sm text-gray-300 truncate">
                      <span className="font-semibold text-white">{match.name}</span>{' '}
                      - {match.likeness_percentage}%
                    </p>
                  ))}
                  {item.matches.length > 3 && (
                    <p className="text-xs text-gray-500">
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
                className="px-4 py-2 bg-purple-600 text-white font-semibold rounded-lg shadow-md hover:bg-purple-700"
              >
                View Report
              </a>

              {/* UNLOCK BUTTON – tied to Firestore, not temp UI state */}
              <button
                onClick={() => unlockSingle(item.id)}
                disabled={item.isVerified || unlocking[item.id]}
                className={`px-3 py-1 text-sm rounded-md font-semibold ${
                  item.isVerified
                    ? 'bg-green-700 text-white'
                    : 'bg-blue-700 text-white hover:bg-blue-800'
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
          className="block bg-gray-800 p-3 rounded-lg text-purple-400 hover:text-purple-300 break-all"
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
      <div className="min-h-screen bg-gray-900 text-gray-200 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-sm mx-auto bg-gray-800 p-8 rounded-lg shadow-lg">
          <h1 className="text-2xl font-bold text-center mb-6 text-white">Admin Login</h1>

          <form onSubmit={handleLogin}>
            <div className="mb-4">
              <label className="block text-gray-400 mb-2">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 text-white border border-gray-600 rounded-lg"
                required
              />
            </div>

            <div className="mb-6">
              <label className="block text-gray-400 mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 text-white border border-gray-600 rounded-lg"
                required
              />
            </div>

            {error && <p className="text-red-400 text-sm text-center mb-4">{error}</p>}

            <button
              type="submit"
              className="w-full bg-purple-600 text-white font-semibold py-2 rounded-lg hover:bg-purple-700"
            >
              Login
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ------------------
  // MAIN ADMIN PAGE
  // ------------------
  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col sm:flex-row justify-between sm:items-center mb-8 border-b border-gray-700 pb-4 gap-4">
        <h1 className="text-3xl font-bold text-white">
          Admin Panel <span className="text-gray-400">({items.length})</span>
        </h1>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-gray-800 p-1 rounded-lg">
            <button
              onClick={() => setViewMode('firestore')}
              className={`px-3 py-1 text-sm font-medium rounded-md ${
                viewMode === 'firestore'
                  ? 'bg-purple-600 text-white'
                  : 'text-gray-400 hover:bg-gray-700'
              }`}
            >
              Firestore
            </button>
            <button
              onClick={() => setViewMode('local')}
              className={`px-3 py-1 text-sm font-medium rounded-md ${
                viewMode === 'local'
                  ? 'bg-purple-600 text-white'
                  : 'text-gray-400 hover:bg-gray-700'
              }`}
            >
              Local
            </button>
          </div>

          <a
            href="#/"
            onClick={navigateHome}
            className="text-purple-400 hover:text-purple-300 font-medium"
          >
            Back to App
          </a>

          <button
            onClick={handleClearLocal}
            className="px-4 py-2 bg-red-800 text-white font-semibold rounded-lg shadow-lg hover:bg-red-900 disabled:opacity-30"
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
        <div className="text-center py-16 text-gray-500">Loading results...</div>
      ) : items.length > 0 ? (
        viewMode === 'firestore'
          ? renderFirestoreResults()
          : renderLocalResults()
      ) : (
        <div className="text-center py-16 text-gray-500 text-lg">
          No results found for '{viewMode}'.
        </div>
      )}
    </div>
  );
};

export default AdminPage;


