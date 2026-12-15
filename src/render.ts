import { State } from './state';
import { key2pos, createEl, translateRel, translateAbs, calculatePlayerEmptyAreas } from './util';
import { p1Pov } from './board';
import { AnimCurrent, AnimVectors, AnimVector, AnimFadings } from './anim';
import { DragCurrent } from './drag';
import * as cg from './types';
import * as T from './transformations';
import { stonesOf } from './variants/mangala/sow';

export type PieceName = string; // `$playerIndex $role`
export type SquareClasses = Map<cg.Key, string>;

// ported from https://github.com/veloce/lichobile/blob/master/src/js/chessground/view.js
// in case of bugs, blame @veloce
export function render(s: State): void {
  const orientation = s.orientation,
    asP1: boolean = p1Pov(s),
    posToTranslate = s.dom.relative
      ? s.posToTranslateRelative
      : s.posToTranslateAbsolute(s.dom.bounds(), s.dimensions, s.variant),
    translate = s.dom.relative ? translateRel : translateAbs,
    boardEl: HTMLElement = s.dom.elements.board,
    pieces: cg.Pieces = s.pieces,
    pocketPieces: cg.Piece[] = s.pocketPieces,
    storePieces: cg.Piece[] = s.storePieces,
    curAnim: AnimCurrent | undefined = s.animation.current,
    anims: AnimVectors = curAnim ? curAnim.plan.anims : new Map(),
    fadings: AnimFadings = curAnim ? curAnim.plan.fadings : new Map(),
    curDrag: DragCurrent | undefined = s.draggable.current,
    squares: SquareClasses = computeSquareClasses(s),
    samePieces: Set<cg.Key> = new Set(),
    sameSquares: Set<cg.Key> = new Set(),
    movedPieces: Map<PieceName, cg.PieceNode[]> = new Map(),
    movedSquares: Map<string, cg.SquareNode[]> = new Map(); // by class name

  let k: cg.Key,
    el: cg.PieceNode | cg.SquareNode | undefined,
    pieceAtKey: cg.Piece | undefined,
    elPieceName: PieceName,
    anim: AnimVector | undefined,
    fading: cg.Piece | undefined,
    pMvdset: cg.PieceNode[] | undefined,
    pMvd: cg.PieceNode | undefined,
    sMvdset: cg.SquareNode[] | undefined,
    sMvd: cg.SquareNode | undefined;

  // walk over all board dom elements, apply animations and flag moved pieces
  el = boardEl.firstChild as cg.PieceNode | cg.SquareNode | undefined;
  while (el) {
    k = el.cgKey;
    // store pieces are drawn afresh below, so the old ones are removed rather than kept or reused
    if (isPieceNode(el) && el.classList.contains('store')) appendValue(movedPieces, 'store', el);
    else if (isPieceNode(el)) {
      pieceAtKey = pieces.get(k);
      anim = anims.get(k);
      fading = fadings.get(k);
      elPieceName = el.cgPiece;
      // if piece not being dragged anymore, remove dragging style
      if (el.cgDragging && (!curDrag || curDrag.orig !== k)) {
        el.classList.remove('dragging');
        translate(el, posToTranslate(key2pos(k), orientation, s.dimensions, s.variant));
        el.cgDragging = false;
      }
      // remove fading class if it still remains
      if (!fading && el.cgFading) {
        el.cgFading = false;
        el.classList.remove('fading');
      }
      // there is now a piece at this dom key
      if (pieceAtKey) {
        // continue animation if already animating and same piece
        // (otherwise it could animate a captured piece)
        if (
          anim &&
          el.cgAnimating &&
          elPieceName === pieceNameOf(pieceAtKey, s.myPlayerIndex, s.orientation, s.variant, k)
        ) {
          const pos = key2pos(k);
          pos[0] += anim[2];
          pos[1] += anim[3];
          el.classList.add('anim');
          translate(el, posToTranslate(pos, orientation, s.dimensions, s.variant));
        } else if (el.cgAnimating) {
          el.cgAnimating = false;
          el.classList.remove('anim');
          translate(el, posToTranslate(key2pos(k), orientation, s.dimensions, s.variant));
          if (s.addPieceZIndex) el.style.zIndex = posZIndex(key2pos(k), orientation, asP1, s.dimensions);
        }
        // same piece: flag as same
        if (
          elPieceName === pieceNameOf(pieceAtKey, s.myPlayerIndex, s.orientation, s.variant, k) &&
          (!fading || !el.cgFading)
        ) {
          samePieces.add(k);
        }
        // different piece: flag as moved unless it is a fading piece
        else {
          if (fading && elPieceName === pieceNameOf(fading, s.myPlayerIndex, s.orientation, s.variant, k)) {
            el.classList.add('fading');
            el.cgFading = true;
          } else {
            appendValue(movedPieces, elPieceName, el);
          }
        }
      }
      // no piece: flag as moved
      else {
        appendValue(movedPieces, elPieceName, el);
      }
    } else if (isSquareNode(el)) {
      const cn = el.className;
      if (squares.get(k) === cn) sameSquares.add(k);
      else if (movedSquares.has(cn)) appendValue(movedSquares, cn, el);
      else movedSquares.set(cn, [el]);
    }
    el = el.nextSibling as cg.PieceNode | cg.SquareNode | undefined;
  }

  // walk over all squares in current set, apply dom changes to moved squares
  // or append new squares
  for (const [sk, className] of squares) {
    if (!sameSquares.has(sk)) {
      sMvdset = movedSquares.get(className);
      sMvd = sMvdset && sMvdset.pop();
      const translation = posToTranslate(key2pos(sk), orientation, s.dimensions, s.variant);
      if (sMvd) {
        sMvd.cgKey = sk;
        translate(sMvd, translation);
      } else {
        const squareNode = createEl('square', className) as cg.SquareNode;
        squareNode.cgKey = sk;
        translate(squareNode, translation);
        boardEl.insertBefore(squareNode, boardEl.firstChild);
      }
    }
  }

  // walk over all pieces in current set, apply dom changes to moved pieces
  // or append new pieces
  for (const [k, p] of pieces) {
    anim = anims.get(k);
    if (!samePieces.has(k)) {
      pMvdset = movedPieces.get(pieceNameOf(p, s.myPlayerIndex, s.orientation, s.variant, k));
      pMvd = pMvdset && pMvdset.pop();
      // a same piece was moved
      if (pMvd) {
        // apply dom changes
        pMvd.cgKey = k;
        if (pMvd.cgFading) {
          pMvd.classList.remove('fading');
          pMvd.cgFading = false;
        }
        const pos = key2pos(k);
        if (s.addPieceZIndex) pMvd.style.zIndex = posZIndex(pos, orientation, asP1, s.dimensions);
        if (anim) {
          pMvd.cgAnimating = true;
          pMvd.classList.add('anim');
          pos[0] += anim[2];
          pos[1] += anim[3];
        }
        translate(pMvd, posToTranslate(pos, orientation, s.dimensions, s.variant));
      }
      // no piece in moved obj: insert the new piece
      // assumes the new piece is not being dragged
      else {
        const pieceName = pieceNameOf(p, s.myPlayerIndex, s.orientation, s.variant, k),
          pieceNode = createEl('piece', pieceName) as cg.PieceNode,
          pos = key2pos(k);

        pieceNode.cgPiece = pieceName;
        pieceNode.cgKey = k;
        if (anim) {
          pieceNode.cgAnimating = true;
          pos[0] += anim[2];
          pos[1] += anim[3];
        }
        translate(pieceNode, posToTranslate(pos, orientation, s.dimensions, s.variant));

        if (s.addPieceZIndex) pieceNode.style.zIndex = posZIndex(pos, orientation, asP1, s.dimensions);

        boardEl.appendChild(pieceNode);
      }
    }
  }

  // walk over all pocketPieces and set nodes
  for (const p of pocketPieces) {
    const classSpecificKey = p.playerIndex === 'p1' ? 'a1' : 'a2';
    const pieceName = pieceNameOf(p, s.myPlayerIndex, s.orientation, s.variant, classSpecificKey as cg.Key),
      pieceNode = createEl('piece', 'pocket ' + pieceName) as cg.PieceNode;

    pieceNode.cgPiece = pieceName;
    pieceNode.cgKey = s.orientation === 'p1' ? 'a2' : 'a1'; // always have 0 transform (top left corner)

    boardEl.appendChild(pieceNode);
  }

  // walk over all storePieces and set nodes: their place past the end of the board is set by css
  for (const p of storePieces) {
    const pieceName = pieceNameOf(p, s.myPlayerIndex, s.orientation, s.variant, 'a1'),
      pieceNode = createEl('piece', 'store ' + pieceName) as cg.PieceNode;

    pieceNode.cgPiece = pieceName;
    pieceNode.dataset.count = String(stonesOf(p));
    pieceNode.cgKey = 'a1';

    boardEl.appendChild(pieceNode);
  }

  // remove any element that remains in the moved sets
  for (const nodes of movedPieces.values()) removeNodes(s, nodes);
  for (const nodes of movedSquares.values()) removeNodes(s, nodes);
}

