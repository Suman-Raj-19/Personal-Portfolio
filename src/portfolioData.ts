export interface PortfolioProject {
  id: string;
  index: string;
  title: string;
  category: string;
  year: string;
  summary: string;
  impact: string;
  stack: string[];
  repoUrl: string;
  liveUrl?: string;
}

// Optional: Paste a free Web3Forms access key from https://web3forms.com/ for silent email delivery.
// If left empty, the contact form opens a pre-filled mailto:sumkan2000@gmail.com draft automatically.
export const WEB3FORMS_ACCESS_KEY = '';

export const PORTFOLIO_OWNER = {
  brand: 'SUMAN',
  subBrand: '// SUMAN-RAJ-19',
  fullName: 'SUMAN RAJ',
  role: 'FULL-STACK · AI / ML · FRONTEND ENGINEER',
  availability: 'OPEN TO INNOVATIVE PROJECTS & ROLES',
  email: 'sumkan2000@gmail.com',
  bio: 'Hardworking builder obsessed with new innovation — engineering everything from full-stack & AI/ML systems to zero-network acoustic modems, WebRTC DSP audio, and 3D WebGL interfaces.',
  socials: [
    { label: 'GITHUB', url: 'https://github.com/Suman-Raj-19' },
    { label: 'LINKEDIN', url: 'https://www.linkedin.com/in/suman-raj-5a6907380' },
  ],
};

export const PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: 'pocket-mic',
    index: '01',
    title: 'POCKETMIC',
    category: 'WEBRTC / REAL-TIME AUDIO',
    year: '2026',
    summary:
      'Zero-install wireless auditorium microphone. Audience members scan a QR code to join a moderated queue and stream low-latency audio through an Anti-Screech Web Audio DSP chain.',
    impact: '60fps stage spectrum HUD · Strict single-speaker WebRTC enforcement',
    stack: ['Node.js', 'Socket.IO', 'WebRTC', 'Web Audio DSP'],
    repoUrl: 'https://github.com/Suman-Raj-19/Pocket-Mic',
  },
  {
    id: 'yojnasetu',
    index: '02',
    title: 'YOJANASETU (योजनासेतु)',
    category: 'FULL-STACK / CIVIC TECH',
    year: '2026',
    summary:
      'Full-stack bilingual (English + हिंदी) Government Scheme Eligibility & Application Tracker with smart eligibility matching, document checklists, and PostgreSQL Row Level Security.',
    impact: '24+ curated Central & State schemes · Instant EN/HI toggle',
    stack: ['React', 'TypeScript', 'Tailwind CSS', 'Supabase RLS'],
    repoUrl: 'https://github.com/Suman-Raj-19/Yojnasetu',
  },
  {
    id: 'eyes-of-the-luck',
    index: '03',
    title: 'EYES OF THE LUCK',
    category: 'CREATIVE CODING / PYTHON',
    year: '2026',
    summary:
      'Responsive Color ASCII Eyes generator and split-screen viewer featuring smooth closed-to-open-to-blink animation, highlight-balanced 15-char ASCII shading, and 9:16/16:9 MP4 export.',
    impact: '188-col highlight-balanced ASCII · Automated ffmpeg MP4 pipeline',
    stack: ['Python', 'ffmpeg', 'HTML5 Canvas', 'Creative Coding'],
    repoUrl: 'https://github.com/Suman-Raj-19/Eyes-of-the-Luck',
  },
  {
    id: 'sonic-modem',
    index: '04',
    title: 'SONICMODEM OS v3.0',
    category: 'DSP / ACOUSTIC TRANSFER',
    year: '2026',
    summary:
      'Zero-network browser acoustic transceiver & DSP studio using FSK, Mini-OFDM, FFT, Hamming(7,4) + CRC-8 error control, and AES-256-GCM encryption to transmit data over raw sound waves.',
    impact: 'Zero external dependencies · Browser-to-browser air-gap transfer',
    stack: ['Web Audio API', 'FSK / FFT', 'AES-256-GCM', 'HTML5 / JS'],
    repoUrl: 'https://github.com/Suman-Raj-19/sonic-modem',
    liveUrl: 'https://suman-raj-19.github.io/sonic-modem/',
  },
];

export const SKILL_CLUSTERS = [
  {
    group: 'FULL-STACK & BACKEND',
    items: ['Node.js', 'Express', 'Supabase', 'PostgreSQL', 'Socket.IO', 'WebRTC'],
  },
  {
    group: 'AI / ML & INNOVATION',
    items: ['Python', 'AI / ML', 'Web Audio DSP', 'FFT / Signal Processing', 'ffmpeg'],
  },
  {
    group: 'FRONTEND & 3D',
    items: ['TypeScript', 'React', 'Vite', 'Three.js / WebGL', 'Tailwind CSS'],
  },
];
