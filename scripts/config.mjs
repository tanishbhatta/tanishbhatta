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

// Repos that should never show up in the "working on" list.
export const HIDE_FROM_NOW = [USER, 'swarnik-ppt', 'swarnik-download'];
export const NOW_COUNT = 4;