export function updateBounds(s: State): void {
  if (s.dom.relative) return;
  const orientation = s.orientation,
    posToTranslate = s.posToTranslateAbsolute(s.dom.bounds(), s.dimensions, s.variant);
  let el = s.dom.elements.board.firstChild as cg.PieceNode | cg.SquareNode | undefined;
  while (el) {
    // a store piece is not on a square: css places it past the end of the board
    const isStorePiece = isPieceNode(el) && el.classList.contains('store');
    if ((isPieceNode(el) && !el.cgAnimating && !isStorePiece) || isSquareNode(el)) {
      translateAbs(el, posToTranslate(s.key2pos(el.cgKey), orientation));
    }
    el = el.nextSibling as cg.PieceNode | cg.SquareNode | undefined;
  }
}

export function isPieceNode(el: cg.PieceNode | cg.SquareNode): el is cg.PieceNode {
  return el.tagName === 'PIECE';
}
export function isSquareNode(el: cg.PieceNode | cg.SquareNode): el is cg.SquareNode {
  return el.tagName === 'SQUARE';
}

export function removeNodes(s: State, nodes: HTMLElement[]): void {
  for (const node of nodes) s.dom.elements.board.removeChild(node);
}

export function posZIndex(pos: cg.Pos, orientation: cg.Orientation, asP1: boolean, bd: cg.BoardDimensions): string {
  pos = T.mapToP1[orientation](pos, bd);
  let z = 2 + (pos[1] - 1) * bd.height + (bd.width - pos[0]);
  if (asP1) z = 67 - z;
  return z + '';
}

