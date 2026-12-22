/* Blog post list shared by the blog index and the article template
   (related-reading links). "tool" is the product page an article is
   mainly about; "related" lists the closest other articles. */
import { CAPTIONS } from '../config/productSpecs';

export const TOOL_LINKS = {
  'voice-clone': { name: 'AI Voice Cloning', path: '/voice-clone', desc: 'Try the free voice cloning demo with a sample voice or your own recording.' },
  'text-to-speech': { name: 'AI Text to Speech', path: '/text-to-speech', desc: 'Generate English or Hindi speech from a script in the free demo.' },
  'voice-editor': { name: 'AI Voice Editor', path: '/voice-editor', desc: 'Reduce background noise in a recording and compare it with the original.' },
  'caption-generation': { name: 'AI Caption Generator', path: '/caption-generation', desc: 'Transcribe a short video and choose a caption style.' },
  'speech-to-text': { name: 'AI Speech to Text', path: '/speech-to-text', desc: 'Upload an audio file and get a text transcript in the free demo.' },
};

export const POSTS = [
  {
    slug: 'ai-voice-cloning-guide',
    title: 'AI Voice Cloning: Creator\'s Guide (2026)',
    excerpt: 'How AI voice cloning works, where it is useful, what its limits are, and how to clone your own voice responsibly with ORYN Engine.',
    date: '2026-10-22',
    readTime: '7 min read',
    category: 'Voice Cloning',
  },
  {
    slug: 'text-to-speech-creators',
    title: 'Text-to-Speech for Creators: Voiceover Guide',
    excerpt: 'How creators can use AI text-to-speech for videos, podcasts and courses — practical script tips, limitations, and real English and Hindi samples.',
    date: '2026-10-22',
    readTime: '6 min read',
    category: 'Text to Speech',
  },
  {
    slug: 'ai-captions-video',
    title: `How to Add AI Captions to Any Video (${CAPTIONS.styleCount} Styles)`,
    excerpt: 'A practical guide to automatic video captions: why captions help viewers, how AI transcription works, and how to review captions before publishing.',
    date: '2026-10-22',
    readTime: '5 min read',
    category: 'Captions',
  },
  {
    slug: 'ai-voice-editor-guide',
    title: 'AI Voice Editor: A Practical Guide to Cleaning Up Recordings',
    excerpt: 'How to trim recordings, reduce background noise and choose a processing mode in ORYN Engine — and what audio cleanup cannot fix.',
    date: '2026-10-22',
    readTime: '6 min read',
    category: 'Voice Editor',
  },
  {
    slug: 'how-ai-voice-cloning-works',
    title: 'How AI Voice Cloning Works: The Tech Explained',
    excerpt: 'An explainer on the mel spectrograms, speaker embeddings and synthesis models behind modern AI voice cloning systems.',
    date: '2026-10-26',
    readTime: '7 min read',
    category: 'Technology',
  },
  {
    slug: 'best-free-tts-tools-2026',
    title: 'Free Text-to-Speech Tools in 2026: An Overview',
    excerpt: 'An overview of selected free and open-source TTS tools based on their publicly documented features, workflows and usage options.',
    date: '2026-10-26',
    readTime: '7 min read',
    category: 'Text to Speech',
  },
  {
    slug: 'ai-audio-enhancement-guide',
    title: 'AI Audio Enhancement: Clean Up Audio and Improve Voice Quality',
    excerpt: 'How AI speech enhancement reduces noise, hum and echo, what it cannot fix, and real before-and-after tests of noisy, echoey and clipped recordings.',
    date: '2026-10-26',
    readTime: '13 min read',
    category: 'Audio Enhancement',
  },
  {
    slug: 'start-podcast-with-ai-tools',
    title: 'How to Start a Podcast Using AI Tools in 2026',
    excerpt: 'A step-by-step guide to planning, producing and promoting a podcast with AI voice, audio cleanup and captioning tools — including their limits.',
    date: '2026-10-26',
    readTime: '7 min read',
    category: 'Guides',
  },
  {
    slug: 'voice-cloning-ethics-legal-guide',
    title: 'Voice Cloning Ethics: Consent and Legal Basics',
    excerpt: 'Understanding the ethical and legal landscape of AI voice cloning — consent requirements, fair use, and responsible creation.',
    date: '2026-10-26',
    readTime: '6 min read',
    category: 'Ethics',
  },
  {
    slug: 'ai-tools-for-youtubers-2026',
    title: 'AI Tools for YouTubers in 2026: A Practical Overview',
    excerpt: 'An overview of AI tools for voiceovers, captions, audio cleanup, thumbnails and SEO — and where human review is still needed.',
    date: '2026-10-26',
    readTime: '7 min read',
    category: 'YouTube',
  },
];

const TOOL_BY_SLUG = {
  'ai-voice-cloning-guide': 'voice-clone',
  'text-to-speech-creators': 'text-to-speech',
  'ai-captions-video': 'caption-generation',
  'ai-voice-editor-guide': 'voice-editor',
  'how-ai-voice-cloning-works': 'voice-clone',
  'best-free-tts-tools-2026': 'text-to-speech',
  'ai-audio-enhancement-guide': 'voice-editor',
  'start-podcast-with-ai-tools': 'voice-editor',
  'voice-cloning-ethics-legal-guide': 'voice-clone',
  'ai-tools-for-youtubers-2026': 'caption-generation',
};

const RELATED = {
  'ai-voice-cloning-guide': ['how-ai-voice-cloning-works', 'voice-cloning-ethics-legal-guide', 'text-to-speech-creators'],
  'text-to-speech-creators': ['best-free-tts-tools-2026', 'start-podcast-with-ai-tools', 'ai-voice-cloning-guide'],
  'ai-captions-video': ['ai-tools-for-youtubers-2026', 'start-podcast-with-ai-tools', 'text-to-speech-creators'],
  'ai-voice-editor-guide': ['ai-audio-enhancement-guide', 'start-podcast-with-ai-tools', 'ai-tools-for-youtubers-2026'],
  'how-ai-voice-cloning-works': ['ai-voice-cloning-guide', 'voice-cloning-ethics-legal-guide', 'text-to-speech-creators'],
  'best-free-tts-tools-2026': ['text-to-speech-creators', 'ai-voice-cloning-guide', 'ai-tools-for-youtubers-2026'],
  'ai-audio-enhancement-guide': ['ai-voice-editor-guide', 'start-podcast-with-ai-tools', 'ai-captions-video'],
  'start-podcast-with-ai-tools': ['ai-audio-enhancement-guide', 'text-to-speech-creators', 'ai-captions-video'],
  'voice-cloning-ethics-legal-guide': ['ai-voice-cloning-guide', 'how-ai-voice-cloning-works', 'ai-tools-for-youtubers-2026'],
  'ai-tools-for-youtubers-2026': ['ai-captions-video', 'text-to-speech-creators', 'ai-voice-editor-guide'],
};

export const toolForPost = slug => TOOL_LINKS[TOOL_BY_SLUG[slug]] || null;
export const relatedPosts = slug => (RELATED[slug] || []).map(s => POSTS.find(p => p.slug === s)).filter(Boolean);
export const postsForTool = toolId => POSTS.filter(p => TOOL_BY_SLUG[p.slug] === toolId);
