
const STORAGE_KEYS = {
  income: "income",
  expenses: "expenses"
};

const categoryMeta = {
  Food: { icon: "🍔", color: "#ff8b8b" },
  Travel: { icon: "🚗", color: "#7d9cff" },
  Shopping: { icon: "🛍️", color: "#b19aff" },
  Education: { icon: "📚", color: "#f5c66a" },
  Entertainment: { icon: "🎬", color: "#ff9ecb" },
  Health: { icon: "🏥", color: "#62d9b0" },
  Others: { icon: "📦", color: "#67d5e8" }
};

let income = Number(localStorage.getItem(STORAGE_KEYS.income)) || 0;
let expenses = safelyLoadExpenses();
let chart;

function safelyLoadExpenses() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.expenses) || "[]");
    return Array.isArray(stored)
      ? stored.filter(item => item && Number(item.amount) > 0)
      : [];
  } catch {
    return [];
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEYS.income, String(income));
  localStorage.setItem(STORAGE_KEYS.expenses, JSON.stringify(expenses));
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(Number(value) || 0);
}

function getTodayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
}

function showMessage(message, isError = false) {
  const target = document.getElementById("formMessage");
  target.textContent = message;
  target.style.color = isError ? "#ff7d96" : "#55d6a2";

  window.setTimeout(() => {
    if (target.textContent === message) {
      target.textContent = "";
    }
  }, 3500);
}

// Header: keep the date out of the dashboard.
document.getElementById("todayLabel").textContent = "Your money, in focus";

// Save income.
document.getElementById("incomeForm").addEventListener("submit", event => {
  event.preventDefault();

  const incomeText = document.getElementById("income").value
    .trim()
    .replace(/,/g, "");

  const value = Number(incomeText);

  if (!incomeText || !Number.isFinite(value) || value < 0) {
    showMessage("Please enter a valid income amount.", true);
    return;
  }

  income = value;
  saveData();
  updateUI();

  showMessage("Income saved. Your dashboard is updated!");
});

