export type Variant =
  | 'chess'
  | 'standard'
  | 'fromPosition'
  | 'crazyhouse'
  | 'chess960'
  | 'kingOfTheHill'
  | 'threeCheck'
  | 'fiveCheck'
  | 'antichess'
  | 'atomic'
  | 'horde'
  | 'racingKings'
  | 'noCastling'
  | 'monster'
  | 'linesOfAction'
  | 'scrambledEggs'
  | 'dameo'
  | 'makruk'
  | 'cambodian'
  | 'sittuyin'
  | 'placement'
  | 'shogi'
  | 'minishogi'
  | 'kyotoshogi'
  | 'dobutsu'
  | 'gorogoro'
  | 'torishogi'
  | 'xiangqi'
  | 'minixiangqi'
  | 'capablanca'
  | 'seirawan'
  | 'capahouse'
  | 'shouse'
  | 'grand'
  | 'grandhouse'
  | 'gothic'
  | 'gothhouse'
  | 'shako'
  | 'shogun'
  | 'janggi'
  | 'makpong'
  | 'orda'
  | 'synochess'
  | 'manchu'
  | 'musketeer'
  | 'hoppelpoppel'
  | 'shinobi'
  | 'empire'
  | 'ordamirror'
  | 'flipello'
  | 'flipello10'
  | 'antiflipello'
  | 'octagonflipello'
  | 'amazons'
  | 'oware'
  | 'togyzkumalak'
  | 'bestemshe'
  | 'mangala'
  | 'go9x9'
  | 'go13x13'
  | 'go19x19'
  | 'backgammon'
  | 'hyper'
  | 'nackgammon'
  | 'breakthroughtroyka'
  | 'minibreakthroughtroyka'
  | 'abalone'
  | 'grandabalone'
  | 'entropy'
  | 'gomoku'
  | 'pente'
  | 'renju'
  | 'yonkoma10x10'
  | 'yonkoma12x12'
  | undefined;
export type PlayerIndex = (typeof playerIndexs)[number];
export type Letter = (typeof letters)[number];
export type StoneCount = (typeof stoneCounts)[number];
export type Role = `${Letter}-piece` | `p${Letter}-piece` | `s${StoneCount}-piece`;
export type File = (typeof files)[number];
export type Rank = (typeof ranks19)[number];
export type Key = 'a0' | `${File}${Rank}`;
export type FEN = string;
export type Pos = [number, number];
export interface Piece {
  role: Role;
  playerIndex: PlayerIndex;
  promoted?: boolean;
}
export interface Drop {
  role: Role;
  key: Key;
}
export type Pieces = Map<Key, Piece>;
export type PiecesDiff = Map<Key, Piece | undefined>;

export type KeyPair = [Key, Key];

export type NumberPair = [number, number];

export type NumberQuad = [number, number, number, number];

export type Orientation = (typeof orientations)[number];
export type TransformToP1 = (_: Pos, bt: BoardDimensions) => Pos;
export type TranslateBase = (pos: Pos, xFactor: number, yFactor: number, bt: BoardDimensions) => NumberPair;

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export type Dests = Map<Key, Key[]>;

export type DropDests = Map<Role, Key[]>;

export interface Elements {
  board: HTMLElement;
  container: HTMLElement;
  ghost?: HTMLElement;
  svg?: SVGElement;
  customSvg?: SVGElement;
  patterns?: SVGElement;
}

// when to annotate the board with the patterns that make up the score (entropy)
export type ShowPatterns = 'never' | 'full' | 'always';
export interface Dom {
  elements: Elements;
  bounds: Memo<ClientRect>;
  redraw: () => void;
  redrawNow: (skipSvg?: boolean) => void;
  unbind?: Unbind;
  destroyed?: boolean;
  relative?: boolean; // don't compute bounds, use relative % to place pieces
}
export interface Exploding {
  stage: number;
  keys: readonly Key[];
}

export interface MoveMetadata {
  premove: boolean;
  ctrlKey?: boolean;
  holdTime?: number;
  captured?: Piece;
  predrop?: boolean;
}
export interface SetPremoveMetadata {
  ctrlKey?: boolean;
}

export type WindowEvent = 'onscroll' | 'onresize';

export type MouchEvent = Event & Partial<MouseEvent & TouchEvent>;

