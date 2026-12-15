import * as fen from './fen';
import { AnimCurrent } from './anim';
import { baseMove, getKeyAtDomPos, getSnappedKeyAtDomPos } from './board';
import { DragCurrent, processDrag } from './drag';
import { premove } from './premove';
import { render } from './render';
import { key2pos, posToTranslateAbs, posToTranslateRel, pos2key, timer } from './util';
import { pos2px, circleWidth, circleRadius, roleToSvgName } from './svg';
import * as cg from './types';
import type { DrawShapePiece, Drawable } from './draw';

export interface HeadlessState {
  pieces: cg.Pieces;
  pocketPieces: cg.Piece[]; // only currently used for backgammon as pockets are displayed on the board
  storePieces: cg.Piece[]; // the stones in each player's store, drawn past the ends of the board (mangala)
  orientation: cg.Orientation; // board orientation. p1 | p2 | left | right | p1vflip
  myPlayerIndex: cg.PlayerIndex; // to determine piece is ally or enemy
  startPlayerIndex: cg.PlayerIndex; //starting playerIndex
  turnPlayerIndex: cg.PlayerIndex; // turn to play. p1 | p2
  check?: cg.Key; // square currently in check "a2"
  lastMove?: cg.Key[]; // squares part of the last move ["c3"; "c4"]
  selected?: cg.Key; // square currently selected "a1"
  selectedPieces: cg.Pieces; // selected pieces when using selectOnly mode
  simpleGoScores?: cg.SimpleGoScores; // score for each player in go game (area + pieces)
  coordinates: cg.Coords; // include coords attributes
  boardScores: boolean; //include board-scores attributes
  showPatterns: cg.ShowPatterns; // annotate the scoring patterns on the board (entropy)
  dice: cg.Dice[]; // dice to display on the board
  doublingCube?: cg.DoublingCube; // doubling cube to display on the board (backgammon)
  cubeActions?: cg.CubeAction[]; // actions to display on the doubling cube related options (backgammon)
  canUndo: boolean; // can user undo their last action (backgammon)
  showUndoButton: boolean; // render the undo button (backgammon)
  autoRoll?: boolean; // automatically roll the dice even if allowed to double (backgammon)
  gameButtonsActive: boolean; // can user process game buttons (e.g. swap dice, undo)
  multiPointState?: cg.MultiPointState; // state of the multi-point game (e.g.  backgammon)
  autoCastle: boolean; // immediately complete the castle by moving the rook after king move
  viewOnly: boolean; // don't bind events: the user will never be able to move pieces around
  selectOnly: boolean; // only allow user to select squares/pieces (multiple selection allowed)
  disableContextMenu: boolean; // because who needs a context menu on a chessboard
  resizable: boolean; // listens to chessground.resize on document.body to clear bounds cache
  addPieceZIndex: boolean; // adds z-index values to pieces (for 3D)
  pieceKey: boolean; // add a data-key attribute to piece elements
  highlight: {
    lastMove: boolean; // add last-move class to squares
    check: boolean; // add check class to squares
  };
  animation: {
    enabled: boolean;
    duration: number;
    current?: AnimCurrent;
  };
  movable: {
    free: boolean; // all moves are valid - board editor
    playerIndex?: cg.PlayerIndex | 'both'; // playerIndex that can move. p1 | p2 | both
    dests?: cg.Dests; // valid moves. {"a2" ["a3" "a4"] "b1" ["a3" "c3"]}
    captLen?: number;
    showDests: boolean; // whether to add the move-dest class on squares
    events: {
      after?: (orig: cg.Key, dest: cg.Key, metadata: cg.MoveMetadata) => void; // called after the move has been played
      afterNewPiece?: (role: cg.Role, key: cg.Key, metadata: cg.MoveMetadata) => void; // called after a new piece is dropped on the board
    };
    rookCastle: boolean; // castle by moving the king to the rook
  };
  liftable: {
    liftDests?: cg.Key[]; // squares to remove a role/stone from
    events: {
      after?: (dest: cg.Key) => void; //called after a lift have been played
    };
  };
  premovable: {
    enabled: boolean; // allow premoves for playerIndex that can not move
    showDests: boolean; // whether to add the premove-dest class on squares
    castle: boolean; // whether to allow king castle premoves
    dests?: cg.Key[]; // premove destinations for the current selection
    current?: cg.KeyPair; // keys of the current saved premove ["e2" "e4"]
    events: {
      set?: (orig: cg.Key, dest: cg.Key, metadata?: cg.SetPremoveMetadata) => void; // called after the premove has been set
      unset?: () => void; // called after the premove has been unset
    };
  };
  predroppable: {
    enabled: boolean; // allow predrops for playerIndex that can not move
    showDropDests: boolean; // whether to add the premove-dest css class on dest squares. Maybe an overkill to have this showDest and showDrop dests in each and every place, but could make sense one day
    dropDests?: cg.Key[]; // premove destinations for the currently "selected" piece for pre-dropping. Both in case of drag-drop or click-drop
    current?: {
      // current saved predrop {role: 'knight'; key: 'e4'}.
      // The story here is a bit messy so deserves some comments:
      // Note that this only stores an actually performed predrop (thus key is non-null). If just a piece is selected for dropping during
      // opponent's turn, but not yet dropped, then it is stored in "dropmode.piece" instead. Still its possible destinations
      // (for the purpose of highlighting), when calculated, are still stored here in
      // this "predroppable.dropDests and not in dropmode.dropDests - even if the piece is there, its dests are here
      // Similarly when dragging of a pocket pieces starts while it is opponents turn, but has not yet been placed on the board (as an actual predrop)
      // the piece that is being dragged is stored in "draggable".
      role: cg.Role;
      key: cg.Key;
    };
    events: {
      set?: (role: cg.Role, key: cg.Key) => void; // called after the predrop has been set
      unset?: () => void; // called after the predrop has been unset
    };
  };
  draggable: {
    enabled: boolean; // allow moves & premoves to use drag'n drop
    distance: number; // minimum distance to initiate a drag; in pixels
    autoDistance: boolean; // lets chessground set distance to zero when user drags pieces
    centerPiece: boolean; // center the piece on cursor at drag start
    showGhost: boolean; // show ghost of piece being dragged
    deleteOnDropOff: boolean; // delete a piece when it is dropped off the board
    current?: DragCurrent;
  };
  dropmode: {
    // used for pocket pieces drops.
    active: boolean;
    showDropDests: boolean;
    piece?: cg.Piece;
    dropDests?: cg.DropDests; // Both in case of click-drop and drag-drop from pocket it stores the possible dests from highlighting (TODO:which is not great to use this for both cases imho)
    events?: { cancel?: () => void };
  };
  selectable: {
    // disable to enforce dragging over click-click move
    enabled: boolean;
  };
  stats: {
    // was last piece dragged or clicked?
    // needs default to false for touch
    dragged: boolean;
    ctrlKey?: boolean;
  };
  events: {
    change?: () => void; // called after the situation changes on the board
    // move is called after a piece has been moved.
    // capturedPiece is undefined or like {playerIndex: 'p1'; 'role': 'queen'}
    move?: (orig: cg.Key, dest: cg.Key, capturedPiece?: cg.Piece) => void;
    dropNewPiece?: (piece: cg.Piece, key: cg.Key, captured?: cg.Piece) => void;
    select?: (key: cg.Key) => void; // called when a square is selected
    insert?: (elements: cg.Elements) => void; // when the board DOM has been (re)inserted
    selectDice?: (dice: cg.Dice[]) => void; //when the dice have been selected (to swap order)
    buttonClick?: (button: cg.Button) => void; //when a game button has been selected (backgammon only atm)
  };
  drawable: Drawable;
  exploding?: cg.Exploding;
  //dom: cg.Dom,
  hold: cg.Timer;
  dimensions: cg.BoardDimensions; // number of lines and ranks of the board {width: 10, height: 8}
  variant: cg.Variant;
  chess960: boolean;
  notation: cg.Notation;
  onlyDropsVariant: boolean;
  singleClickMoveVariant: boolean;
  baseMove: (state: HeadlessState, orig: cg.Key, dest: cg.Key) => cg.Piece | boolean;
  circleWidth: (bounds: ClientRect, bd: cg.BoardDimensions) => [number, number];
  circleRadius: (bounds: ClientRect, bd: cg.BoardDimensions) => number;
  getKeyAtDomPos: (
    pos: cg.NumberPair,
    orientation: cg.Orientation,
    bounds: ClientRect,
    bd: cg.BoardDimensions,
    variant: cg.Variant,
  ) => cg.Key | undefined;
  getSnappedKeyAtDomPos: (
    orig: cg.Key,
    pos: cg.NumberPair,
    orientation: cg.Orientation,
    bounds: ClientRect,
    bd: cg.BoardDimensions,
    variant: cg.Variant,
  ) => cg.Key | undefined;
  key2pos: (k: cg.Key) => cg.Pos;
  posToTranslateAbsolute: (
    bounds: ClientRect,
    bt: cg.BoardDimensions,
    variant: cg.Variant,
  ) => (pos: cg.Pos, orientation: cg.Orientation) => cg.NumberPair;
  posToTranslateRelative: (
    pos: cg.Pos,
    orientation: cg.Orientation,
    bt: cg.BoardDimensions,
    v: cg.Variant,
  ) => cg.NumberPair;
  pos2px: (
    pos: cg.Pos,
    bounds: ClientRect,
    bd: cg.BoardDimensions,
    variant: cg.Variant,
    orientation: cg.Orientation,
    stackOffset?: number,
  ) => cg.NumberPair;
  pos2key: (pos: cg.Pos, dimensions: cg.BoardDimensions) => cg.Key;
  premove: (
    pieces: cg.Pieces,
    key: cg.Key,
    canCastle: boolean,
    bd: cg.BoardDimensions,
    variant: cg.Variant,
    chess960: boolean,
  ) => cg.Key[];
  processDrag: (s: State) => void;
  render: (state: State) => void;
  roleToSvgName: (state: State, piece: DrawShapePiece) => string;
}

