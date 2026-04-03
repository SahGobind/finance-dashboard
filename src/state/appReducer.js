import { initialTransactions } from "../data/mockData";

export const initialState = {
  role: "viewer",
  theme: "dark",
  transactions: initialTransactions,
  filters: {
    searchTerm: "",
    activeFilter: "all",
    sortBy: "date-desc"
  },
  draft: {
    name: "",
    category: "",
    date: "",
    amount: "",
    type: "debit"
  },
  editingId: null,
  isSyncing: false,
  lastSynced: null
};

export function appReducer(state, action) {
  switch (action.type) {
    case "set-role":
      return { ...state, role: action.payload };
    case "set-theme":
      return { ...state, theme: action.payload };
    case "set-search":
      return {
        ...state,
        filters: { ...state.filters, searchTerm: action.payload }
      };
    case "set-filter":
      return {
        ...state,
        filters: { ...state.filters, activeFilter: action.payload }
      };
    case "set-sort":
      return {
        ...state,
        filters: { ...state.filters, sortBy: action.payload }
      };
    case "update-draft":
      return {
        ...state,
        draft: { ...state.draft, [action.payload.field]: action.payload.value }
      };
    case "start-edit": {
      const txn = state.transactions.find((item) => item.id === action.payload);
      if (!txn) {
        return state;
      }
      return {
        ...state,
        editingId: txn.id,
        draft: {
          name: txn.name,
          category: txn.category,
          date: txn.date,
          amount: String(txn.amount),
          type: txn.type
        }
      };
    }
    case "reset-draft":
      return {
        ...state,
        editingId: null,
        draft: {
          name: "",
          category: "",
          date: "",
          amount: "",
          type: "debit"
        }
      };
    case "save-draft": {
      const { parsedAmount } = action.payload;
      const nextId = state.transactions.reduce((maxId, txn) => Math.max(maxId, txn.id), 0) + 1;
      if (state.editingId) {
        return {
          ...state,
          transactions: state.transactions.map((txn) =>
            txn.id === state.editingId
              ? {
                  ...txn,
                  ...state.draft,
                  amount: parsedAmount
                }
              : txn
          ),
          editingId: null,
          draft: initialState.draft
        };
      }

      return {
        ...state,
        transactions: [
          {
            id: nextId,
            ...state.draft,
            amount: parsedAmount
          },
          ...state.transactions
        ],
        editingId: null,
        draft: initialState.draft
      };
    }
    case "sync-start":
      return { ...state, isSyncing: true };
    case "sync-complete":
      return {
        ...state,
        isSyncing: false,
        transactions: action.payload.transactions,
        lastSynced: action.payload.timestamp,
        editingId: null,
        draft: initialState.draft
      };
    default:
      return state;
  }
}
