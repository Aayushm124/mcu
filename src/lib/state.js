// Shared, mutable app state.
export const state = {
  /** Current filter: 'all' | 'film' | 'series' */
  type: 'all',
  /** Pile nodes: { x: title, feat: in the visible 12?, el: .fl element, base: resting position } */
  nodes: [],
  /** Current search matches, best first */
  hits: [],
  /** Has the intro finished and the page been revealed? */
  revealed: false,
};