export interface State extends HeadlessState {
  dom: cg.Dom;
}

export function defaults(): HeadlessState {
  return {
    pieces: fen.read(fen.initial, { width: 8, height: 8 }, 'chess'),
    pocketPieces: fen.readPocket(fen.initial, 'chess'),
    storePieces: [],
    orientation: 'p1',
    myPlayerIndex: 'p1',
    startPlayerIndex: 'p1',
    turnPlayerIndex: 'p1',
    coordinates: cg.Coords.Inside,
    boardScores: false,
    showPatterns: 'never',
    dice: [],
    canUndo: false,
    showUndoButton: false,
    gameButtonsActive: true,
    autoCastle: true,
    selectedPieces: new Map<cg.Key, cg.Piece>(),
    viewOnly: false,
    selectOnly: false,
    disableContextMenu: false,
    resizable: true,
    addPieceZIndex: false,
    pieceKey: false,
    highlight: {
      lastMove: true,
      check: true,
    },
    animation: {
      enabled: true,
      duration: 200,
    },
    movable: {
      free: true,
      playerIndex: 'both',
      showDests: true,
      events: {},
      rookCastle: true,
    },
    liftable: {
      events: {},
    },
    premovable: {
      enabled: true,
      showDests: true,
      castle: true,
      events: {},
    },
    predroppable: {
      enabled: false,
      showDropDests: true,
      events: {},
    },
    draggable: {
      enabled: true,
      distance: 3,
      autoDistance: true,
      centerPiece: true,
      showGhost: true,
      deleteOnDropOff: false,
    },
    dropmode: {
      active: false,
      showDropDests: true,
    },
    selectable: {
      enabled: true,
    },
    stats: {
      // on touchscreen, default to "tap-tap" moves
      // instead of drag
      dragged: !('ontouchstart' in window),
    },
    events: {},
    drawable: {
      enabled: true, // can draw
      visible: true, // can view
      defaultSnapToValidMove: true,
      eraseOnClick: true,
      shapes: [],
      autoShapes: [],
      brushes: {
        green: { key: 'g', color: '#15781B', opacity: 1, lineWidth: 10 },
        red: { key: 'r', color: '#882020', opacity: 1, lineWidth: 10 },
        blue: { key: 'b', color: '#003088', opacity: 1, lineWidth: 10 },
        yellow: { key: 'y', color: '#e68f00', opacity: 1, lineWidth: 10 },
        paleBlue: { key: 'pb', color: '#003088', opacity: 0.4, lineWidth: 15 },
        paleGreen: { key: 'pg', color: '#15781B', opacity: 0.4, lineWidth: 15 },
        paleRed: { key: 'pr', color: '#882020', opacity: 0.4, lineWidth: 15 },
        paleGrey: {
          key: 'pgr',
          color: '#4a4a4a',
          opacity: 0.35,
          lineWidth: 15,
        },
      },
      pieces: {
        baseUrl: 'https://playstrategy.org/assets/piece/cburnett/',
      },
      prevSvgHash: '',
    },
    hold: timer(),
    dimensions: { width: 8, height: 8 },
    variant: 'chess',
    chess960: false,
    notation: cg.Notation.DEFAULT,
    onlyDropsVariant: false,
    singleClickMoveVariant: false,
    baseMove,
    circleWidth,
    circleRadius,
    getKeyAtDomPos,
    getSnappedKeyAtDomPos,
    key2pos,
    posToTranslateAbsolute: posToTranslateAbs,
    posToTranslateRelative: posToTranslateRel,
    pos2key,
    pos2px,
    premove,
    processDrag,
    render,
    roleToSvgName,
  };
}