export interface KeyedNode extends HTMLElement {
  cgKey: Key;
}
export interface PieceNode extends KeyedNode {
  tagName: 'PIECE';
  cgPiece: string;
  cgAnimating?: boolean;
  cgFading?: boolean;
  cgDragging?: boolean;
}
export interface SquareNode extends KeyedNode {
  tagName: 'SQUARE';
}

export interface Memo<A> {
  (): A;
  clear: () => void;
}

export interface Timer {
  start: () => void;
  cancel: () => void;
  stop: () => number;
}

export type Redraw = () => void;
export type Unbind = () => void;
export type Milliseconds = number;
export type KHz = number;

// where the player is sat on the board with p1 at the bottom (or for backgammon p2 has the board flipped vertically from p1 - p1vflip)
export const orientations = ['p1', 'p2', 'left', 'right', 'p1vflip'] as const;
export const playerIndexs = ['p1', 'p2'] as const;
export const files = [
  'a',
  'b',
  'c',
  'd',
  'e',
  'f',
  'g',
  'h',
  'i',
  'j',
  'k',
  'l',
  'm',
  'n',
  'o',
  'p',
  'q',
  'r',
  's',
] as const;
export const ranks = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ':'] as const;
export const ranks10 = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'] as const;
export const ranks19 = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12',
  '13',
  '14',
  '15',
  '16',
  '17',
  '18',
  '19',
] as const;
export const letters = [
  'a',
  'b',
  'c',
  'd',
  'e',
  'f',
  'g',
  'h',
  'i',
  'j',
  'k',
  'l',
  'm',
  'n',
  'o',
  'p',
  'q',
  'r',
  's',
  't',
  'u',
  'v',
  'w',
  'x',
  'y',
  'z',
] as const;
export const stoneCounts = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12',
  '13',
  '14',
  '15',
  '16',
  '17',
  '18',
  '19',
  '20',
  '21',
  '22',
  '23',
  '24',
  '25',
  '26',
  '27',
  '28',
  '29',
  '30',
  '31',
  '32',
  '33',
  '34',
  '35',
  '36',
  '37',
  '38',
  '39',
  '40',
  '41',
  '42',
  '43',
  '44',
  '45',
  '46',
  '47',
  '48',
] as const;

export interface BoardDimensions {
  width: number;
  height: number;
}

export const enum Notation {
  DEFAULT,
  SAN,
  LAN,
  SHOGI_HOSKING,
  SHOGI_HODGES,
  SHOGI_HODGES_NUMBER,
  JANGGI,
  XIANGQI_WXF,
}

export interface SimpleGoScores {
  p1: number;
  p2: number;
}

export interface DoublingCube {
  owner: PlayerIndex | 'both';
  value: number;
}

export type CubeAction = 'offer' | 'accept' | 'reject';

export type Button = 'undo' | 'double' | 'roll' | 'take' | 'drop' | 'autoroll';

export interface Dice {
  value: number;
  isAvailable: boolean;
}

export interface BackgammonScores {
  p1: number;
  p2: number;
}

export interface MultiPointState {
  target: number;
  p1: number;
  p2: number;
}

export const chessVariants: Variant[] = [
  'chess',
  'standard',
  'fromPosition',
  'crazyhouse',
  'chess960',
  'kingOfTheHill',
  'threeCheck',
  'fiveCheck',
  'antichess',
  'atomic',
  'horde',
  'racingKings',
  'noCastling',
  'monster',
];
export const shogiVariants: Variant[] = ['shogi', 'minishogi', 'kyotoshogi', 'dobutsu', 'gorogoro', 'torishogi'];
export const xiangqiVariants: Variant[] = ['xiangqi', 'minixiangqi', 'manchu', 'janggi'];
export const goVariants: Variant[] = ['go9x9', 'go13x13', 'go19x19'];
export const abaloneVariants: Variant[] = ['abalone', 'grandabalone'];
export const fiveInARowVariants: Variant[] = ['gomoku', 'pente', 'renju'];
export const chessSnapArrowVariants: Variant[] = [...chessVariants, ...shogiVariants, ...xiangqiVariants];

export enum Coords {
  // add "const" if you do not want to expose the enum at runtime
  Hidden = 0,
  Inside = 1,
  Outside = 2,
}
