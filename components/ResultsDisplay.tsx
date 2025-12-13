import React, { useEffect, useState } from 'react';
import { CelebrityMatch, FacialAlignment } from '../types';
import { QuestionMarkCircleIcon, ShareIcon } from './Icons';
import { trackEvent } from '../lib/analytics';
import ShareResultsModal from './ShareResultsModal';
import { sendVerificationEmail } from '../lib/emailVerification';
import ErrorMessage from './ErrorMessage';

interface ResultsDisplayProps {
  results: CelebrityMatch[];
  userImage: string;
  resultId: string;
  isLocked: boolean;
}

const EmailUnlock: React.FC<{ resultId: string }> = ({ resultId }) => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setStatus('sending');
    try {
      const response = await sendVerificationEmail(email, resultId);
      if (response.success) {
        setStatus('sent');
      } else {
        setError(response.error || 'An unknown error occurred.');
        setStatus('error');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send email.');
      setStatus('error');
    }
  };

  if (status === 'sent') {
    return (
      <div className="text-center">
        <h3 className="text-xl font-bold text-white mb-2">Check Your Inbox!</h3>
        <p className="text-gray-300">
          A verification link has been sent to <strong>{email}</strong>. Click the link to unlock your full results.
        </p>
      </div>
    );
  }

  return (
    <div className="text-center">
      <h3 className="text-2xl font-bold text-white mb-2">Unlock Your Results</h3>
      <p className="text-gray-400 mb-6">
        Enter your email to receive a verification link and view your full, unblurred celebrity matches.
      </p>

      <form onSubmit={handleSubmit} className="w-full max-w-sm mx-auto">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your.email@example.com"
            className="flex-grow px-4 py-3 bg-white/5 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            required
            disabled={status === 'sending'}
          />
          <button
            type="submit"
            disabled={status === 'sending'}
            className="px-6 py-3 btn-primary font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {status === 'sending' ? 'Sending...' : 'Send Verification'}
          </button>
        </div>

        {error && (
          <div className="mt-4">
            <ErrorMessage message={error} />
          </div>
        )}
      </form>
    </div>
  );
};

const AlignmentDetail: React.FC<{ detail: FacialAlignment; delay: string }> = ({ detail, delay }) => (
  <div className="space-y-1">
    <div className="flex justify-between items-baseline text-sm">
      <span className="font-semibold text-gray-200">{detail.feature}</span>
      <span className="font-bold text-cyan-200">{detail.score}%</span>
    </div>

    <div className="w-full bg-white/5 rounded-full h-2">
      <div
        className="bg-gradient-to-r from-purple-500 via-fuchsia-500 to-cyan-400 h-2 rounded-full"
        style={{ width: `${detail.score}%`, transition: 'width 1s ease-out', transitionDelay: delay }}
      ></div>
    </div>

    {detail.details && detail.details.length > 0 && (
      <div className="ml-3 pl-3 border-l border-white/10 space-y-1">
        {detail.details.map((sub, index) => (
          <div key={index} className="flex justify-between items-center text-xs text-gray-300">
            <span className="text-gray-400">{sub.name}</span>
            <span className="font-mono text-gray-200 bg-white/5 px-1.5 py-0.5 rounded">{sub.score}%</span>
          </div>
        ))}
      </div>
    )}
  </div>
);

