import type * as cg from '../../types';

type Place = cg.Key | 'store';

type Stores = Record<cg.PlayerIndex, number>;

export interface Sowing {
  pieces: cg.PiecesDiff;
  storePieces: cg.Piece[];
  lift: boolean;
  captured: boolean;
}

// a1 to f1, then f2 to a2: the order stones go round the board, leaving out the stores
const pits: cg.Key[] = [
  ...(['a', 'b', 'c', 'd', 'e', 'f'] as const).map(file => `${file}1` as cg.Key),
  ...(['f', 'e', 'd', 'c', 'b', 'a'] as const).map(file => `${file}2` as cg.Key),
];

const owner = (pit: cg.Key): cg.PlayerIndex => (pit[1] === '1' ? 'p1' : 'p2');

const oppositePit = (pit: cg.Key): cg.Key => `${pit[0]}${pit[1] === '1' ? '2' : '1'}` as cg.Key;

export const stonesOf = (piece: cg.Piece | undefined): number =>
  piece ? Number(piece.role.split('-')[0].substring(1)) : 0;

const stonesIn = (pieces: cg.Pieces, pit: cg.Key): number => stonesOf(pieces.get(pit));

const stone = (count: number, playerIndex: cg.PlayerIndex): cg.Piece => ({
  role: `s${count}-piece` as cg.Role,
  playerIndex,
});

// the stones in each player's store are one piece, which is left out when the store is empty
const storesOf = (storePieces: cg.Piece[]): Stores => ({
  p1: stonesOf(storePieces.find(piece => piece.playerIndex === 'p1')),
  p2: stonesOf(storePieces.find(piece => piece.playerIndex === 'p2')),
});

const piecesOf = (stores: Stores): cg.Piece[] =>
  (['p1', 'p2'] as const).filter(player => stores[player] > 0).map(player => stone(stores[player], player));

// from the player's first pit round to their last, then their own store, then the opponent's pits
const sowingOrder = (player: cg.PlayerIndex): Place[] => [
  ...pits.filter(pit => owner(pit) === player),
  'store',
  ...pits.filter(pit => owner(pit) !== player),
];

// the FEN's two score fields are the stones in each player's store
export const readStores = (fen: cg.FEN): cg.Piece[] => {
  const fields = fen.split(' ');
  return piecesOf({ p1: Number(fields[1]) || 0, p2: Number(fields[2]) || 0 });
};

export function sow(pieces: cg.Pieces, storePieces: cg.Piece[], orig: cg.Key): Sowing | undefined {
  const player = owner(orig);
  const stones = stonesIn(pieces, orig);
  if (stones === 0) return undefined;

  const order = sowingOrder(player);
  const board = new Map(pits.map(pit => [pit, stonesIn(pieces, pit)]));
  const after = storesOf(storePieces);
  board.set(orig, 0);

  // the first stone goes back into the pit it was taken from, unless it is the only one
  const start = order.indexOf(orig) + (stones === 1 ? 1 : 0);
  let last: Place = orig;
  for (let i = 0; i < stones; i++) {
    last = order[(start + i) % order.length];
    if (last === 'store') after[player]++;
    else board.set(last, board.get(last)! + 1);
  }

  let captured = false;
  if (last !== 'store') {
    const landed = board.get(last)!;
    const opposite = board.get(oppositePit(last))!;
    if (owner(last) !== player && landed % 2 === 0) {
      after[player] += landed;
      board.set(last, 0);
      captured = true;
    } else if (owner(last) === player && landed === 1 && opposite > 0) {
      after[player] += landed + opposite;
      board.set(last, 0);
      board.set(oppositePit(last), 0);
      captured = true;
    }
  }

  // when a side is empty its owner takes every stone left on the other side, whoever sowed
  const stonesOn = (side: cg.PlayerIndex) =>
    pits.filter(pit => owner(pit) === side).reduce((sum, pit) => sum + board.get(pit)!, 0);
  const emptySide = (['p1', 'p2'] as const).find(side => stonesOn(side) === 0);
  if (emptySide) {
    after[emptySide] += stonesOn(emptySide === 'p1' ? 'p2' : 'p1');
    for (const pit of pits) board.set(pit, 0);
  }

  const diff: cg.PiecesDiff = new Map();
  for (const [pit, count] of board) diff.set(pit, count === 0 ? undefined : stone(count, owner(pit)));

  return { pieces: diff, storePieces: piecesOf(after), lift: last === 'store', captured };
}