function pieceNameOf(
  piece: cg.Piece,
  myPlayerIndex: cg.PlayerIndex,
  orientation: cg.Orientation,
  variant: cg.Variant,
  k: cg.Key,
): string {
  const promoted = piece.promoted ? 'promoted ' : '';
  const side =
    (piece.playerIndex === myPlayerIndex && orientation === myPlayerIndex) ||
    (piece.playerIndex !== myPlayerIndex && orientation !== myPlayerIndex)
      ? 'ally'
      : 'enemy';
  const posClass =
    variant === 'backgammon' || variant === 'hyper' || variant === 'nackgammon'
      ? backgammonPosClass(k, orientation)
      : '';
  return `${piece.playerIndex} ${promoted}${piece.role} ${side}${posClass}`;
}

function backgammonPosClass(k: cg.Key, orientation: cg.Orientation): string {
  const pos = key2pos(k);
  const leftOrRight = pos[0] <= 6 ? 'left' : 'right';
  const topOrBottom = orientation === 'p1' ? (pos[1] <= 1 ? 'bottom' : 'top') : pos[1] <= 1 ? 'top' : 'bottom';
  return ` ${topOrBottom} ${leftOrRight}`;
}

function computeSquareClasses(s: State): SquareClasses {
  const squares: SquareClasses = new Map();
  if (s.lastMove && s.highlight.lastMove) {
    let first = true;
    for (const k of s.lastMove) {
      if (k !== 'a0') {
        if (first) {
          addSquare(squares, k, 'last-move from' + variantSpecificHighlightClass(s, k));
          first = false;
        } else {
          addSquare(squares, k, 'last-move to' + variantSpecificHighlightClass(s, k));
        }
      } else {
        first = false;
      }
    }
  }
  if (s.check && s.highlight.check) addSquare(squares, s.check, 'check');
  if (s.selectOnly) {
    for (const key of s.selectedPieces.keys()) {
      addSquare(squares, key, 'selected');
    }
    //area highlight for go games
    if (cg.goVariants.includes(s.variant)) {
      const areas = calculatePlayerEmptyAreas(s.pieces, s.dimensions, s.selectedPieces);
      for (const [s, p] of areas) {
        addSquare(squares, s, 'area ' + p);
      }
    }
  }
  if (s.selected) {
    addSquare(squares, s.selected, 'selected' + variantSpecificHighlightClass(s, s.selected));
    if (s.movable.showDests) {
      const dests = s.movable.dests?.get(s.selected);
      if (dests)
        for (const k of dests) {
          addSquare(squares, k, 'move-dest' + (s.pieces.has(k) ? ' oc' : '') + variantSpecificHighlightClass(s, k));
        }
      const pDests = s.premovable.dests;
      if (pDests)
        for (const k of pDests) {
          addSquare(squares, k, 'premove-dest' + (s.pieces.has(k) ? ' oc' : '') + variantSpecificHighlightClass(s, k));
        }
    }
  } else if (s.dropmode.active || s.draggable.current?.orig === 'a0') {
    const piece = s.dropmode.active ? s.dropmode.piece : s.draggable.current?.piece;

    if (piece) {
      // TODO: there was a function called isPredroppable that was used in drag.ts or drop.ts or both.
      //       Maybe use the same here to decide what to render instead of potentially making it possible both
      //       kinds of highlighting to happen if something was not cleared up in the state.
      //       In other place (pocket.ts) this condition is used ot decide similar question: ctrl.myplayerIndex === ctrl.turnPlayerIndex
      if (s.dropmode.showDropDests) {
        const dests = s.dropmode.dropDests?.get(piece.role);
        if (dests)
          for (const k of dests) {
            addSquare(squares, k, 'move-dest');
          }
      }
      if (s.predroppable.showDropDests) {
        const pDests = s.predroppable.dropDests;
        if (pDests)
          for (const k of pDests) {
            addSquare(squares, k, 'premove-dest' + (s.pieces.has(k) ? ' oc' : ''));
          }
      }
    }
  }
  const premove = s.premovable.current;
  if (premove) for (const k of premove) addSquare(squares, k, 'current-premove' + variantSpecificHighlightClass(s, k));
  else if (s.predroppable.current)
    addSquare(
      squares,
      s.predroppable.current.key,
      'current-premove' + variantSpecificHighlightClass(s, s.predroppable.current.key),
    );

  const o = s.exploding;
  if (o) for (const k of o.keys) addSquare(squares, k, 'exploding' + o.stage);

  return squares;
}

