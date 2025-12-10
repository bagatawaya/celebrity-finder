import React, { useState } from 'react';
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
            className="flex-grow px-4 py-3 bg-gray-700 text-white border border-gray-600 rounded-lg focus:outline-none focus:border-purple-500"
            required
            disabled={status === 'sending'}
          />
          <button
            type="submit"
            disabled={status === 'sending'}
            className="px-6 py-3 bg-purple-600 text-white font-semibold rounded-lg shadow-lg hover:bg-purple-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors"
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
  <div>
    <div className="flex justify-between items-baseline mb-1 text-sm">
      <span className="font-semibold text-gray-300">{detail.feature}</span>
      <span className="font-bold text-gray-200">{detail.score}%</span>
    </div>

    <div className="w-full bg-gray-600 rounded-full h-1.5 mb-2">
      <div
        className="bg-gradient-to-r from-purple-500 to-indigo-500 h-1.5 rounded-full"
        style={{ width: `${detail.score}%`, transition: 'width 1s ease-out', transitionDelay: delay }}
      ></div>
    </div>

    {detail.details && detail.details.length > 0 && (
      <div className="ml-4 pl-2 border-l-2 border-gray-700 space-y-1">
        {detail.details.map((sub, index) => (
          <div key={index} className="flex justify-between items-center text-xs">
            <span className="text-gray-400">{sub.name}</span>
            <span className="font-mono text-gray-300 bg-gray-700/50 px-1.5 py-0.5 rounded">{sub.score}%</span>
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
      className="bg-gray-800 p-4 rounded-lg flex flex-col sm:flex-row items-center gap-4 animate-fade-in-up"
      style={{ animationDelay: delay }}
    >
      <div className="flex-shrink-0 flex items-center gap-4 w-full sm:w-auto">
        <div className="w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center font-bold text-xl bg-gray-700 text-gray-200">
          {rank}
        </div>

        <div className="w-24 h-24 bg-gray-700 rounded-lg flex items-center justify-center text-center p-2">
          <a
            href={googleImagesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400 underline text-sm"
          >
            View Photos
          </a>
        </div>
      </div>

      <div className="flex-grow w-full">
        <div className="flex justify-between items-baseline mb-2">
          <h3 className="font-bold text-lg text-white">{match.name}</h3>
          <span className="text-purple-400 font-bold text-xl">{match.likeness_percentage}%</span>
        </div>

        <div className="space-y-3 mb-3">
          {match.facial_alignment_details.map((detail, i) => (
            <AlignmentDetail key={detail.feature} detail={detail} delay={`${rank * 100 + i * 50}ms`} />
          ))}
        </div>

        <div className="flex justify-between items-center mt-3">
          <p className="text-sm text-gray-400 italic">"{match.reason}"</p>
        </div>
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

  const shareUrl = `https://celebrity-look-alike-finder-668862341390.us-west1.run.app/#/r/${resultId}`;

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(''), 3000);
  };

  if (!results || results.length === 0) return null;

  return (
    <div className="animate-fade-in w-full max-w-2xl mx-auto relative">

      <style>{`
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes fade-in-up { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fade-in 0.5s ease-out forwards; }
        .animate-fade-in-up { opacity: 0; animation: fade-in-up 0.5s ease-out forwards; }
      `}</style>

      {isLocked && (
        <div className="absolute inset-0 bg-gray-900/90 backdrop-blur-md z-10 flex items-start justify-center pt-6 px-4 rounded-2xl">
          {/* 🔥 Moved to TOP via items-start + pt-6 */}
          <EmailUnlock resultId={resultId} />
        </div>
      )}

      {/* User photo */}
      <div className="flex flex-col items-center gap-4 mb-8">
        <h3 className="font-semibold text-white text-lg">Your Photo</h3>
        <img
          src={userImage}
          alt="Your uploaded photo"
          className="w-32 h-32 md:w-40 md:h-40 object-cover rounded-lg border-2 border-gray-500 shadow-lg"
        />
      </div>

      {/* Results */}
      <div className="w-full">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-500">
            Your Celebrity Matches
          </h2>

          <button
            onClick={() => setIsHowItWorksOpen(true)}
            className="flex items-center gap-1 text-sm text-gray-400 hover:text-white transition-colors"
          >
            <QuestionMarkCircleIcon className="w-5 h-5" />
            <span>How It Works</span>
          </button>
        </div>

        <div className="mb-6">
          <button
            onClick={() => {
              trackEvent('open_share_modal');
              setShowShareModal(true);
            }}
            disabled={isLocked}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 text-white font-semibold rounded-lg shadow-lg hover:bg-purple-700 disabled:bg-gray-500 disabled:cursor-not-allowed"
          >
            <ShareIcon className="w-5 h-5" />
            Share Results
          </button>
        </div>

        <div className="space-y-4">
          {results.map((match, index) => (
            <MatchCard key={match.name} match={match} rank={index + 1} />
          ))}
        </div>
      </div>

      {/* How it works modal */}
      {isHowItWorksOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center z-50 p-4 pt-20">
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-6 max-w-md shadow-xl text-gray-300">
            <h2 className="text-xl font-semibold mb-4 text-white">How It Works</h2>
            <p className="text-sm leading-relaxed">
              This system performs a high-dimensional facial feature analysis using probabilistic AI vision models.
              On each run, the model re-interprets micro-feature landmarks, pose weighting, and embedding similarity.
            </p>

            <button
              onClick={() => setIsHowItWorksOpen(false)}
              className="mt-6 w-full px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700"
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
