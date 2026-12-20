// Everything you would normally want to edit lives here.
export const USER = 'tanishbhatta';
export const JOINED = '2026-04-18';

// Prayer-flag colours, in their traditional order.
export const FLAG = {
  blue: '#1D4F9C',
  white: '#F4F6F8',
  red: '#C5302B',
  green: '#1C7A4A',
  yellow: '#F3BC22',
};

// Projects planted on the route chart. Dates come from GitHub; add a line to add a stop.
export const ROUTE = [
  { repo: 'file-organizer-cli', label: 'File organizer' },
  { repo: 'LeetCode-Solutions', label: 'LeetCode solutions', flag: 'white' },
  { repo: 'cpp', label: 'First C++' },
  { repo: 'naulo-pusta-application-portal', label: 'Naulo Pusta portal', flag: 'green' },
  { repo: 'FilmBuddy', label: 'FilmBuddy', flag: 'yellow' },
  { repo: 'Ping-Pong-Game', label: 'Terminal Pong', flag: 'red' },
  { repo: 'bato-khulla', label: 'Bato Khulla', flag: 'blue' },
];

// The staircase. Move `now: true` when you move up a step.
export const FOCUS = [
  { name: 'C++ foundations', note: 'From books and documentation' },
  { name: 'Data structures and algorithms', short: 'DSA', note: 'Practised on LeetCode', now: true },
  { name: 'Backend engineering', short: 'Backend', note: 'APIs, databases and auth' },
  { name: 'Embedded and robotics', short: 'Robotics', note: 'Where this is heading' },
];

// Words on the globe, up to 21.
export const TOOLS = [
  'Git', 'Linux', 'Vercel',
  'HTML', 'CSS', 'REST APIs', 'GitHub', 'Leaflet',
  'C++', 'Python', 'JavaScript', 'Node.js', 'DSA',
  'Supabase', 'SQL', 'VS Code', 'C', 'STL',
  'TMDB API', 'Auth', 'OOP',
];
