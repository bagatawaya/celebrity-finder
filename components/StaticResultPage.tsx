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

                // 🔥 PUBLIC USERS MUST BE VERIFIED IN FIRESTORE
                if (!firestoreVerified) {
                    setError("This result is locked. Please verify via email.");
                    return;
                }

                // Verified — show results
                logAnalyticsEvent("result_page_viewed", { resultId: id });

                setResultData({
                    image: data.image,
                    matches: data.matches,
                    timestamp: (data.createdAt as Timestamp)?.toMillis() || Date.now(),
                    isVerified: true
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
        <div className="min-h-screen bg-gray-900 text-gray-200 flex flex-col items-center p-4 sm:p-6 lg:p-8 font-sans">
            <div className="w-full max-w-2xl mx-auto">
                <header className="text-center mb-8">
                    <div className="flex items-center justify-center gap-4 mb-2">
                        <StarsIcon className="w-10 h-10 text-purple-400" />
                        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-500">
                            Celebrity Twin Finder
                        </h1>
                    </div>
                    <a 
                        href="#/" 
                        onClick={(e) => { e.preventDefault(); navigateToHome(); }}
                        className="mt-4 inline-block text-lg text-purple-400 hover:text-purple-300 underline font-semibold transition-colors animate-pulse"
                    >
                        Try it NOW - Find your celebrity twin
                    </a>
                </header>

                <main className="relative bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-2xl shadow-purple-500/10 p-6 sm:p-8 transition-all duration-300">
                    {error && <ErrorMessage message={error} />}
                    {!resultData && !error && <Loader />}

                    {resultData && resultId && (
                        <ResultsDisplay 
                            results={resultData.matches}
                            userImage={resultData.image}
                            resultId={resultId}
                            isLocked={false}
                        />
                    )}
                </main>

                <footer className="text-center mt-8 text-gray-500 text-sm">
                    <div className="text-xs text-gray-400 mb-4">
                        <a href="/how-it-works" className="mr-4 underline">How it Works</a>
                        <a href="/faq" className="mr-4 underline">FAQ</a>
                        <a href="/best-celebrity-look-alike-tools" className="mr-4 underline">Top Tools</a>
                        <a href="/privacy" className="mr-4 underline">Privacy Policy</a>
                        <a href="/terms" className="mr-4 underline">Terms</a>
                    </div>
                    <p>Results are for entertainment purposes only.</p>
                </footer>
            </div>
        </div>
    );
};

export default StaticResultPage;



