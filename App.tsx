/**
 * UI styling approach:
 * - Tailwind utilities via CDN (see index.html) power most layout + spacing.
 * - No CSS modules; shared tokens/utilities live in styles/theme.css for cards/buttons/gradients.
 * - Components lean on utility classNames with light inline keyframes when needed.
 */
import React, { useState, useCallback, useEffect } from 'react';
import { findCelebrityLookalikes } from './services/geminiService';
import ImageUploader from './components/ImageUploader';
import Loader from './components/Loader';
import ErrorMessage from './components/ErrorMessage';
import { CameraIcon, StarsIcon } from './components/Icons';
import AdminPage from './components/AdminPage';
import { trackPageView, trackEvent } from './lib/analytics';
import ScanAnimation from './components/ScanAnimation';
import StaticResultPage from './components/StaticResultPage';
import VerifyPage from './components/VerifyPage';
import { db } from './lib/firebase';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { logAnalyticsEvent } from './lib/analyticsService';

const App: React.FC = () => {
  const [route, setRoute] = useState(window.location.hash.substring(1) || '/');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleHashChange = () =>
      setRoute(window.location.hash.substring(1) || '/');
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    trackPageView(route);
    if (route === '/') {
        logAnalyticsEvent('app_load');
    }
  }, [route]);

  const navigate = (path: string) => {
    window.location.hash = path;
  };

  const fileToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (err) => reject(err);
    });

  const handleImageUpload = async (file: File) => {
    try {
      const dataUrl = await fileToDataUrl(file);
      setImageFile(file);
      setImageUrl(dataUrl);
      setError(null);
      trackEvent('upload_image', { file_count: 1 });
    } catch (e) {
      console.error('Error reading file:', e);
      setError('Failed to load the selected image.');
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImageUrl(null);
  };

  /**
   * 🔥 ANALYZE + FORCE FIRESTORE SAVE EVERY TIME
   */
  const analyzeImage = useCallback(async () => {
    if (!imageFile || !imageUrl) return;

    setError(null);
    trackEvent('analyze_image', { image_count: 1 });

    setIsScanning(true);
    await new Promise((r) => setTimeout(r, 5000));
    setIsScanning(false);
    setIsLoading(true);

    const id = crypto.randomUUID();
    logAnalyticsEvent('analyze_image_start', { resultId: id });

    try {
      const imagePayload = {
        base64: imageUrl.split(',')[1],
        mimeType: imageFile.type,
      };

      const celebrityMatches = await findCelebrityLookalikes(imagePayload);

      // 🔹 Keep localStorage backup — but Firestore is the authority
      localStorage.setItem(
        `result_${id}`,
        JSON.stringify({
          image: imageUrl,
          matches: celebrityMatches,
          timestamp: Date.now(),
        }),
      );

      // 🔥🔥 MUST SAVE TO FIRESTORE BEFORE CONTINUING 🔥🔥
      const firestorePayload = {
        image: imageUrl,
        matches: celebrityMatches,
        createdAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'results', id), firestorePayload);

      // ✅✅ VERIFY WRITE BEFORE NAVIGATING ✅✅
      const docRef = doc(db, "results", id);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) {
          throw new Error("Failed to save results to the database. Please try again.");
      }
      
      logAnalyticsEvent('result_saved', { resultId: id });

      // 🔥 At this point Firestore write succeeded — now safe to continue
      navigate(`/r/${id}`);
    } catch (err) {
      console.error(err);
      const msg =
        err instanceof Error ? err.message : 'Unknown error during analysis.';
      setError(msg);
      trackEvent('error_occurred', {
        context: 'analyzeImage',
        error_message: msg,
      });
      setIsLoading(false);
    }
  }, [imageFile, imageUrl]);

  const resetState = () => {
    setImageFile(null);
    setImageUrl(null);
    setIsLoading(false);
    setIsScanning(false);
    setError(null);
    if (window.location.hash !== '' && window.location.hash !== '#/') {
      navigate('/');
    }
  };

  const handleAdminLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate('/admin');
  };

  // More specific routing to prevent matching invalid paths like '/r/'
  const resultMatch = route.match(/^\/r\/(.+)/);
  if (resultMatch) return <StaticResultPage />;
  if (route.startsWith('/verify')) return <VerifyPage />;
  if (route === '/admin') return <AdminPage />;

  return (
    <div className="app-shell text-gray-100">
      <div className="aurora" />
      <div className="page-container px-4 sm:px-6 lg:px-10 py-10 flex items-start justify-center">
        <div className="w-full max-w-6xl space-y-10">
          <header className="text-center space-y-4">
            <div className="flex items-center justify-center gap-3">
              <span className="pill">
                <span className="pill-dot" />
                Instant AI match
              </span>
              <span className="pill">
                <StarsIcon className="w-4 h-4" />
                3 top twins
              </span>
            </div>
            <div className="flex items-center justify-center gap-3">
              <StarsIcon className="w-12 h-12 text-purple-300 drop-shadow-lg" />
              <div>
                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-200 via-purple-400 to-cyan-300">
                  Celebrity Twin Finder
                </h1>
                <p className="text-base sm:text-lg text-gray-300 mt-2 max-w-2xl mx-auto">
                  Upload one photo and we’ll map thousands of facial landmarks to reveal your closest celebrity look-alikes.
                </p>
              </div>
            </div>
          </header>

          <main className="glass-card p-6 sm:p-8">
            {!isLoading && !isScanning ? (
              <div className="w-full max-w-3xl mx-auto">
                <div className="space-y-5">
                  <ImageUploader
                    onImageUpload={handleImageUpload}
                    onRemoveImage={handleRemoveImage}
                    imageUrl={imageUrl}
                  />

                  {error && (
                    <div className="my-2">
                      <ErrorMessage message={error} />
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3">
                    {imageUrl && (
                      <button
                        onClick={analyzeImage}
                        className="btn-primary w-full sm:w-auto flex items-center justify-center gap-3 px-6 py-3 text-base"
                      >
                        <StarsIcon className="w-6 h-6" />
                        Find My Celebrity Twin
                      </button>
                    )}

                    {error && (
                      <button
                        onClick={resetState}
                        className="btn-secondary w-full sm:w-auto flex items-center justify-center gap-3 px-6 py-3 text-base"
                      >
                        <CameraIcon className="w-6 h-6 text-gray-200" />
                        Try Another Photo
                      </button>
                    )}
                  </div>
                </div>

                <div className="soft-card p-5 space-y-3">
                  <h3 className="text-lg font-semibold text-white">What to expect</h3>
                  <p className="text-sm text-gray-300 leading-relaxed">
                    Drag in a single, front-facing photo. We’ll analyze symmetry, bone structure, and micro-expressions to surface your top matches.
                  </p>
                </div>
              </div>
            ) : (
              <div className="min-h-[420px] flex items-center justify-center">
                {isScanning && imageUrl && (
                  <div className="w-full max-w-3xl space-y-6">
                    <div className="text-center space-y-2">
                      <h2 className="text-2xl font-bold text-white">Finalizing your top matches…</h2>
                      <p className="text-gray-300">Sit tight while we analyze every contour.</p>
                    </div>
                    <div className="soft-card p-6">
                      <ScanAnimation image={imageUrl} />
                    </div>
                  </div>
                )}
                {isLoading && <Loader />}
              </div>
            )}
          </main>

          <footer className="text-center text-sm text-gray-400 space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a href="/how-it-works" className="underline underline-offset-4 hover:text-white">
                How it Works
              </a>
              <a href="/faq" className="underline underline-offset-4 hover:text-white">
                FAQ
              </a>
              <a href="/best-celebrity-look-alike-tools" className="underline underline-offset-4 hover:text-white">
                Top Tools
              </a>
              <a href="/privacy" className="underline underline-offset-4 hover:text-white">
                Privacy Policy
              </a>
              <a href="/terms" className="underline underline-offset-4 hover:text-white">
                Terms
              </a>
            </div>
            <p className="text-xs text-gray-500">Results are for entertainment purposes only.</p>
            <div className="mt-1">
              <a
                href="#/admin"
                onClick={handleAdminLinkClick}
                className="text-xs text-gray-500 hover:text-white transition-colors"
              >
                Admin
              </a>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
};

export default App;
