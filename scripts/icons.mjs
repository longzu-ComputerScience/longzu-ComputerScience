// Project icons, 13 × 13 dots. "#" is a plain dot, "o" an accent dot. `move` names the one small movement.
const rings = Array.from({ length: 13 }, (_, y) => Array.from({ length: 13 }, (_, x) => { const d = Math.abs(x - 6) + Math.abs(y - 6); return d > 6 || d % 2 ? '.' : d % 4 ? '#' : 'o'; }).join(''));
export const icons = {
  prompt: { move: 'blink', map: ['', '##', '###', '.###', '..###', '...###', '....###', '...###', '..###', '.###..ooooooo', '###...ooooooo', '##....ooooooo'] },
  box: { move: 'float', map: ['......o', '....ooooo', '..ooooooooo', 'ooooooooooooo', '#.ooooooooo.#', '#...ooooo...#', '#.....o.....#', '#.....#.....#', '#.....#.....#', '##....#....##', '..##..#..##', '....#####', '......#'] },
  chat: { move: 'type', map: ['', '.###########', '#...........#', '#...........#', '#..oo.oo.oo.#', '#..oo.oo.oo.#', '#...........#', '#...........#', '.###########', '..##', '..#'] },
  pattern: { move: 'wave', map: rings },
  bolt: { move: 'wave', map: ['......oooo', '.....oooo', '....oooo', '...oooo', '..oooo', '.oooooooooo', '.....oooo', '....oooo', '....ooo', '...ooo', '...oo', '..oo', '..o'] },
  phoenix: { move: 'float', map: ['......o', '......o', '#....ooo....#', '##...ooo...##', '###..ooo..###', '###..ooo..###', '.###.ooo.###', '.####ooo####', '..###ooo###', '...##ooo##', '....#ooo#', '.....ooo', '......o'] },
  // Grains sorted by size, as in a sieve test: [x, y, diameter in dots, accent].
  grains: { move: 'pulse', list: [[4, 12.5], [6, 8.4], [8, 5.2], [12, 3]].flatMap(([n, size], row) => { const y = [55, 43.5, 34.5, 28][row]; return Array.from({ length: n }, (_, i) => [((i + 0.5) * 60) / n, y, size, row === 1 && i === 3]); }) },
};
