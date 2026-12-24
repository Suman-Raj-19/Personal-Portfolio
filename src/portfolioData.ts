export interface PortfolioProject {
  id: string;
  index: string;
  title: string;
  category: string;
  year: string;
  summary: string;
  impact: string;
  challenge: string;
  architecture: string[];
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
  githubUsername: 'Suman-Raj-19',
  session: '2025–2029',
  degree: 'Computer Science Student (2025–2029)',
  role: 'CS UNDERGRAD · FULL-STACK · AI / ML · FRONTEND',
  availability: 'OPEN TO INTERNSHIPS & INNOVATION',
  email: 'sumkan2000@gmail.com',
  // Drop your PDF at public/resume.pdf and set '/resume.pdf' here to enable direct download
  resumeUrl: '',
  bio: 'Hardworking 2025–2029 CS student obsessed with new innovation — engineering everything from full-stack & AI/ML systems to zero-network acoustic modems, WebRTC DSP audio, and 3D WebGL interfaces.',
  coreCS: ['DSA', 'OOP', 'DBMS', 'Operating Systems', 'Computer Networks', 'AI / ML'],
  milestones: [
    { year: '2025', label: 'Started CS degree (2025–2029) & shipped core web/JS foundations' },
    { year: '2026', label: 'Built PocketMic (WebRTC DSP) & SonicModem OS v3.0 (Acoustic FSK/OFDM)' },
    { year: '2026', label: 'Shipped YojanaSetu (Full-Stack Supabase RLS) & Eyes of the Luck (ASCII/ffmpeg)' },
  ],
  achievements: [
    {
      badge: '1ST RUNNER-UP',
      title: 'Business Idea Challenge (Team Trinetra)',
      org: 'E-CELL, PW Institute of Innovation',
      date: '2026',
    },
    {
      badge: 'TOP 10',
      title: 'Coderush 2.0 Hackathon',
      org: 'BBDNIT, AKTU',
      date: '13 Apr 2026',
    },
    {
      badge: 'INTERNSHIP',
      title: 'Integrated Internship Programme',
      org: 'SVNIT',
      date: 'Apr 2026',
    },
    {
      badge: 'HACKATHONS',
      title: 'Participated in Rift, Flux, Coderush & more',
      org: 'Organised by PW, Odoo',
      date: '2026',
    },
  ],
  leetcodeUrl: 'https://leetcode.com/u/N4NQ96qepT/',
  socials: [
    { label: 'GITHUB', url: 'https://github.com/Suman-Raj-19' },
    { label: 'LINKEDIN', url: 'https://www.linkedin.com/in/suman-raj-5a6907380' },
    { label: 'LEETCODE', url: 'https://leetcode.com/u/N4NQ96qepT/' },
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
    challenge:
      'Eliminating auditorium speaker feedback loops while enforcing strict single-speaker switching with sub-second latency.',
    architecture: ['QR Join', 'Socket.IO Queue', 'WebRTC P2P', 'Anti-Screech DSP'],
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
    challenge:
      'Designing strict per-user data isolation with Postgres RLS while keeping dynamic eligibility explanations bilingual and readable.',
    architecture: ['User Profile', 'Eligibility Matcher', 'Supabase RLS', 'EN / HI UI'],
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
    challenge:
      'Avoiding blown-out white ASCII patches while keeping real pixel-aligned eyelid blink frames smooth across mobile and desktop.',
    architecture: ['Aligned Frames', '15-Char Luminance', 'Blink Blending', 'Canvas / ffmpeg MP4'],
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
    challenge:
      'Maintaining reliable symbol detection and error correction over noisy room speakers/mics with zero backend or third-party DSP libraries.',
    architecture: ['Payload', 'AES-256-GCM', 'Hamming + CRC-8', 'FSK / FFT Audio'],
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
