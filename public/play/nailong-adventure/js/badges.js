const scenes = [
  '<path fill="#83c946" d="M0 42Q18 24 64 37V64H0Z"/><path fill="#fffaeb" d="M22 49 26 26H38L42 49"/><path fill="#ef5631" d="M19 29 32 15 45 29"/><path stroke="#9f5934" stroke-width="5" d="M32 42V48"/><path stroke="#fffdec" stroke-width="5" d="M19 12 45 38M45 12 19 38"/><circle fill="#a4501f" cx="32" cy="25" r="3"/>',
  '<circle cx="44" cy="17" r="9" fill="#ffe339"/><path fill="#0eafbc" d="M0 34H64V64H0Z"/><path fill="#ffde84" d="M0 41Q27 36 64 60V64H0Z"/><path stroke="#854528" stroke-width="5" fill="none" d="M24 46Q32 28 21 18"/><path fill="#28a342" d="M21 18Q6 9 5 25L18 20Q7 23 13 34L23 21Q28 33 39 28L27 19 40 16Q33 9 23 16Q23 7 11 7Z"/>',
  '<path fill="#037b9f" d="M0 0H64V64H0Z"/><path fill="#ff8b57" d="M8 26 22 33Q39 15 53 34Q40 55 22 40L8 46Z"/><path stroke="#fff3d5" stroke-width="5" d="M31 26Q25 35 31 43"/><circle fill="#172f44" cx="44" cy="33" r="3"/><g fill="#a8f5ff"><circle cx="41" cy="17" r="4"/><circle cx="32" cy="10" r="2"/></g>',
  '<path fill="#ffce78" d="M0 0H64V64H0Z"/><path fill="#a84218" d="M30 45 9 38 15 33 9 20 22 25 21 14 28 18 33 6 39 18 46 14 44 27 57 21 52 34 57 38 35 45 35 56H29Z"/><path fill="#ef6c18" d="M31 40 12 35 22 33 16 26 26 29 25 20 33 30 40 20 39 32 48 31Z"/>',
  '<path fill="#5084af" d="M0 54 24 10 48 54 44 29 64 50V64H0Z"/><path fill="#fffffe" d="M8 39 24 10 41 41 28 33 24 40 19 29Z"/><circle cx="44" cy="15" r="6" fill="#ffd981"/>',
  '<path fill="#22205f" d="M0 0H64V64H0Z"/><path fill="#53eecb" d="M-4 15Q36 46 67 11Q32 66 -4 35Z"/><path fill="#ffe990" d="M34 6 37 17 47 20 37 23 34 33 31 23 20 20 31 17Z"/><circle cx="14" cy="17" r="2" fill="white"/>',
];
export const badge = (i) => `<svg viewBox="0 0 64 64" aria-hidden="true">${scenes[i]}</svg>`;