function addSquare(squares: SquareClasses, key: cg.Key, klass: string): void {
  const classes = squares.get(key);
  if (classes) squares.set(key, `${classes} ${klass}`);
  else squares.set(key, klass);
}

export function appendValue<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  const arr = map.get(key);
  if (arr) arr.push(value);
  else map.set(key, [value]);
}

function variantSpecificHighlightClass(s: State, k: cg.Key): string {
  const { orientation, turnPlayerIndex } = s;
  switch (s.variant) {
    case 'togyzkumalak':
    case 'bestemshe':
      return k[1] === '1' ? ' p1' : ' p2';
    case 'nackgammon':
    case 'hyper':
    case 'backgammon':
      return backgammonPosClass(k, orientation);
    case 'go9x9':
    case 'go13x13':
    case 'go19x19':
      return turnPlayerIndex === 'p1' ? ' p2' : ' p1';
    case 'entropy':
      return s.pieces.has(k) ? ' counter' : '';
    case 'gomoku':
    case 'pente':
    case 'renju': {
      // a stone's seat changes with a swap, so the marker follows the colour of the stone itself
      const role = s.pieces.get(k)?.role;
      return role === 'w-piece' ? ' white-stone' : role ? ' black-stone' : '';
    }
    default:
      return '';
  }
}
