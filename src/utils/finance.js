import { initialTransactions } from "../data/mockData";

export const STORAGE_KEY = "finance-dashboard-state-v1";

export function formatMoney(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(value);
}

export function getDateTimestamp(dateLabel) {
  return new Date(`${dateLabel}, 2026`).getTime();
}

export function mockFetchTransactions() {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      resolve(initialTransactions);
    }, 700);
  });
}

export function downloadFile(content, fileName, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}
