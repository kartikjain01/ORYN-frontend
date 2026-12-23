import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../../supabaseClient';

export function HelpDialog({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className="w-[92%] sm:w-[520px] max-h-[80vh] overflow-y-auto bg-white rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.15)] p-5 sm:p-8">
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">Help & Guide</h2>
          <button aria-label="Close" onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3 sm:space-y-4 text-[13px] sm:text-[14px] text-slate-600 leading-relaxed">
          <div className="p-3 sm:p-4 rounded-xl bg-blue-50/60 border border-blue-100/60">
            <p className="font-semibold text-slate-800 mb-1">1. Upload Video</p>
            <p>Upload your video file (MP4, WebM, MOV or MKV, up to 2 minutes and 200 MB). The audio will be extracted for captioning.</p>
          </div>
          <div className="p-3 sm:p-4 rounded-xl bg-blue-50/60 border border-blue-100/60">
            <p className="font-semibold text-slate-800 mb-1">2. Configure Style</p>
            <p>Choose the language, AI engine and one of 20 caption styles, then adjust colours, font size, words per line and position.</p>
          </div>
          <div className="p-3 sm:p-4 rounded-xl bg-blue-50/60 border border-blue-100/60">
            <p className="font-semibold text-slate-800 mb-1">3. Generate & Export</p>
            <p>Click "Generate Captions" and wait for processing. You can then correct the transcript or change the style without transcribing again. Export as MP4 with burned-in captions or ASS subtitle file.</p>
          </div>
          <div className="p-3 sm:p-4 rounded-xl bg-slate-50 border border-slate-100">
            <p className="font-semibold text-slate-800 mb-1">Need More Help?</p>
            <p>Use the Suggestion Box on the landing page to reach us.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* what: 'AI engine' | 'recognition language' */
export function RegenerateDialog({ what, onCancel, onConfirm }) {
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onCancel}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="regenerate-title" aria-describedby="regenerate-text" onClick={e => e.stopPropagation()}
        className="w-[92%] sm:w-[420px] bg-white rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.15)] p-6">
        <h2 id="regenerate-title" className="text-lg font-bold text-slate-900">Regenerate captions?</h2>
        <p id="regenerate-text" className="mt-2 text-[13px] text-slate-600 leading-relaxed">
          Changing the {what} requires a new transcription. Your existing transcript edits may be affected.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" onClick={onCancel} className="h-10 rounded-xl text-[13px] font-semibold text-slate-700 bg-white ring-1 ring-slate-200 hover:bg-slate-50 transition-colors">Cancel</button>
          <button type="button" autoFocus onClick={onConfirm} className="h-10 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[13px] font-semibold shadow-[0_4px_14px_rgba(37,99,235,0.3)] outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2">Regenerate</button>
        </div>
      </div>
    </div>
  );
}

export function FeedbackDialog({ onClose, showToast }) {
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackSent, setFeedbackSent] = useState(false);

  const handleSubmitFeedback = async () => {
    if (!feedbackText.trim()) { showToast('Please write your feedback'); return; }
    try {
      const { data: { session } } = await supabase.auth.getSession();
      await supabase.from('feedbacks').insert({
        tool: 'caption_generation',
        rating: feedbackRating,
        message: feedbackText.trim(),
        user_id: session?.user?.id || null,
      });
      setFeedbackSent(true);
      setFeedbackText('');
      setFeedbackRating(5);
      setTimeout(() => { onClose(); }, 1500);
    } catch {
      showToast('Failed to send feedback');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className="w-[92%] sm:w-[420px] bg-white rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.15)] p-6 sm:p-8">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xl font-bold text-slate-900">Share Your Feedback</h2>
          <button aria-label="Close" onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
            <X size={18} />
          </button>
        </div>
        {feedbackSent ? (
          <div className="py-8 text-center">
            <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
              <svg className="w-6 h-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            </div>
            <p className="text-lg font-semibold text-slate-900">Thanks for your feedback!</p>
          </div>
        ) : (
          <>
            <p className="text-[13px] text-slate-400 mb-5">Tell us about your experience with Caption Generation</p>
            <div className="mb-5">
              <p className="text-[13px] font-medium text-slate-600 mb-2">Rating</p>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map(star => (
                  <button key={star} onClick={() => setFeedbackRating(star)} className={`text-2xl transition-all duration-200 ${feedbackRating >= star ? 'text-yellow-400 scale-110' : 'text-slate-200'}`}>
                          ★
                  </button>
                ))}
              </div>
            </div>
            <div className="mb-5">
              <p className="text-[13px] font-medium text-slate-600 mb-2">Your Feedback</p>
              <textarea
                value={feedbackText}
                onChange={e => setFeedbackText(e.target.value)}
                placeholder="Tell us what you liked or what we can improve..."
                className="w-full h-28 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-[14px] text-slate-700 placeholder-slate-400 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100/50 resize-none transition-all"
              />
            </div>
            <button onClick={handleSubmitFeedback} className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-[14px] font-semibold shadow-[0_4px_14px_rgba(37,99,235,0.3)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.4)] transition-all duration-200">
                    Submit Feedback
            </button>
          </>
        )}
      </div>
    </div>
  );
}
