import { describe, expect, it } from '@jest/globals';
import { read, write } from '../../fen.js';
import type * as cg from '../../types.js';
import { readStores, sow } from './sow.js';

// The cases from strategygames' MangalaVariantTest: the position after one action, without the turn
const bd: cg.BoardDimensions = { width: 6, height: 2 };

const play = (fen: cg.FEN, orig: cg.Key): string => {
  const pieces = read(fen, bd, 'mangala');
  const sowing = sow(pieces, readStores(fen), orig)!;
  for (const [key, piece] of sowing.pieces) {
    if (piece) pieces.set(key, piece);
    else pieces.delete(key);
  }
  // fen.write leaves a comma after a rank that ends in empty pits
  const board = write(pieces, bd, 'mangala').replace(/,(?=\/|$)/g, '');
  const store = (player: cg.PlayerIndex) =>
    sowing.storePieces.find(piece => piece.playerIndex === player)?.role.match(/\d+/)![0] ?? '0';
  return `${board} ${store('p1')} ${store('p2')}`;
};

const isLift = (fen: cg.FEN, orig: cg.Key): boolean => sow(read(fen, bd, 'mangala'), readStores(fen), orig)!.lift;

const start = '4S,4S,4S,4S,4S,4S/4S,4S,4S,4S,4S,4S 0 0 S 1';

describe('mangala sowing', () => {
  it('sows each opening action', () => {
    expect(play(start, 'a1')).toBe('4S,4S,4S,4S,4S,4S/1S,5S,5S,5S,4S,4S 0 0');
    expect(play(start, 'c1')).toBe('4S,4S,4S,4S,4S,4S/4S,4S,1S,5S,5S,5S 0 0');
    expect(play(start, 'e1')).toBe('4S,4S,4S,4S,4S,5S/4S,4S,4S,4S,1S,5S 1 0');
    expect(play(start, 'f1')).toBe('4S,4S,4S,4S,5S,5S/4S,4S,4S,4S,4S,1S 1 0');
  });

  it('lifts when the last stone lands in the store', () => {
    expect(play(start, 'd1')).toBe('4S,4S,4S,4S,4S,4S/4S,4S,4S,1S,5S,5S 1 0');
    expect(isLift(start, 'd1')).toBe(true);
    expect(isLift(start, 'c1')).toBe(false);
  });

  it('moves a single stone to the next place', () => {
    expect(play('4S,4S,4S,4S,4S,4S/1S,4S,4S,4S,4S,3S 2 2 S 1', 'a1')).toBe('4S,4S,4S,4S,4S,4S/1,5S,4S,4S,4S,3S 2 2');
    expect(play('4S,4S,4S,4S,4S,4S/4S,4S,4S,4S,4S,1S 3 0 S 1', 'f1')).toBe('4S,4S,4S,4S,4S,4S/4S,4S,4S,4S,4S,1 4 0');
    expect(isLift('4S,4S,4S,4S,4S,4S/4S,4S,4S,4S,4S,1S 3 0 S 1', 'f1')).toBe(true);
  });

  it('passes through the mover store and skips the opponent store', () => {
    expect(play('2S,2S,2S,2S,2S,2S/4S,4S,4S,4S,4S,9S 4 3 S 1', 'f1')).toBe('3S,3S,3S,3S,3S,3S/5S,4S,4S,4S,4S,1S 5 3');
  });

  it('captures an opponent pit made even, and not one made odd', () => {
    expect(play('4S,4S,4S,4S,4S,1S/4S,4S,4S,4S,4S,3S 2 2 S 1', 'f1')).toBe('4S,4S,4S,4S,4S,1/4S,4S,4S,4S,4S,1S 5 2');
    expect(play('4S,4S,4S,4S,4S,2S/4S,4S,4S,4S,4S,3S 2 1 S 1', 'f1')).toBe('4S,4S,4S,4S,4S,3S/4S,4S,4S,4S,4S,1S 3 1');
  });

  it('captures both pits when the last stone lands in an empty own pit opposite stones', () => {
    expect(play('4S,4S,4S,4S,4S,4S/1S,1,4S,4S,4S,4S 4 3 S 1', 'a1')).toBe('4S,1,4S,4S,4S,4S/2,4S,4S,4S,4S 9 3');
    expect(play('4S,3S,4S,4S,4S,4S/2S,1,4S,4S,4S,4S 4 3 S 1', 'a1')).toBe('4S,1,4S,4S,4S,4S/1S,1,4S,4S,4S,4S 8 3');
    expect(play('4S,1,4S,4S,4S,4S/2S,1,4S,4S,4S,4S 5 5 S 1', 'a1')).toBe('4S,1,4S,4S,4S,4S/1S,1S,4S,4S,4S,4S 5 5');
  });

  it('gives the stones left to the owner of the side that is empty', () => {
    expect(play('2S,2S,2S,2S,2S,2S/5,1S 20 15 S 1', 'f1')).toBe('6/6 33 15');
    expect(play('5,1S/3S,4,3S 20 21 S 1', 'f1')).toBe('6/6 23 25');
  });

  it('sows for p2 from f2 towards a2, then into its own store', () => {
    expect(play('4S,4S,4S,4S,4S,4S/4S,4S,1S,5S,5S,5S 0 0 N 1', 'b2')).toBe('5S,1S,4S,4S,4S,4S/5S,4S,1S,5S,5S,5S 0 1');
  });
});
