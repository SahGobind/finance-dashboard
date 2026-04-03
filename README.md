# Finance Dashboard UI

Frontend-only finance dashboard built with React and Vite. The project focuses on UI quality, clean state handling, interaction design, and assignment completeness using mock data only.

## Tech Stack

- React 18
- Vite 5
- Plain CSS (custom design system via CSS variables)
- Browser Local Storage for persistence

## Setup

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
```

## Implemented Features

### Dashboard Overview

- Summary cards: Total Balance, Income, Expenses, Net Flow
- Time-based visualization: balance trend chart (last 6 months)
- Categorical visualization: spending patterns by category

### Transactions Section

- Table fields: Description, Category, Type, Date, Amount
- Search by description/category
- Filter by type (All/Income/Expense)
- Sort by date and amount
- Empty-state handling when no rows match filters

### Role-Based UI (Frontend Simulation)

- Viewer: read-only access
- Admin: can add and edit transactions
- Role switcher in header for demo

### Insights

- Highest spending category
- Monthly comparison insight
- Data-driven observation message based on current totals

### Optional Enhancements

- Dark/light mode toggle
- Persistence in Local Storage (theme, role, transactions, filters, sync timestamp)
- Mock API sync simulation with loading state
- Export filtered transactions as CSV and JSON
- Motion and transition polish on load and interactions

## State Management Approach

- Centralized `useReducer` store for UI + domain state in [src/state/appReducer.js](src/state/appReducer.js)
- Derived/computed values via `useMemo` in [src/App.jsx](src/App.jsx)
- Persistence sync via `useEffect` in [src/App.jsx](src/App.jsx)

Managed state includes:

- Transactions data
- Filters/search/sort
- Selected role
- Theme mode
- Admin draft/edit state
- Sync status metadata

## Project Structure

- [src/App.jsx](src/App.jsx): main UI composition and interactions
- [src/state/appReducer.js](src/state/appReducer.js): reducer and initial app state
- [src/data/mockData.js](src/data/mockData.js): mock datasets and options
- [src/utils/finance.js](src/utils/finance.js): formatting, export, mock API, date helpers
- [src/styles.css](src/styles.css): responsive styling and theme tokens

## Responsiveness and UX Notes

- Responsive grids and controls across desktop/tablet/mobile breakpoints
- Mobile-safe transaction toolbar/form layout
- Graceful fallback content for no-data scenarios in trend, spending, and table sections
- Accessible labels and clear call-to-action hierarchy for faster navigation

## Evaluation Criteria Coverage

1. Design and Creativity: Custom visual language, dashboard hierarchy, and themed presentation.
2. Responsiveness: Multi-breakpoint layout with mobile-friendly controls.
3. Functionality: Full dashboard interactions, RBAC simulation, filtering/sorting, export, sync.
4. User Experience: Clear flow, readable data views, and consistent feedback states.
5. Technical Quality: Modularized data/utils/state, reducer-driven architecture, reusable helpers.
6. State Management Approach: Central reducer + memoized selectors + persistent storage.
7. Documentation: This README includes setup, architecture, and feature explanation.
8. Attention to Detail: Empty states, loading state, role constraints, and UI polish.