const MatchCard: React.FC<{ match: CelebrityMatch; rank: number }> = ({ match, rank }) => {
  const delay = `${rank * 100}ms`;

  const googleImagesUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(match.name)}`;

  return (
    <div
      className="soft-card p-5 sm:p-6 flex flex-col gap-4 animate-fade-in-up"
      style={{ animationDelay: delay }}
    >
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600/70 to-cyan-500/70 flex items-center justify-center text-xl font-bold text-white shadow-lg">
          {rank}
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <h3 className="font-semibold text-xl text-white">{match.name}</h3>
            <span className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 to-purple-300">
              {match.likeness_percentage}%
            </span>
          </div>
          <p className="text-sm text-gray-400 italic">"{match.reason}"</p>
        </div>
      </div>

      <div className="space-y-3">
        {match.facial_alignment_details.map((detail, i) => (
          <AlignmentDetail key={detail.feature} detail={detail} delay={`${rank * 100 + i * 50}ms`} />
        ))}
      </div>

      <div className="flex justify-end">
        <a
          href={googleImagesUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-cyan-200 underline underline-offset-4 hover:text-white"
        >
          View photos of {match.name}
        </a>
      </div>
    </div>
  );
};

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({
  results,
  userImage,
  resultId,
  isLocked,
}) => {
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    if (isLocked) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isLocked]);

  const shareUrl = `https://celebrity-look-alike-finder-668862341390.us-west1.run.app/#/r/${resultId}`;

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(''), 3000);
  };

  if (!results || results.length === 0) return null;

  return (
    <div className="animate-fade-in w-full relative">

      <style>{`
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes fade-in-up { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fade-in 0.5s ease-out forwards; }
        .animate-fade-in-up { opacity: 0; animation: fade-in-up 0.5s ease-out forwards; }
      `}</style>

      {isLocked && (
        <div
          className="fixed inset-0 z-[70] flex items-start justify-center px-4"
          style={{ paddingTop: '18vh' }}
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur" />
          <div className="relative glass-card w-full max-w-xl p-6 sm:p-8 text-left shadow-2xl">
            <p className="text-xs uppercase tracking-[0.2em] text-gray-400 mb-2">Secure unlock</p>
            <EmailUnlock resultId={resultId} />
          </div>
        </div>
      )}

      <div className="glass-card p-6 sm:p-8 lg:p-10 relative overflow-hidden">
        <div className="absolute -right-14 -top-14 w-52 h-52 bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute -left-10 bottom-0 w-44 h-44 bg-cyan-400/10 rounded-full blur-3xl" />

        <div className="grid lg:grid-cols-[320px,1fr] gap-8 relative z-10">
          {/* User photo + actions */}
          <div className="space-y-4">
            <div className="soft-card p-5 text-center space-y-3">
              <p className="text-xs uppercase tracking-[0.2em] text-gray-400">Your photo</p>
              <img
                src={userImage}
                alt="Your uploaded photo"
                className="w-48 h-48 md:w-56 md:h-56 object-cover rounded-2xl border border-white/10 shadow-xl mx-auto"
              />
              <div className="text-xs text-gray-400">Result ID: {resultId}</div>
            </div>

            <div className="soft-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-white">Share & retry</p>
                <button
                  onClick={() => setIsHowItWorksOpen(true)}
                  className="text-xs flex items-center gap-1 text-gray-300 hover:text-white"
                >
                  <QuestionMarkCircleIcon className="w-4 h-4" /> How it works
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => {
                    trackEvent('open_share_modal');
                    setShowShareModal(true);
                  }}
                  disabled={isLocked}
                  className="btn-primary w-full flex items-center justify-center gap-2 px-4 py-3 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <ShareIcon className="w-5 h-5" />
                  Share results
                </button>
                <a
                  href="#/"
                  className="btn-secondary w-full text-center px-4 py-3"
                >
                  Try another photo
                </a>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-gray-400">Matches</p>
                <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-200 via-purple-400 to-cyan-300">
                  Your celebrity matches
                </h2>
              </div>
              <div className="pill">
                <span className="pill-dot" />
                {results.length} matches analyzed
              </div>
            </div>

            <div className="space-y-4">
              {results.map((match, index) => (
                <MatchCard key={match.name} match={match} rank={index + 1} />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* How it works modal */}
      {isHowItWorksOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-start justify-center z-50 p-4 pt-20">
          <div className="glass-card border border-white/10 rounded-2xl p-6 max-w-md shadow-xl text-gray-200">
            <h2 className="text-xl font-semibold mb-3 text-white">How It Works</h2>
            <p className="text-sm leading-relaxed text-gray-300">
              This system performs a high-dimensional facial feature analysis using probabilistic AI vision models.
              On each run, the model re-interprets micro-feature landmarks, pose weighting, and embedding similarity.
            </p>

            <button
              onClick={() => setIsHowItWorksOpen(false)}
              className="mt-6 w-full px-4 py-3 btn-secondary"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <ShareResultsModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        matches={results}
        shareUrl={shareUrl}
        showToast={showToast}
      />

      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-gray-700 text-white px-4 py-2 rounded-lg shadow-lg z-50 animate-fade-in">
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default ResultsDisplay;
