/* ============================================================
   PRODUCT CATALOGUE — single source of truth

   Lives outside the section component so both the home page
   showcase and the Features console render the same six tools
   from the same copy. Adding a product here adds it to both.
   ============================================================ */

import {
  Mic,
  AudioLines,
  AudioWaveform,
  Heart,
  Zap,
  Globe,
  Waves,
  SlidersVertical,
  SlidersHorizontal,
  Activity,
  MessageSquareText,
  Crosshair,
  Sparkles,
  Film,
  Image as ImageIcon,
  Clapperboard,
  Wand2,
  Music,
  Share2,
} from 'lucide-react';

import {
  VoiceCloneVisual,
  TextToSpeechVisual,
  VoiceEditorVisual,
  CaptionGeneratorVisual,
  StoryboardVisual,
  VideoEditorVisual,
} from '../components/home/ProductVisuals';

import { TTS, CAPTIONS, VOICE_CLONE, listNames, captionStyleNames } from '../config/productSpecs';

/* Copy rules: no unverified numbers. Every spec value comes from
   src/config/productSpecs.js. `planned: true` = the tool is not built
   yet; the showcase shows a status label instead of an action. */
export const products = [
  {
    id: 'voice-clone',
    tone: 'light',
    badge: { icon: Mic, label: 'Voice Clone' },
    title: 'Your Voice.',
    accent: 'Digitally Reimagined.',
    body: 'Create a synthetic voice using an authorized voice recording. Enter your script, generate speech and preview the result. Output quality depends on the recording quality, language and selected model.',
    cta: { label: 'Clone a Voice', to: '/voice-clone' },
    stats: [
      { icon: AudioLines, title: 'Voice Sample', text: 'Generate speech using the characteristics of your voice sample.' },
      { icon: Heart, title: 'Refine', text: 'Review your generated voice and refine your input for better results.' },
      { icon: Zap, title: 'Preview', text: 'Preview your generated audio when processing is complete.' },
    ],
    Visual: VoiceCloneVisual,
  },
  {
    id: 'text-to-speech',
    tone: 'dark',
    badge: { icon: AudioLines, label: 'Text to Speech' },
    extraBadges: [
      { icon: Mic, label: 'Speech to Text' },
    ],
    title: 'Turn Text into',
    accent: 'Spoken Audio.',
    body: 'Convert written scripts into spoken audio using supported AI voices. Generate narration for videos, educational materials, podcasts and presentations.',
    cta: { label: 'Generate Speech', to: '/text-to-speech' },
    stats: [
      { icon: AudioLines, title: `${TTS.voiceCount} AI Voices`, text: `${TTS.englishVoiceCount} English and ${TTS.hindiVoiceCount} Hindi voices in the workspace.` },
      { icon: Globe, title: 'English & Hindi', text: 'Generate speech from written text using AI-powered voice synthesis.' },
      { icon: Zap, title: 'In Your Browser', text: 'Generate and preview your audio directly in your browser.' },
    ],
    Visual: TextToSpeechVisual,
  },
  {
    id: 'voice-editor',
    tone: 'light',
    badge: { icon: AudioWaveform, label: 'Voice Editor' },
    title: 'Clean Up',
    accent: 'Recorded Speech.',
    body: 'Upload or record audio and apply supported noise reduction and speech enhancement settings. Compare the original recording with the processed result before exporting.',
    cta: { label: 'Start Editing', to: '/voice-editor' },
    stats: [
      { icon: Waves, title: 'Noise Reduction', text: 'Reduce unwanted background noise and improve speech clarity.' },
      { icon: SlidersVertical, title: 'Processing Modes', text: 'Choose a lighter or stronger noise reduction mode.' },
      { icon: Activity, title: 'Compare', text: 'Listen to the original and processed audio before downloading.' },
    ],
    Visual: VoiceEditorVisual,
  },
  {
    id: 'caption-generator',
    tone: 'dark',
    badge: { icon: MessageSquareText, label: 'Caption Generator' },
    title: 'Captions for',
    accent: 'Your Videos.',
    body: 'Automatically transcribe speech from video recordings and apply customizable caption styles. Review the generated transcript and correct recognition errors before publishing.',
    cta: { label: 'Generate Captions', to: '/caption-generation' },
    stats: [
      { icon: Globe, title: 'Languages', text: `${listNames(CAPTIONS.languages.slice(1))}, or auto-detect.` },
      { icon: Crosshair, title: 'Transcription', text: 'Automatically transcribe speech and review the generated text.' },
      { icon: Sparkles, title: `${CAPTIONS.styleCount} Styles`, text: `${listNames(captionStyleNames())}.` },
    ],
    Visual: CaptionGeneratorVisual,
  },
  {
    id: 'storyboard',
    tone: 'light',
    planned: true,
    badge: { icon: Film, label: 'Storyboard · Planned' },
    title: 'Storyboard.',
    accent: 'Planned Feature.',
    body: 'A storyboard tool is planned for a future release. It is not available yet, and there is nothing to generate today.',
    cta: { label: 'Planned', to: null },
    stats: [
      { icon: Sparkles, title: 'Status', text: 'In planning. Not available.' },
      { icon: ImageIcon, title: 'Availability', text: 'No release date announced.' },
      { icon: Zap, title: 'Today', text: 'Use the four available tools above.' },
    ],
    Visual: StoryboardVisual,
  },
  {
    id: 'video-editor',
    tone: 'dark',
    planned: true,
    badge: { icon: Clapperboard, label: 'Video Editor · Planned' },
    title: 'Video Editor.',
    accent: 'Planned Feature.',
    body: 'A browser-based video editor is planned for a future release. It is not available yet. Captioning for existing videos is available today in the Caption Generator.',
    cta: { label: 'Planned', to: null },
    stats: [
      { icon: Wand2, title: 'Status', text: 'In planning. Not available.' },
      { icon: SlidersHorizontal, title: 'Availability', text: 'No release date announced.' },
      { icon: Music, title: 'Today', text: 'Add captions with the Caption Generator.' },
      { icon: Share2, title: 'Updates', text: 'Announced on this site when released.' },
    ],
    Visual: VideoEditorVisual,
  },
];

