import React, { useState, useEffect } from 'react';
import { trackPageView } from '../lib/analytics';
import ResultsDisplay from './ResultsDisplay';
import Loader from './Loader';
import ErrorMessage from './ErrorMessage';
import { CameraIcon, StarsIcon } from './Icons';
import { CelebrityMatch } from '../types';
import { db } from '../lib/firebase';
import { doc, getDoc, Timestamp } from 'firebase/firestore';
import { logAnalyticsEvent } from '../lib/analyticsService';

interface StoredResult {
    image: string;
    matches: CelebrityMatch[];
    timestamp: number;
    isVerified?: boolean;
}

const StaticResultPage: React.FC = () => {
    const [resultData, setResultData] = useState<StoredResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [resultId, setResultId] = useState<string | null>(null);

    useEffect(() => {
        const path = window.location.hash.replace('#', '');
        trackPageView(path);

        // Require /r/<id>
        const match = path.match(/^\/r\/(.+)/);
        const id = match ? match[1] : null;

        if (!id) {
            setError("Invalid result URL.");
            return;
        }

        setResultId(id);

        const fetchResult = async () => {
            try {
                const ref = doc(db, "results", id);
                const snap = await getDoc(ref);

                if (!snap.exists()) {
                    setError("Results not found.");
                    return;
                }

                const data = snap.data();
                const firestoreVerified = data.isVerified === true;

                const isAdmin = sessionStorage.getItem("isAdminLoggedIn") === "true";

                // 🔥 ADMIN BYPASS — ALWAYS UNLOCK
                if (isAdmin) {
                    logAnalyticsEvent("result_page_viewed_admin", { resultId: id });
                    setResultData({
                        image: data.image,
                        matches: data.matches,
                        timestamp: (data.createdAt as Timestamp)?.toMillis() || Date.now(),
                        isVerified: true
                    });
                    return;
                }

                if (firestoreVerified) {
                    logAnalyticsEvent("result_page_viewed", { resultId: id });
                } else {
                    logAnalyticsEvent("result_page_viewed_locked", { resultId: id });
                }

                setResultData({
                    image: data.image,
                    matches: data.matches,
                    timestamp: (data.createdAt as Timestamp)?.toMillis() || Date.now(),
                    isVerified: firestoreVerified
                });

            } catch (err) {
                console.error("Error loading results:", err);
                setError("Could not load results.");
            }
        };

        fetchResult();
    }, []);

    const navigateToHome = () => {
        window.location.hash = '/';
    };

    return (
        <div className="app-shell min-h-screen text-gray-100">
            <div className="aurora" />
            <div className="page-container px-4 sm:px-6 lg:px-10 py-10">
                <div className="w-full max-w-5xl mx-auto space-y-8">
                    <header className="text-center space-y-3">
                        <div className="flex items-center justify-center gap-3">
                            <StarsIcon className="w-10 h-10 text-purple-300" />
                            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-200 via-purple-400 to-cyan-300">
                                Celebrity Twin Finder
                            </h1>
                        </div>
                        <a 
                            href="#/" 
                            onClick={(e) => { e.preventDefault(); navigateToHome(); }}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2 btn-secondary"
                        >
                            <CameraIcon className="w-5 h-5" />
                            Try it now – find your celebrity twin
                        </a>
                    </header>

                    <main className="relative glass-card p-6 sm:p-8 lg:p-10">
                        {error && <ErrorMessage message={error} />}
                        {!resultData && !error && <Loader />}

                        {resultData && resultId && (
                            <ResultsDisplay 
                                results={resultData.matches}
                                userImage={resultData.image}
                                resultId={resultId}
                                isLocked={!resultData.isVerified}
                            />
                        )}
                    </main>

                    <footer className="text-center text-sm text-gray-400 space-y-3">
                        <div className="flex flex-wrap items-center justify-center gap-3">
                            <a href="/how-it-works" className="underline underline-offset-4 hover:text-white">How it Works</a>
                            <a href="/faq" className="underline underline-offset-4 hover:text-white">FAQ</a>
                            <a href="/best-celebrity-look-alike-tools" className="underline underline-offset-4 hover:text-white">Top Tools</a>
                            <a href="/privacy" className="underline underline-offset-4 hover:text-white">Privacy Policy</a>
                            <a href="/terms" className="underline underline-offset-4 hover:text-white">Terms</a>
                        </div>
                        <p className="text-xs text-gray-500">Results are for entertainment purposes only.</p>
                    </footer>
                </div>
            </div>
        </div>
    );
};

export default StaticResultPage;

