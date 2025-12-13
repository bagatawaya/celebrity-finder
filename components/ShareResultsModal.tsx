import React, { useState, useEffect } from 'react';
import { CelebrityMatch } from '../types';
import { FacebookIcon, TwitterIcon, WhatsAppIcon, LinkedInIcon, CopyIcon } from './Icons';
import { trackEvent } from '../lib/analytics';

interface ShareResultsModalProps {
  isOpen: boolean;
  onClose: () => void;
  matches: CelebrityMatch[];
  shareUrl: string;
  showToast: (message: string) => void;
}

const ShareResultsModal: React.FC<ShareResultsModalProps> = ({ isOpen, onClose, matches, shareUrl, showToast }) => {
  const [fullSummary, setFullSummary] = useState('');

  useEffect(() => {
    if (matches && matches.length > 0) {
      const matchesText = matches
        .map(match => `${match.name} — ${match.likeness_percentage}%`)
        .join('\n');
      
      const summary = `My Celebrity Twin Results\n\n${matchesText}\n\nSee my full results:\n${shareUrl}`;
      setFullSummary(summary);
    }
  }, [matches, shareUrl]);

  if (!isOpen) return null;

  const handleCopy = () => {
    trackEvent('share_copy_summary');
    navigator.clipboard.writeText(fullSummary).then(() => {
      showToast("Copied!");
    }).catch(err => {
      console.error("Failed to copy text:", err);
      showToast("Failed to copy.");
    });
  };
  
  const handleSocialClick = (platform: string) => {
      trackEvent('share_social_click', { platform });
  };

  const socialLinks = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(shareUrl)}`
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-start justify-center z-50 p-4 pt-20" onClick={onClose}>
      <div className="glass-card border border-white/10 rounded-2xl p-6 max-w-md w-full text-gray-200" onClick={e => e.stopPropagation()}>
        <h2 className="text-xl font-semibold mb-4 text-white">Share Your Results</h2>
        
        <div className="bg-white/5 p-4 rounded-lg mb-4 whitespace-pre-wrap text-sm text-gray-300 max-h-48 overflow-y-auto border border-white/10">
          {fullSummary}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleCopy}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 btn-primary"
            >
                <CopyIcon className="w-5 h-5" />
                Copy Summary
            </button>
            <button
              onClick={onClose}
              className="px-4 py-3 btn-secondary"
            >
              Close
            </button>
        </div>

        <div className="mt-6 text-center">
            <p className="text-sm text-gray-500 mb-3">Or share the link directly (paste summary in your post):</p>
            <div className="flex justify-center gap-4">
                <a href={socialLinks.facebook} onClick={() => handleSocialClick('facebook')} target="_blank" rel="noopener noreferrer" title="Share on Facebook" className="p-2 text-gray-400 hover:text-white transition-colors">
                    <FacebookIcon className="w-6 h-6" />
                </a>
                <a href={socialLinks.twitter} onClick={() => handleSocialClick('twitter')} target="_blank" rel="noopener noreferrer" title="Share on Twitter/X" className="p-2 text-gray-400 hover:text-white transition-colors">
                    <TwitterIcon className="w-6 h-6" />
                </a>
                <a href={socialLinks.linkedin} onClick={() => handleSocialClick('linkedin')} target="_blank" rel="noopener noreferrer" title="Share on LinkedIn" className="p-2 text-gray-400 hover:text-white transition-colors">
                    <LinkedInIcon className="w-6 h-6" />
                </a>
                <a href={socialLinks.whatsapp} onClick={() => handleSocialClick('whatsapp')} target="_blank" rel="noopener noreferrer" title="Share on WhatsApp" className="p-2 text-gray-400 hover:text-white transition-colors">
                    <WhatsAppIcon className="w-6 h-6" />
                </a>
            </div>
        </div>

      </div>
    </div>
  );
};

export default ShareResultsModal;
