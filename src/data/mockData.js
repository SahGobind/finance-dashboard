export const initialTransactions = [
  {
    id: 1,
    name: "Payroll Deposit",
    category: "Income",
    date: "Apr 02",
    amount: 3200,
    type: "credit"
  },
  {
    id: 2,
    name: "Rent",
    category: "Housing",
    date: "Apr 01",
    amount: 1450,
    type: "debit"
  },
  {
    id: 3,
    name: "Supermarket",
    category: "Groceries",
    date: "Mar 31",
    amount: 96.42,
    type: "debit"
  },
  {
    id: 4,
    name: "ETF Dividend",
    category: "Investments",
    date: "Mar 30",
    amount: 182.35,
    type: "credit"
  },
  {
    id: 5,
    name: "Cloud Subscription",
    category: "Software",
    date: "Mar 29",
    amount: 18,
    type: "debit"
  },
  {
    id: 6,
    name: "Fuel",
    category: "Transport",
    date: "Mar 28",
    amount: 68.2,
    type: "debit"
  },
  {
    id: 7,
    name: "Freelance Payout",
    category: "Income",
    date: "Mar 27",
    amount: 920,
    type: "credit"
  },
  {
    id: 8,
    name: "Electric Bill",
    category: "Utilities",
    date: "Mar 26",
    amount: 104.15,
    type: "debit"
  }
];

export const transactionFilters = [
  { label: "All", value: "all" },
  { label: "Income", value: "credit" },
  { label: "Expense", value: "debit" }
];

export const roles = ["viewer", "admin"];

export const transactionSorts = [
  { label: "Newest", value: "date-desc" },
  { label: "Oldest", value: "date-asc" },
  { label: "Amount High-Low", value: "amount-desc" },
  { label: "Amount Low-High", value: "amount-asc" }
];

export const budgetProgress = [
  { label: "Housing", spent: 1450, limit: 1600 },
  { label: "Food", spent: 420, limit: 600 },
  { label: "Transport", spent: 170, limit: 300 },
  { label: "Utilities", spent: 210, limit: 260 }
];

export const balanceTrend = [
  { month: "Nov", balance: 10240 },
  { month: "Dec", balance: 11030 },
  { month: "Jan", balance: 11680 },
  { month: "Feb", balance: 11390 },
  { month: "Mar", balance: 12460 },
  { month: "Apr", balance: 12840 }
];