// Add expense.
document.getElementById("expenseForm").addEventListener("submit", event => {
  event.preventDefault();

  const amountText = document.getElementById("amount").value
    .trim()
    .replace(/,/g, "");

  const amount = Number(amountText);
  const category = document.getElementById("category").value;
  const note = document.getElementById("note").value.trim();

  if (!amountText || !Number.isFinite(amount) || amount <= 0) {
    showMessage("Enter an expense amount greater than zero.", true);
    return;
  }

  if (!category || !categoryMeta[category]) {
    showMessage("Please choose an expense category.", true);
    return;
  }

  expenses.unshift({
    id: crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`,
    amount,
    category,
    note,
    date: new Date().toISOString(),
    dayKey: getTodayKey()
  });

  saveData();
  event.target.reset();
  updateUI();

  showMessage("Expense added successfully!");
});

// Delete an expense.
function deleteExpense(id) {
  expenses = expenses.filter(expense => expense.id !== id);
  saveData();
  updateUI();
}

// Update dashboard values.
function updateUI() {
  const total = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount),
    0
  );

  const todayTotal = expenses.reduce((sum, expense) => {
    const date = new Date(expense.date);

    return date.toDateString() === new Date().toDateString()
      ? sum + Number(expense.amount)
      : sum;
  }, 0);

  document.getElementById("balance").textContent =
    formatMoney(income - total);

  document.getElementById("today").textContent =
    formatMoney(todayTotal);

  document.getElementById("weekly").textContent =
    formatMoney(total);

  document.getElementById("expenseCount").textContent =
    `${expenses.length} ${expenses.length === 1 ? "entry" : "entries"}`;

  renderHistory();
  renderAnalysis(total);
  renderChart();
}

// Display expense history.
function renderHistory() {
  const history = document.getElementById("history");
  history.replaceChildren();

  if (!expenses.length) {
    history.innerHTML =
      '<div class="empty-state">No expenses yet. Your transactions will show here.</div>';
    return;
  }

  expenses.forEach(expense => {
    const meta = categoryMeta[expense.category] || categoryMeta.Others;

    const item = document.createElement("div");
    item.className = "history-item";

    const icon = document.createElement("div");
    icon.className = "history-icon";
    icon.textContent = meta.icon;

    const details = document.createElement("div");
    details.className = "history-details";

    const title = document.createElement("strong");
    title.textContent = expense.note || expense.category;

    const date = document.createElement("span");
    date.textContent =
      `${expense.category} · ${new Date(expense.date).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
      })}`;

    details.append(title, date);

    const amount = document.createElement("span");
    amount.className = "history-amount";
    amount.textContent = `− ${formatMoney(expense.amount)}`;

    const remove = document.createElement("button");
    remove.className = "delete-btn";
    remove.type = "button";
    remove.title = "Delete expense";
    remove.setAttribute("aria-label", `Delete ${expense.category} expense`);
    remove.textContent = "×";

    remove.addEventListener("click", () => deleteExpense(expense.id));

    item.append(icon, details, amount, remove);
    history.appendChild(item);
  });
}

// Category analysis.
function renderAnalysis(total) {
  const analysis = document.getElementById("analysis");
  analysis.replaceChildren();

  if (!expenses.length || total === 0) {
    analysis.innerHTML =
      '<div class="empty-state">Your categories will appear here once you add expenses.</div>';
    return;
  }

  const categories = {};

  expenses.forEach(expense => {
    categories[expense.category] =
      (categories[expense.category] || 0) + Number(expense.amount);
  });

  Object.entries(categories)
    .sort((a, b) => b[1] - a[1])
    .forEach(([category, amount]) => {
      const meta = categoryMeta[category] || categoryMeta.Others;

      const percent = (amount / total * 100).toFixed(1);

      const item = document.createElement("div");
      item.className = "analysis-item";

      const name = document.createElement("span");
      name.className = "category-name";

      const icon = document.createElement("span");
      icon.className = "category-icon";
      icon.textContent = meta.icon;

      const label = document.createElement("span");
      label.textContent = category;

      name.append(icon, label);

      const value = document.createElement("span");
      value.className = "category-total";
      value.textContent = formatMoney(amount);

      const percentage = document.createElement("small");
      percentage.textContent = `${percent}% of spending`;

      value.appendChild(percentage);
      item.append(name, value);
      analysis.appendChild(item);
    });
}

// Chart.js expense chart.
function renderChart() {
  const categories = {};

  expenses.forEach(expense => {
    categories[expense.category] =
      (categories[expense.category] || 0) + Number(expense.amount);
  });

  const canvas = document.getElementById("myChart");
  const empty = document.getElementById("chartEmpty");

  empty.style.display = expenses.length ? "none" : "block";

  if (chart) {
    chart.destroy();
  }

  chart = new Chart(canvas, {
    type: "doughnut",

    data: {
      labels: Object.keys(categories),

      datasets: [{
        data: Object.values(categories),

        backgroundColor: Object.keys(categories).map(
          category => (categoryMeta[category] || categoryMeta.Others).color
        ),

        borderColor: "#131b30",
        borderWidth: 5,
        hoverOffset: 8
      }]
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "68%",

      animation: {
        animateRotate: true,
        duration: 850
      },

      plugins: {
        legend: {
          position: "bottom",

          labels: {
            color: "#aab7d0",
            padding: 16,
            usePointStyle: true,
            pointStyle: "circle",
            font: {
              family: "DM Sans",
              size: 11
            }
          }
        },

        tooltip: {
          callbacks: {
            label: context =>
              `${context.label}: ${formatMoney(context.raw)}`
          }
        }
      }
    }
  });
}

// Initialize dashboard.
updateUI();

// Show / Hide Expense History toggle.
const historyToggle = document.getElementById("historyToggle");
const historyList = document.getElementById("history");

historyToggle.addEventListener("click", () => {
  const collapsed = historyList.classList.toggle("is-collapsed");

  historyToggle.textContent = collapsed
    ? "Show history +"
    : "Hide history −";

  historyToggle.setAttribute("aria-expanded", String(!collapsed));
});

// Dark / Light Mode toggle.
const themeToggle = document.getElementById("themeToggle");

themeToggle.addEventListener("click", () => {
  const light = document.body.classList.toggle("light-mode");

  themeToggle.textContent = light
    ? "🌙 Dark mode"
    : "☀️ Light mode";

  themeToggle.setAttribute("aria-pressed", String(light));

  localStorage.setItem("spendwiseTheme", light ? "light" : "dark");
});

// Restore saved theme after page refresh.
if (localStorage.getItem("spendwiseTheme") === "light") {
  document.body.classList.add("light-mode");
  themeToggle.textContent = "🌙 Dark mode";
  themeToggle.setAttribute("aria-pressed", "true");
}
