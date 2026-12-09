/**
 * The campaign's difficulty curve: one slot per level, in order. Each slot names the
 * mechanic it teaches or tests, the generator spec and the wanted move target (par).
 * tools/build-campaign.ts generates candidates for every slot and keeps the best one.
 */
import type { GenSpec } from '../src/core/generator.ts';

export interface Slot {
  id: string;
  world: 'pomar' | 'lagoa' | 'colina' | 'observatorio';
  /** What the level is about (for the report). */
  focus: string;
  spec: GenSpec;
  par: [number, number];
  /** First seed to try; changing it re-rolls the level. */
  seed: number;
  /** Candidates to evaluate. */
  count?: number;
  /** A hand-designed level used instead of the generator. */
  fixed?: {
    grid: string[];
    inv?: Record<string, number>;
    doors?: Record<string, string>;
    solution: [number, number, string][];
  };
}

export const PLAN: Slot[] = [
  // Pomar: light travels straight, mirrors, rotation, the prism and colour mixing.
  {
    id: 'primeiro-espelho',
    world: 'pomar',
    focus: 'colocar 1 espelho',
    spec: { src: 1, im: 1, targets: 1 },
    par: [1, 1],
    seed: 100,
  },
  {
    id: 'contorno',
    world: 'pomar',
    focus: '2 espelhos em volta de uma parede',
    spec: { src: 1, targets: 1 },
    par: [2, 3],
    seed: 0,
    fixed: {
      grid: [
        '.....w..v.',
        '......#...',
        '...#......',
        '........#.',
        '..........',
        '..........',
        '..........',
      ],
      inv: { m: 2 },
      solution: [
        [8, 2, '/'],
        [5, 2, 'x'],
      ],
    },
  },
  {
    id: 'engrenagem',
    world: 'pomar',
    focus: 'girar espelhos fixos',
    spec: { src: 1, walls: 2, pm: 3, targets: 1 },
    par: [2, 3],
    seed: 300,
  },
  {
    id: 'atalho',
    world: 'pomar',
    focus: 'girar e colocar',
    spec: { src: 1, walls: 2, pm: 2, im: 1, targets: 1 },
    par: [2, 4],
    seed: 400,
    count: 40,
  },
  {
    id: 'prisma',
    world: 'pomar',
    focus: 'o prisma separa as cores',
    spec: { src: 1, ip: 1, targets: 3 },
    par: [1, 2],
    seed: 500,
  },
  {
    id: 'arco-iris',
    world: 'pomar',
    focus: 'prisma + espelhos',
    spec: { src: 1, walls: 1, ip: 1, im: 2, targets: 3 },
    par: [3, 5],
    seed: 600,
  },
  {
    id: 'amarelo',
    world: 'pomar',
    focus: 'mistura de cores',
    spec: { src: 1, targets: 1 },
    par: [2, 4],
    seed: 0,
    fixed: {
      grid: [
        '..........',
        '.....#....',
        '>..P...y..',
        '..........',
        '..........',
        '..........',
        '..........',
      ],
      inv: { m: 2 },
      solution: [
        [3, 0, '/'],
        [7, 0, 'x'],
      ],
    },
  },
  {
    id: 'colheita',
    world: 'pomar',
    focus: 'revisão do pomar',
    spec: { src: 1, walls: 3, fp: 1, pm: 2, im: 2, targets: 3, mix: 1 },
    par: [4, 6],
    seed: 800,
  },

  // Lagoa: filters and the splitter (half-silvered mirror).
  {
    id: 'filtro',
    world: 'lagoa',
    focus: 'filtro de cor',
    spec: { src: 1, walls: 1, fInv: ['C'], im: 1, targets: 1 },
    par: [2, 3],
    seed: 900,
  },
  {
    id: 'duas-fontes',
    world: 'lagoa',
    focus: 'duas fontes, dois filtros, mistura',
    spec: { src: 2, fInv: ['R', 'G'], im: 2, targets: 1, mix: 1 },
    par: [3, 5],
    seed: 1000,
  },
  {
    id: 'vitral',
    world: 'lagoa',
    focus: 'filtro + prisma',
    spec: { src: 1, walls: 1, fp: 1, fInv: ['Y'], im: 2, targets: 2, mix: 1 },
    par: [3, 5],
    seed: 1100,
  },
  {
    id: 'divisor',
    world: 'lagoa',
    focus: 'o divisor deixa passar e reflete',
    spec: { src: 1, walls: 2, is: 1, im: 1, targets: 2 },
    par: [2, 4],
    seed: 1200,
  },
  {
    id: 'reflexos',
    world: 'lagoa',
    focus: 'divisores e espelhos',
    spec: { src: 1, walls: 2, ps: 1, is: 1, im: 2, targets: 3 },
    par: [4, 6],
    seed: 1300,
  },
  {
    id: 'nenufar',
    world: 'lagoa',
    focus: 'divisor + filtro',
    spec: { src: 1, walls: 2, is: 1, fInv: ['M'], im: 2, targets: 2, mix: 1 },
    par: [4, 6],
    seed: 1400,
  },
  {
    id: 'correnteza',
    world: 'lagoa',
    focus: 'duas fontes com divisores',
    spec: { src: 2, walls: 2, is: 2, im: 2, pm: 1, targets: 3, mix: 1 },
    par: [5, 7],
    seed: 1500,
  },
  {
    id: 'lagoa-espelhada',
    world: 'lagoa',
    focus: 'revisão da lagoa',
    spec: { src: 2, walls: 3, ps: 1, is: 1, fInv: ['C'], im: 2, pm: 1, targets: 3, mix: 1 },
    par: [5, 8],
    seed: 1600,
  },

  // Colina: crystals (avoid them) and doors (opened by lighting a target).
  {
    id: 'cristais',
    world: 'colina',
    focus: 'cristais: a luz não pode tocá-los',
    spec: { src: 1, walls: 1, is: 1, im: 2, crystals: 3, targets: 2 },
    par: [3, 5],
    seed: 1700,
  },
  {
    id: 'trilha-escura',
    world: 'colina',
    focus: 'cristais + prisma',
    spec: { src: 1, walls: 1, fp: 1, im: 3, crystals: 4, targets: 3, mix: 1 },
    par: [4, 6],
    seed: 1800,
  },
  {
    id: 'porta',
    world: 'colina',
    focus: 'porta: abre quando o alvo da cor dela acende',
    spec: { src: 2, targets: 2 },
    par: [2, 4],
    seed: 0,
    fixed: {
      grid: [
        '....v.....',
        '..........',
        '....P.....',
        '>....D....',
        '..........',
        '..........',
        '.......g.w',
      ],
      inv: { m: 2 },
      doors: { D: 'g' },
      solution: [
        [4, 6, 'x'],
        [9, 3, 'x'],
      ],
    },
  },
  {
    id: 'chave-de-cor',
    world: 'colina',
    focus: 'porta + prisma',
    spec: { src: 2, walls: 1, doors: 1, fp: 1, im: 2, pm: 1, targets: 3, mix: 1 },
    par: [4, 6],
    seed: 2000,
  },
  {
    id: 'duas-portas',
    world: 'colina',
    focus: 'portas encadeadas',
    spec: { src: 2, walls: 2, doors: 2, fp: 1, pm: 2, im: 3, targets: 3 },
    par: [5, 7],
    seed: 2100,
    count: 30,
  },
  {
    id: 'guarita',
    world: 'colina',
    focus: 'portas + cristais',
    spec: { src: 2, walls: 2, doors: 1, fp: 1, is: 1, pm: 2, im: 3, crystals: 3, targets: 3 },
    par: [6, 8],
    seed: 2200,
    count: 30,
  },
  {
    id: 'mirante',
    world: 'colina',
    focus: 'revisão da colina',
    spec: { src: 3, doors: 2, fp: 1, im: 3, pm: 2, crystals: 2, targets: 4, mix: 1 },
    par: [6, 9],
    seed: 2300,
    count: 20,
  },

  // Observatório: everything together, more pieces each time.
  {
    id: 'luneta',
    world: 'observatorio',
    focus: 'prisma + divisor + cristais',
    spec: { src: 2, walls: 3, ip: 1, is: 1, im: 3, pm: 2, crystals: 2, targets: 3, mix: 1 },
    par: [6, 9],
    seed: 2400,
    count: 20,
  },
  {
    id: 'constelacao',
    world: 'observatorio',
    focus: 'três fontes, filtro e porta',
    spec: { src: 3, doors: 1, ps: 1, is: 1, fInv: ['C'], im: 3, pm: 2, crystals: 3, targets: 4, mix: 1 },
    par: [7, 10],
    seed: 2500,
    count: 16,
  },
  {
    id: 'eclipse',
    world: 'observatorio',
    focus: 'duas portas e uma peça de sobra',
    spec: { src: 3, doors: 2, fp: 1, is: 1, im: 3, pm: 2, crystals: 3, targets: 4, mix: 1, decoy: ['m'] },
    par: [7, 11],
    seed: 2600,
    count: 16,
  },
  {
    id: 'relojoeiro',
    world: 'observatorio',
    focus: 'muitos espelhos para girar',
    spec: { src: 2, doors: 2, ip: 1, is: 2, im: 3, pm: 3, crystals: 4, targets: 4, mix: 1 },
    par: [8, 12],
    seed: 2700,
    count: 14,
  },
  {
    id: 'grande-mecanismo',
    world: 'observatorio',
    focus: 'tudo junto',
    spec: {
      src: 3,
      doors: 2,
      fp: 1,
      ps: 1,
      is: 1,
      fInv: ['M'],
      im: 3,
      pm: 3,
      crystals: 4,
      targets: 5,
      mix: 1,
    },
    par: [9, 13],
    seed: 2800,
    count: 12,
  },
  {
    id: 'orbita',
    world: 'observatorio',
    focus: 'dois prismas',
    spec: { src: 3, doors: 2, fp: 2, is: 2, im: 4, pm: 2, crystals: 4, targets: 5, mix: 1 },
    par: [10, 14],
    seed: 2900,
    count: 12,
  },
  {
    id: 'principia',
    world: 'observatorio',
    focus: 'final',
    spec: { src: 3, doors: 2, fp: 1, ip: 1, ps: 1, is: 2, im: 4, pm: 3, crystals: 5, targets: 5, mix: 1 },
    par: [11, 16],
    seed: 3000,
    count: 12,
  },
];
