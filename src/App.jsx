import { useEffect, useMemo, useReducer } from "react";
import {
  balanceTrend,
  budgetProgress,
  roles,
  transactionFilters,
  transactionSorts
} from "./data/mockData";
import { appReducer, initialState } from "./state/appReducer";
import {
  STORAGE_KEY,
  downloadFile,
  formatMoney,
  getDateTimestamp,
  mockFetchTransactions
} from "./utils/finance";

function getInitialState() {
  if (typeof window === "undefined") {
    return initialState;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return initialState;
    }

    const saved = JSON.parse(raw);
    return {
      ...initialState,
      role: saved.role || initialState.role,
      theme: saved.theme || initialState.theme,
      transactions: Array.isArray(saved.transactions) ? saved.transactions : initialState.transactions,
      filters: { ...initialState.filters, ...(saved.filters || {}) },
      lastSynced: saved.lastSynced || null
    };
  } catch {
    return initialState;
  }
}

function StatCard({ label, value, delta, trend }) {
  return (
    <article className="card stat-card">
      <p className="card-label">{label}</p>
      <h3>{value}</h3>
      <span className={`delta ${trend}`}>{delta}</span>
    </article>
  );
}

function ProgressBar({ label, spent, limit }) {
  const percent = Math.min((spent / limit) * 100, 100);

  return (
    <li className="budget-item">
      <div className="budget-row">
        <span>{label}</span>
        <span>
          {formatMoney(spent)} / {formatMoney(limit)}
        </span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </li>
  );
}

function TransactionRow({ id, name, category, date, amount, type, canManage, onEdit }) {
  return (
    <tr>
      <td className="txn-main">{name}</td>
      <td>{category}</td>
      <td>
        <span className={type === "credit" ? "type-pill credit" : "type-pill debit"}>
          {type === "credit" ? "Income" : "Expense"}
        </span>
      </td>
      <td>{date}</td>
      <td className={type === "credit" ? "money credit" : "money debit"}>
        {type === "credit" ? "+" : "-"}
        {formatMoney(amount)}
      </td>
      <td>
        {canManage ? (
          <button type="button" className="row-action" onClick={() => onEdit(id)}>
            Edit
          </button>
        ) : (
          <span className="muted">View Only</span>
        )}
      </td>
    </tr>
  );
}

