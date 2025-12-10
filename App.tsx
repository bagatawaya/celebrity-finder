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
    <div className="min-h-screen bg-gray-900 text-gray-200 flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
      <div className="w-full max-w-2xl mx-auto">
        <header className="text-center mb-8">
          <div className="flex items-center justify-center gap-4 mb-2">
            <StarsIcon className="w-10 h-10 text-purple-400" />
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-500">
              Celebrity Twin Finder
            </h1>
          </div>
          <p className="text-lg text-gray-400 mb-2">
            Upload 1 photo for the most accurate results.
          </p>
          <p className="text-base text-purple-300/80">
            Our AI performs a deep geometric analysis, mapping thousands of
            unique facial landmarks for a hyper-accurate match.
          </p>
        </header>

        <main className="bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-2xl shadow-purple-500/10 p-6 sm:p-8 transition-all duration-300">
          {!isLoading && !isScanning && (
            <ImageUploader
              onImageUpload={handleImageUpload}
              onRemoveImage={handleRemoveImage}
              imageUrl={imageUrl}
            />
          )}

          {isScanning && imageUrl && <ScanAnimation image={imageUrl} />}
          {isLoading && <Loader />}

          {error && (
            <div className="my-4">
              <ErrorMessage message={error} />
            </div>
          )}

          <div className="mt-8 flex justify-center">
            {imageUrl && !isLoading && !isScanning && (
              <button
                onClick={analyzeImage}
                className="w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-3 bg-purple-600 text-white font-semibold rounded-lg shadow-lg hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900 transition-all transform hover:scale-105"
              >
                <StarsIcon className="w-6 h-6" />
                Find My Celebrity Twin
              </button>
            )}

            {error && !isScanning && !isLoading && (
              <button
                onClick={resetState}
                className="w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-3 bg-gray-600 text-white font-semibold rounded-lg shadow-lg hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 focus:ring-offset-gray-900 transition-all"
              >
                <CameraIcon className="w-6 h-6" />
                Try Another Photo
              </button>
            )}
          </div>
        </main>

        <footer className="text-center mt-8 text-gray-500 text-sm">
          <div className="text-xs text-gray-400 mb-4">
            <a href="/how-it-works" className="mr-4 underline">
              How it Works
            </a>
            <a href="/faq" className="mr-4 underline">
              FAQ
            </a>
            <a href="/best-celebrity-look-alike-tools" className="mr-4 underline">
              Top Tools
            </a>
            <a href="/privacy" className="mr-4 underline">
              Privacy Policy
            </a>
            <a href="/terms" className="mr-4 underline">
              Terms
            </a>
          </div>
          <p>Results are for entertainment purposes only.</p>
          <div className="mt-2">
            <a
              href="#/admin"
              onClick={handleAdminLinkClick}
              className="text-xs text-gray-700 hover:text-gray-500 transition-colors"
            >
              Admin
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default App;