function BalanceTrendChart({ data }) {
  if (!data || data.length < 2) {
    return <p className="empty-copy">No trend data available yet.</p>;
  }

  const width = 560;
  const height = 180;
  const paddingX = 28;
  const paddingTop = 18;
  const paddingBottom = 32;
  const minValue = Math.min(...data.map((point) => point.balance));
  const maxValue = Math.max(...data.map((point) => point.balance));
  const range = maxValue - minValue || 1;
  const chartWidth = width - paddingX * 2;
  const chartHeight = height - paddingTop - paddingBottom;

  const points = data.map((point, index) => {
    const x = paddingX + (index / (data.length - 1)) * chartWidth;
    const y = paddingTop + (1 - (point.balance - minValue) / range) * chartHeight;
    return { ...point, x, y };
  });

  const linePath = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - paddingBottom} L ${points[0].x} ${height - paddingBottom} Z`;

  return (
    <div className="trend-wrap" aria-label="Balance trend over the last six months">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Balance trend line chart">
        <path d={areaPath} className="trend-area" />
        <path d={linePath} className="trend-line" />
        {points.map((point) => (
          <circle key={point.month} cx={point.x} cy={point.y} r="4" className="trend-point" />
        ))}
        {points.map((point) => (
          <text key={`${point.month}-label`} x={point.x} y={height - 10} textAnchor="middle" className="trend-label">
            {point.month}
          </text>
        ))}
      </svg>
    </div>
  );
}

export default function App() {
  const [state, dispatch] = useReducer(appReducer, undefined, getInitialState);
  const { role, theme, transactions, filters, draft, editingId, isSyncing, lastSynced } = state;
  const { searchTerm, activeFilter, sortBy } = filters;
  const isAdmin = role === "admin";
  const startingBalance = 10000;

  useEffect(() => {
    const persistableState = {
      role,
      theme,
      transactions,
      filters,
      lastSynced
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persistableState));
  }, [role, theme, transactions, filters, lastSynced]);

  useEffect(() => {
    document.body.dataset.theme = theme;
  }, [theme]);

  const totalIn = transactions
    .filter((txn) => txn.type === "credit")
    .reduce((sum, txn) => sum + txn.amount, 0);

  const totalOut = transactions
    .filter((txn) => txn.type === "debit")
    .reduce((sum, txn) => sum + txn.amount, 0);

  const totalBalance = startingBalance + totalIn - totalOut;

  const summaryStats = [
    {
      label: "Total Balance",
      value: formatMoney(totalBalance),
      delta: totalBalance >= startingBalance ? "+Healthy" : "-Watch",
      trend: totalBalance >= startingBalance ? "up" : "down"
    },
    {
      label: "Income",
      value: formatMoney(totalIn),
      delta: "+This Period",
      trend: "up"
    },
    {
      label: "Expenses",
      value: formatMoney(totalOut),
      delta: "Tracked",
      trend: "down"
    },
    {
      label: "Net Flow",
      value: formatMoney(totalIn - totalOut),
      delta: totalIn >= totalOut ? "+Positive" : "-Negative",
      trend: totalIn >= totalOut ? "up" : "down"
    }
  ];

  const filteredTransactions = useMemo(() => {
    const normalizedTerm = searchTerm.trim().toLowerCase();

    const filtered = transactions.filter((txn) => {
      const typeMatches = activeFilter === "all" || txn.type === activeFilter;
      const textMatches =
        normalizedTerm.length === 0 ||
        txn.name.toLowerCase().includes(normalizedTerm) ||
        txn.category.toLowerCase().includes(normalizedTerm);

      return typeMatches && textMatches;
    });

    return filtered.sort((a, b) => {
      if (sortBy === "amount-asc") {
        return a.amount - b.amount;
      }
      if (sortBy === "amount-desc") {
        return b.amount - a.amount;
      }

      const aTime = getDateTimestamp(a.date);
      const bTime = getDateTimestamp(b.date);
      return sortBy === "date-asc" ? aTime - bTime : bTime - aTime;
    });
  }, [activeFilter, searchTerm, sortBy]);

  const spendingPatterns = useMemo(() => {
    const byCategory = transactions
      .filter((txn) => txn.type === "debit")
      .reduce((acc, txn) => {
        acc[txn.category] = (acc[txn.category] || 0) + txn.amount;
        return acc;
      }, {});

    return Object.entries(byCategory)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [transactions]);

  const maxCategorySpend = spendingPatterns[0]?.amount || 1;
  const highestSpendingCategory = spendingPatterns[0];
  const latestMonth = balanceTrend[balanceTrend.length - 1] || null;
  const previousMonth = balanceTrend[balanceTrend.length - 2] || null;
  const monthlyChange = latestMonth && previousMonth ? latestMonth.balance - previousMonth.balance : 0;
  const monthlyChangePercent =
    latestMonth && previousMonth && previousMonth.balance !== 0
      ? (monthlyChange / previousMonth.balance) * 100
      : 0;

  let observation = "Spending is spread across categories.";
  if (totalOut > totalIn) {
    observation = "Expenses are above income. Consider reducing non-essential costs.";
  } else if (highestSpendingCategory && highestSpendingCategory.amount > totalOut * 0.5) {
    observation = `${highestSpendingCategory.category} represents over half of all expenses.`;
  } else if (totalIn - totalOut > 1000) {
    observation = "Strong positive cash flow this period.";
  }

  function handleSubmitTransaction(event) {
    event.preventDefault();

    const parsedAmount = Number(draft.amount);
    if (
      !draft.name.trim() ||
      !draft.category.trim() ||
      !draft.date.trim() ||
      Number.isNaN(parsedAmount) ||
      parsedAmount <= 0
    ) {
      return;
    }
    dispatch({ type: "save-draft", payload: { parsedAmount } });
  }

  async function handleMockSync() {
    dispatch({ type: "sync-start" });
    const mockTransactions = await mockFetchTransactions();
    dispatch({
      type: "sync-complete",
      payload: {
        transactions: mockTransactions,
        timestamp: new Date().toISOString()
      }
    });
  }

  function handleExportCsv() {
    const rows = filteredTransactions.map((txn) => [
      txn.name,
      txn.category,
      txn.type === "credit" ? "Income" : "Expense",
      txn.date,
      txn.amount
    ]);
    const csv = ["Description,Category,Type,Date,Amount"]
      .concat(rows.map((row) => row.map((cell) => `"${String(cell).replaceAll("\"", "\"\"")}"`).join(",")))
      .join("\n");

    downloadFile(csv, "transactions.csv", "text/csv;charset=utf-8");
  }

  function handleExportJson() {
    downloadFile(JSON.stringify(filteredTransactions, null, 2), "transactions.json", "application/json;charset=utf-8");
  }

  return (
    <div className={`shell theme-${theme}`}>
      <header className="topbar">
        <div>
          <p className="eyebrow">Finance Dashboard</p>
          <h1>Money Flow Overview</h1>
        </div>
        <div className="topbar-actions">
          <label className="theme-wrap">
            <span>Theme</span>
            <select
              value={theme}
              onChange={(event) => dispatch({ type: "set-theme", payload: event.target.value })}
              aria-label="Choose theme"
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          </label>
          <label className="role-wrap">
            <span>Role</span>
            <select
              value={role}
              onChange={(event) => dispatch({ type: "set-role", payload: event.target.value })}
              aria-label="Choose role"
            >
              {roles.map((option) => (
                <option key={option} value={option}>
                  {option[0].toUpperCase() + option.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="ghost small" onClick={handleExportCsv}>
            Export CSV
          </button>
          <button type="button" className="ghost small" onClick={handleExportJson}>
            Export JSON
          </button>
          <button type="button" className="cta" onClick={handleMockSync} disabled={isSyncing}>
            {isSyncing ? "Syncing..." : "Sync Mock API"}
          </button>
        </div>
      </header>
      <p className="sync-meta">{lastSynced ? `Last synced: ${new Date(lastSynced).toLocaleString()}` : "Not synced yet"}</p>

      <section className="grid stats-grid">
        {summaryStats.map((item) => (
          <StatCard key={item.label} {...item} />
        ))}
      </section>

      <section className="grid content-grid">
        <article className="card panel chart-panel">
          <div className="panel-head">
            <h2>Balance Trend</h2>
            <span className="pill">Last 6 Months</span>
          </div>

          <BalanceTrendChart data={balanceTrend} />

          <div className="bars-wrap" aria-label="Income and expense comparison chart">
            <div className="bar-group">
              <p>Income</p>
              <div className="bar-track">
                <div
                  className="bar-fill income"
                  style={{ width: `${Math.min((totalIn / 4000) * 100, 100)}%` }}
                />
              </div>
              <strong>{formatMoney(totalIn)}</strong>
            </div>

            <div className="bar-group">
              <p>Expense</p>
              <div className="bar-track">
                <div
                  className="bar-fill expense"
                  style={{ width: `${Math.min((totalOut / 4000) * 100, 100)}%` }}
                />
              </div>
              <strong>{formatMoney(totalOut)}</strong>
            </div>
          </div>
        </article>

        <article className="card panel budget-panel">
          <div className="panel-head">
            <h2>Budget Tracking</h2>
            <span className="pill">April</span>
          </div>

          <ul className="budget-list">
            {budgetProgress.map((item) => (
              <ProgressBar key={item.label} {...item} />
            ))}
          </ul>
        </article>
      </section>

      <section className="card panel spend-panel">
        <div className="panel-head">
          <h2>Spending Patterns</h2>
          <span className="pill">By Category</span>
        </div>

        {spendingPatterns.length > 0 ? (
          <ul className="spend-list">
            {spendingPatterns.map((item) => (
              <li key={item.category} className="spend-item">
                <div className="spend-top">
                  <span>{item.category}</span>
                  <strong>{formatMoney(item.amount)}</strong>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill spend"
                    style={{ width: `${(item.amount / maxCategorySpend) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-copy">No expense data available for category insights.</p>
        )}
      </section>

      <section className="card panel insights-panel">
        <div className="panel-head">
          <h2>Insights</h2>
          <span className="pill">Auto Summary</span>
        </div>
        <div className="insights-grid">
          <article className="insight-item">
            <h3>Highest Spending Category</h3>
            <p>
              {highestSpendingCategory ? highestSpendingCategory.category : "N/A"} at{" "}
              {highestSpendingCategory ? formatMoney(highestSpendingCategory.amount) : formatMoney(0)}.
            </p>
          </article>
          <article className="insight-item">
            <h3>Monthly Comparison</h3>
            <p>
              {latestMonth && previousMonth
                ? `${latestMonth.month} balance moved by ${formatMoney(monthlyChange)} (${monthlyChangePercent.toFixed(1)}%) vs ${previousMonth.month}.`
                : "Not enough monthly data for comparison."}
            </p>
          </article>
          <article className="insight-item">
            <h3>Observation</h3>
            <p>{observation}</p>
          </article>
        </div>
      </section>

      <section className="card panel table-panel">
        <div className="panel-head">
          <h2>Explore Transactions</h2>
          <span className="pill">{filteredTransactions.length} Items</span>
        </div>

        <div className="txn-controls">
          <div className="txn-toolbar">
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => dispatch({ type: "set-search", payload: event.target.value })}
              placeholder="Search by name or category"
              aria-label="Search transactions"
            />

            <label className="sort-wrap">
              <span>Sort</span>
              <select
                value={sortBy}
                onChange={(event) => dispatch({ type: "set-sort", payload: event.target.value })}
                aria-label="Sort transactions"
              >
                {transactionSorts.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="filter-group" role="group" aria-label="Filter transactions by type">
            {transactionFilters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                className={activeFilter === filter.value ? "filter active" : "filter"}
                onClick={() => dispatch({ type: "set-filter", payload: filter.value })}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {isAdmin ? (
          <form className="txn-form" onSubmit={handleSubmitTransaction}>
            <input
              type="text"
              value={draft.name}
              onChange={(event) => dispatch({ type: "update-draft", payload: { field: "name", value: event.target.value } })}
              placeholder="Transaction name"
              aria-label="Transaction name"
            />
            <input
              type="text"
              value={draft.category}
              onChange={(event) =>
                dispatch({ type: "update-draft", payload: { field: "category", value: event.target.value } })
              }
              placeholder="Category"
              aria-label="Transaction category"
            />
            <input
              type="text"
              value={draft.date}
              onChange={(event) => dispatch({ type: "update-draft", payload: { field: "date", value: event.target.value } })}
              placeholder="Apr 03"
              aria-label="Transaction date"
            />
            <input
              type="number"
              step="0.01"
              min="0"
              value={draft.amount}
              onChange={(event) =>
                dispatch({ type: "update-draft", payload: { field: "amount", value: event.target.value } })
              }
              placeholder="Amount"
              aria-label="Transaction amount"
            />
            <select
              value={draft.type}
              onChange={(event) => dispatch({ type: "update-draft", payload: { field: "type", value: event.target.value } })}
              aria-label="Transaction type"
            >
              <option value="credit">Income</option>
              <option value="debit">Expense</option>
            </select>
            <div className="txn-form-actions">
              <button type="submit" className="cta small">
                {editingId ? "Save" : "Add"}
              </button>
              {editingId ? (
                <button type="button" className="ghost small" onClick={() => dispatch({ type: "reset-draft" })}>
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        ) : (
          <p className="viewer-note">Viewer mode: transactions are read-only.</p>
        )}

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th>Category</th>
                <th>Type</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map((txn) => (
                <TransactionRow
                  key={txn.id}
                  {...txn}
                  canManage={isAdmin}
                  onEdit={(transactionId) => dispatch({ type: "start-edit", payload: transactionId })}
                />
              ))}
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan="6" className="empty-row">
                    No transactions match this filter.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
