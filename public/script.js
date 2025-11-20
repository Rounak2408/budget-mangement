// ============================================
// SMART EXPENSE TRACKER - JavaScript
// ============================================

// Global variables
if (typeof window !== "undefined" && window.localStorage.getItem("isLoggedIn") !== "true") {
  window.location.href = "/"
}

let expenses = []
let categoryPieChart = null
let monthlyBarChart = null
let monthlyReportPieChart = null
let monthlyReportBarChart = null
let pendingDashboardFrame = null
let amountSortOrder = "desc"
let jsPdfLibPromise = null
const BUDGET_ALERT_THRESHOLD = 0.8
let monthlyBudget = Number(localStorage.getItem("monthlyBudget")) || 0
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
})

// Initialize app on page load
document.addEventListener("DOMContentLoaded", () => {
  // Set today's date as default
  document.getElementById("expenseDate").valueAsDate = new Date()

  // Load expenses from localStorage
  window.loadExpensesFromStorage()

  // Setup event listeners
  window.setupEventListeners()

  // Load saved theme
  window.loadTheme()

  // Initial render
  queueDashboardUpdate()
})

// ============================================
// EVENT LISTENERS SETUP
// ============================================
function setupEventListeners() {
  // Form submission
  document.getElementById("expenseForm").addEventListener("submit", window.handleAddExpense)

  // Theme toggle
  const themeToggleButton = document.getElementById("themeToggle")
  const themeMenu = document.getElementById("themeMenu")
  const themeButtons = document.querySelectorAll(".theme-swatch")

  if (themeToggleButton && themeMenu) {
    themeToggleButton.addEventListener("click", () => {
      themeMenu.classList.toggle("hidden")
    })
  }

  if (themeButtons.length) {
    themeButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const theme = button.getAttribute("data-theme")
        window.applyTheme(theme)
        themeMenu.classList.add("hidden")
        updateThemeSelection(theme)
      })
    })
    updateThemeSelection(getSavedTheme() || "light")
  }

  const logoutButton = document.getElementById("logoutButton")
  if (logoutButton) {
    logoutButton.addEventListener("click", window.handleLogout)
  }

  const amountSortSelect = document.getElementById("amountSortSelect")
  if (amountSortSelect) {
    amountSortSelect.value = amountSortOrder
    amountSortSelect.addEventListener("change", (event) => {
      const value = event.target.value
      window.setAmountSortOrder(value === "asc" ? "asc" : "desc")
    })
  }

  const budgetForm = document.getElementById("budgetForm")
  if (budgetForm) {
    budgetForm.addEventListener("submit", window.handleBudgetSave)
  }
  const budgetInput = document.getElementById("budgetInput")
  if (budgetInput && monthlyBudget) {
    budgetInput.value = monthlyBudget.toString()
  }

  const exportPdfButton = document.getElementById("exportPdfButton")
  if (exportPdfButton) {
    exportPdfButton.addEventListener("click", window.exportExpensesToPDF)
  }

  const exportCsvButton = document.getElementById("exportCsvButton")
  if (exportCsvButton) {
    exportCsvButton.addEventListener("click", window.exportExpensesToCSV)
  }

  const voiceInputButton = document.getElementById("voiceInputButton")
  if (voiceInputButton) {
    voiceInputButton.addEventListener("click", startVoiceInput)
  }

  const mobileMenuToggle = document.getElementById("mobileMenuToggle")
  const headerActions = document.getElementById("headerActions")
  if (mobileMenuToggle && headerActions) {
    mobileMenuToggle.addEventListener("click", () => {
      headerActions.classList.toggle("hidden")
      if (window.innerWidth < 768) {
        headerActions.classList.toggle("open")
      }
    })

    let lastScrollY = window.scrollY
    const navbar = document.querySelector("nav")
    window.addEventListener("scroll", () => {
      if (!navbar) {
        return
      }
      if (window.innerWidth >= 768) {
        navbar.style.transform = ""
        return
      }
      if (window.scrollY > lastScrollY) {
        navbar.style.transform = "translateY(-100%)"
      } else {
        navbar.style.transform = "translateY(0)"
      }
      lastScrollY = window.scrollY
    })
  }

}

// ============================================
// ADD EXPENSE FUNCTIONALITY
// ============================================
async function handleAddExpense(e) {
  e.preventDefault()

  const title = document.getElementById("expenseTitle").value.trim()
  const amount = Number.parseFloat(document.getElementById("expenseAmount").value)
  const category = document.getElementById("expenseCategory").value
  const date = document.getElementById("expenseDate").value
  const receiptInput = document.getElementById("expenseReceipt")
  const receiptFile = receiptInput.files[0]

  if (!title || !amount || !category || !date) {
    alert("Please fill in all fields!")
    return
  }

  if (amount <= 0) {
    alert("Amount must be greater than 0!")
    return
  }

  const receiptData = receiptFile ? await readFileAsDataURL(receiptFile) : null

  const expense = {
    id: Date.now(),
    title,
    amount,
    category,
    date,
    receipt: receiptData,
  }

  expenses.push(expense)
  window.saveExpensesToStorage()
  queueDashboardUpdate()

  document.getElementById("expenseForm").reset()
  document.getElementById("expenseDate").valueAsDate = new Date()
  receiptInput.value = ""

  console.log("Expense added successfully")
}

// ============================================
// DELETE EXPENSE FUNCTIONALITY
// ============================================
function deleteExpense(id) {
  // Confirm deletion
  if (!confirm("Are you sure you want to delete this expense?")) {
    return
  }

  // Remove expense from array
  expenses = expenses.filter((expense) => expense.id !== id)

  // Save to localStorage
  window.saveExpensesToStorage()

  // Update UI
  queueDashboardUpdate()
}

// ============================================
// UPDATE DASHBOARD (Main Update Function)
// ============================================
function updateDashboard() {
  window.updateSummaryCards()
  window.updateCategoryBreakdown()
  window.updateExpenseTable()
  window.updateCharts()
  window.updateMonthlyReport()
}

function queueDashboardUpdate() {
  if (pendingDashboardFrame) {
    return
  }

  pendingDashboardFrame = window.requestAnimationFrame(() => {
    pendingDashboardFrame = null
    updateDashboard()
  })
}

// ============================================
// UPDATE SUMMARY CARDS
// ============================================
function updateSummaryCards() {
  // For this demo, we'll set a fixed income or calculate it
  // In a real app, you'd have a separate income tracking system
  // Here we'll assume a base income of ₹5000 for demonstration
  const totalIncome = monthlyBudget > 0 ? monthlyBudget : 5000.0

  // Calculate total expenses
  const totalExpense = expenses.reduce((sum, expense) => sum + expense.amount, 0)

  // Calculate balance
  const balance = totalIncome - totalExpense

  // Update DOM
  document.getElementById("totalIncome").textContent = formatCurrency(totalIncome)
  document.getElementById("totalExpense").textContent = formatCurrency(totalExpense)
  document.getElementById("balanceLeft").textContent = formatCurrency(balance)
  document.getElementById("totalTransactions").textContent = expenses.length

  // Update balance color based on value
  const balanceElement = document.getElementById("balanceLeft")
  if (balance < 0) {
    balanceElement.classList.remove("text-blue-500")
    balanceElement.classList.add("text-red-500")
  } else {
    balanceElement.classList.remove("text-red-500")
    balanceElement.classList.add("text-blue-500")
  }

  updateBudgetUI(totalExpense)
  updateAISuggestions()
  updateAIInsights()
  updateBadges(totalExpense)
  updateWelcomeMessage()
}

function updateBudgetUI(totalExpense) {
  const budgetAmountElement = document.getElementById("monthlyBudgetAmount")
  const budgetUsageElement = document.getElementById("monthlyBudgetUsage")
  const budgetAlertElement = document.getElementById("budgetAlert")
  const budgetInput = document.getElementById("budgetInput")

  if (budgetAmountElement) {
    budgetAmountElement.textContent = monthlyBudget ? formatCurrency(monthlyBudget) : "Add a budget"
  }

  if (budgetInput && !budgetInput.value && monthlyBudget) {
    budgetInput.value = monthlyBudget.toString()
  }

  if (budgetUsageElement) {
    if (monthlyBudget > 0) {
      const usage = Math.min((totalExpense / monthlyBudget) * 100, 999)
      budgetUsageElement.textContent = `${usage.toFixed(1)}% used this month`
    } else {
      budgetUsageElement.textContent = "Set a budget to track usage"
    }
  }

  if (budgetAlertElement) {
    if (monthlyBudget > 0) {
      const usage = (totalExpense / monthlyBudget) * 100
      if (usage >= BUDGET_ALERT_THRESHOLD * 100) {
        budgetAlertElement.textContent = `⚠ You have used ${usage.toFixed(1)}% of your monthly budget.`
        budgetAlertElement.classList.remove("hidden")
      } else {
        budgetAlertElement.classList.add("hidden")
      }
    } else {
      budgetAlertElement.classList.add("hidden")
    }
  }
}

function updateAISuggestions() {
  const suggestionsElement = document.getElementById("aiSuggestions")
  if (!suggestionsElement) return

  const suggestions = []
  const totalByCategory = expenses.reduce((acc, expense) => {
    acc[expense.category] = (acc[expense.category] || 0) + expense.amount
    return acc
  }, {})
  const totalSpend = Object.values(totalByCategory).reduce((sum, value) => sum + value, 0)

  if (!totalSpend) {
    suggestionsElement.innerHTML = "<li>No insights yet. Start logging expenses to receive suggestions.</li>"
    return
  }

  const FOOD_THRESHOLD = 0.35
  const SHOPPING_THRESHOLD = 0.3

  if ((totalByCategory["Food"] || 0) / totalSpend >= FOOD_THRESHOLD) {
    suggestions.push("🍽️ Try reducing food expenses.")
  }

  if ((totalByCategory["Shopping"] || 0) / totalSpend >= SHOPPING_THRESHOLD) {
    suggestions.push("🛍️ Your shopping expenses are going high this month.")
  }

  if (!suggestions.length) {
    suggestions.push("✅ Your spending looks balanced this month. Keep it up!")
  }

  suggestionsElement.innerHTML = suggestions.map((text) => `<li>${text}</li>`).join("")
}

function updateAIInsights() {
  const insightsElement = document.getElementById("aiInsights")
  if (!insightsElement) return

  if (expenses.length === 0) {
    insightsElement.innerHTML = "<li>Tracking your spending to generate insights...</li>"
    return
  }

  const thisMonthKey = getMonthKey(new Date())
  const lastMonthDate = new Date()
  lastMonthDate.setMonth(lastMonthDate.getMonth() - 1)
  const lastMonthKey = getMonthKey(lastMonthDate)

  const monthlyBuckets = expenses.reduce(
    (acc, expense) => {
      const key = getMonthKey(expense.date)
      if (!acc[key]) acc[key] = []
      acc[key].push(expense)
      return acc
    },
    { [thisMonthKey]: [], [lastMonthKey]: [] },
  )

  const currentMonthExpenses = monthlyBuckets[thisMonthKey] || []
  const lastMonthExpenses = monthlyBuckets[lastMonthKey] || []

  const totalCurrent = currentMonthExpenses.reduce((sum, expense) => sum + expense.amount, 0)
  const totalLast = lastMonthExpenses.reduce((sum, expense) => sum + expense.amount, 0)

  const foodCurrent = sumByCategory(currentMonthExpenses, "Food")
  const foodLast = sumByCategory(lastMonthExpenses, "Food")
  const travelCurrent = sumByCategory(currentMonthExpenses, "Travel")
  const travelLast = sumByCategory(lastMonthExpenses, "Travel")

  const insights = []

  if (foodLast > 0) {
    const diff = ((foodCurrent - foodLast) / foodLast) * 100
    if (Math.abs(diff) >= 15) {
      insights.push(
        `🍽️ This month your food expenses are ${diff > 0 ? diff.toFixed(1) : Math.abs(diff).toFixed(1)}% ${
          diff > 0 ? "higher" : "lower"
        } than last month.`,
      )
    }
  } else if (foodCurrent > 0) {
    insights.push("🍽️ Food spending is being tracked for the first time this month.")
  }

  if (travelLast > 0) {
    const travelDiff = ((travelCurrent - travelLast) / travelLast) * 100
    if (travelDiff > 10) {
      insights.push("✈️ Travel cost increased — plan your trips wisely.")
    } else if (travelDiff < -10) {
      insights.push("✈️ Travel spending is down — nice savings on transportation.")
    }
  } else if (travelCurrent > 0) {
    insights.push("✈️ Travel expenses appeared this month. Track them to avoid surprises.")
  }

  if (totalLast > 0) {
    const totalDiff = ((totalCurrent - totalLast) / totalLast) * 100
    if (totalDiff > 20) {
      insights.push("📈 Overall spending jumped this month. Review categories to stay on track.")
    } else if (totalDiff < -20) {
      insights.push("📉 Great job keeping expenses lower than last month.")
    }
  }

  insightsElement.innerHTML =
    insights.length > 0
      ? insights.map((text) => `<li>${text}</li>`).join("")
      : "<li>Everything looks steady compared to last month.</li>"
}

function sumByCategory(expenseList, category) {
  return expenseList.filter((expense) => expense.category === category).reduce((sum, expense) => sum + expense.amount, 0)
}

function updateBadges(totalExpense) {
  const budgetCard = document.getElementById("badgeBudgetSaver")
  const smartCard = document.getElementById("badgeSmartSpender")
  const noSpendCard = document.getElementById("badgeNoSpend")
  const statusLabel = document.getElementById("badgeStatusLabel")
  if (!budgetCard || !smartCard || !noSpendCard || !statusLabel) {
    return
  }

  const badges = []

  const budgetSaverUnlocked = monthlyBudget > 0 && totalExpense <= monthlyBudget * 0.8
  setBadgeState(budgetCard, document.getElementById("budgetSaverStatus"), budgetSaverUnlocked)
  if (budgetSaverUnlocked) badges.push("Budget Saver")

  const shoppingTotal = expenses.filter((expense) => expense.category === "Shopping").reduce((sum, expense) => sum + expense.amount, 0)
  const smartSpenderUnlocked = totalExpense > 0 && shoppingTotal / totalExpense <= 0.2
  setBadgeState(smartCard, document.getElementById("smartSpenderStatus"), smartSpenderUnlocked)
  if (smartSpenderUnlocked) badges.push("Smart Spender")

  const noSpendUnlocked = hasNoSpendDayThisMonth()
  setBadgeState(noSpendCard, document.getElementById("noSpendStatus"), noSpendUnlocked)
  if (noSpendUnlocked) badges.push("No Spend Day")

  const unlockedCount = badges.length
  statusLabel.textContent =
    unlockedCount === 0
      ? "Keep tracking to unlock badges."
      : `${unlockedCount}/3 badges unlocked: ${badges.join(", ")}`
}

function setBadgeState(card, pill, unlocked) {
  if (!card || !pill) return
  if (unlocked) {
    card.classList.add("unlocked")
    pill.textContent = "Unlocked"
    pill.style.background = "rgba(34,197,94,0.15)"
    pill.style.color = "#22c55e"
  } else {
    card.classList.remove("unlocked")
    pill.textContent = "Locked"
    pill.style.background = "rgba(148,163,184,0.2)"
    pill.style.color = "var(--text-secondary)"
  }
}

function hasNoSpendDayThisMonth() {
  if (!expenses.length) return false

  const now = new Date()
  const currentMonth = now.getMonth()
  const currentYear = now.getFullYear()
  const today = now.getDate()

  const daysWithExpense = new Set(
    expenses
      .map((expense) => new Date(expense.date))
      .filter((date) => date.getMonth() === currentMonth && date.getFullYear() === currentYear)
      .map((date) => date.getDate()),
  )

  if (daysWithExpense.size === 0) {
    return false
  }

  for (let day = 1; day <= today; day++) {
    if (!daysWithExpense.has(day)) {
      return true
    }
  }

  return false
}

function updateWelcomeMessage() {
  const welcomeHeading = document.getElementById("welcomeMessageHeading")
  const welcomeSubtext = document.getElementById("welcomeMessageSubtext")
  if (!welcomeHeading) return

  const storedName = localStorage.getItem("userName") || localStorage.getItem("registeredName")
  const greetingText = storedName ? `Welcome, ${storedName}!` : "Welcome!"

  if (welcomeSubtext) {
    welcomeSubtext.textContent = storedName
      ? "Here is your personalized financial snapshot for today."
      : "Stay on top of your finances with a tailored snapshot."
  }

  if (welcomeHeading.dataset.lastGreeting === greetingText) {
    return
  }

  welcomeHeading.dataset.lastGreeting = greetingText
  welcomeHeading.classList.remove("typewriter")
  void welcomeHeading.offsetWidth
  welcomeHeading.textContent = greetingText
  welcomeHeading.classList.add("typewriter")
}

// ============================================
// VOICE INPUT (SPEECH TO TEXT)
// ============================================
function startVoiceInput() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SpeechRecognition) {
    alert("Speech recognition is not supported in this browser. Please try Chrome on desktop.")
    return
  }

  const recognition = new SpeechRecognition()
  recognition.lang = "en-IN"
  recognition.interimResults = false
  recognition.maxAlternatives = 1

  const voiceButton = document.getElementById("voiceInputButton")
  if (voiceButton) {
    voiceButton.disabled = true
    voiceButton.innerHTML = '<i class="fas fa-circle-notch fa-spin mr-2"></i> Listening...'
  }

  recognition.start()

  recognition.onerror = (event) => {
    console.error("Voice input error", event)
    alert("Unable to capture voice input. Please try again.")
  }

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript
    applyVoiceTranscript(transcript)
  }

  recognition.onend = () => {
    if (voiceButton) {
      voiceButton.disabled = false
      voiceButton.innerHTML = '<i class="fas fa-microphone mr-2"></i> Voice Input'
    }
  }
}

function applyVoiceTranscript(transcript) {
  const { title, amount, category, date } = parseVoiceTranscript(transcript)
  const titleInput = document.getElementById("expenseTitle")
  const amountInput = document.getElementById("expenseAmount")
  const categorySelect = document.getElementById("expenseCategory")
  const dateInput = document.getElementById("expenseDate")

  if (titleInput && title) {
    titleInput.value = title
  }
  if (amountInput && amount) {
    amountInput.value = amount
  }
  if (categorySelect && category) {
    categorySelect.value = category
  }
  if (dateInput) {
    if (date) {
      dateInput.value = date.toISOString().slice(0, 10)
    } else if (!dateInput.value) {
      dateInput.valueAsDate = new Date()
    }
  }

  if (!amount || !category) {
    console.info("Voice input transcript:", transcript)
  }
}

function parseVoiceTranscript(transcript) {
  const lower = transcript.toLowerCase()
  const categoryKeywords = {
    Food: ["food", "meal", "snack", "restaurant", "breakfast", "lunch", "dinner"],
    Travel: ["travel", "cab", "uber", "bus", "flight", "train", "fuel", "petrol", "diesel", "metro"],
    Shopping: ["shopping", "amazon", "mall", "clothes", "grocery", "purchase", "buy"],
    Other: ["other", "misc", "bill", "payment"],
  }

  let category = null
  Object.entries(categoryKeywords).some(([label, keywords]) => {
    if (keywords.some((keyword) => lower.includes(keyword))) {
      category = label
      return true
    }
    return false
  })

  const amountMatch = lower.match(/(\d+(?:\.\d+)?)/)
  const amount = amountMatch ? Number(amountMatch[1]) : null

  let parsedDate = null
  if (lower.includes("yesterday")) {
    parsedDate = new Date()
    parsedDate.setDate(parsedDate.getDate() - 1)
  } else if (lower.includes("today")) {
    parsedDate = new Date()
  }

  let cleanedTitle = transcript.replace(/rupees?/gi, "").trim()
  if (amountMatch) {
    cleanedTitle = cleanedTitle.replace(amountMatch[0], "").trim()
  }

  return {
    title: cleanedTitle || transcript,
    amount,
    category,
    date: parsedDate,
  }
}

function viewReceipt(id) {
  const expense = expenses.find((item) => item.id === id)
  if (!expense || !expense.receipt) {
    alert("No receipt available for this expense.")
    return
  }

  const modalImage = document.getElementById("receiptModalImage")
  const modalTitle = document.getElementById("receiptModalTitle")
  const modalElement = document.getElementById("receiptModal")

  if (modalImage) {
    modalImage.src = expense.receipt
  }
  if (modalTitle) {
    modalTitle.textContent = `Receipt – ${expense.title}`
  }

  if (modalElement && window.bootstrap) {
    const modalInstance = window.bootstrap.Modal.getOrCreateInstance(modalElement)
    modalInstance.show()
  } else {
    const receiptWindow = window.open("", "_blank")
    receiptWindow.document.write(`<img src="${expense.receipt}" alt="Receipt for ${expense.title}" style="width:100%">`)
    receiptWindow.document.close()
  }
}

// ============================================
// UPDATE CATEGORY BREAKDOWN
// ============================================
function updateCategoryBreakdown() {
  const categories = ["Food", "Travel", "Shopping", "Other"]
  const categoryIcons = {
    Food: "🍔",
    Travel: "✈️",
    Shopping: "🛍️",
    Other: "📦",
  }
  const categoryColors = {
    Food: "bg-orange-100 text-orange-600",
    Travel: "bg-blue-100 text-blue-600",
    Shopping: "bg-pink-100 text-pink-600",
    Other: "bg-gray-100 text-gray-600",
  }

  const breakdownContainer = document.getElementById("categoryBreakdown")
  const fragment = document.createDocumentFragment()

  categories.forEach((category) => {
    const categoryTotal = expenses
      .filter((expense) => expense.category === category)
      .reduce((sum, expense) => sum + expense.amount, 0)

    const card = document.createElement("div")
    card.className = `p-4 rounded-lg ${categoryColors[category]} shadow-sm`
    card.innerHTML = `
            <div class="text-2xl mb-2">${categoryIcons[category]}</div>
            <div class="text-sm font-medium">${category}</div>
            <div class="text-lg font-bold">${formatCurrency(categoryTotal)}</div>
        `
    fragment.appendChild(card)
  })

  breakdownContainer.replaceChildren(fragment)
}

// ============================================
// UPDATE EXPENSE TABLE
// ============================================
function updateExpenseTable() {
  const tableBody = document.getElementById("expenseTableBody")
  const emptyState = document.getElementById("emptyState")

  // Show/hide empty state
  if (expenses.length === 0) {
    emptyState.classList.remove("hidden")
    tableBody.replaceChildren()
    return
  } else {
    emptyState.classList.add("hidden")
  }

  const sortedExpenses = [...expenses]

  if (amountSortOrder === "asc") {
    sortedExpenses.sort((a, b) => a.amount - b.amount || new Date(b.date) - new Date(a.date))
  } else if (amountSortOrder === "desc") {
    sortedExpenses.sort((a, b) => b.amount - a.amount || new Date(b.date) - new Date(a.date))
  } else {
    sortedExpenses.sort((a, b) => new Date(b.date) - new Date(a.date))
  }

  // Create table rows
  const fragment = document.createDocumentFragment()

  sortedExpenses.forEach((expense, index) => {
    const row = document.createElement("tr")
    row.innerHTML = `
            <td>${index + 1}</td>
            <td>${expense.title}</td>
            <td class="text-danger fw-bold">${formatCurrency(expense.amount)}</td>
            <td><span class="badge bg-primary">${expense.category}</span></td>
            <td>${window.formatDate(expense.date)}</td>
            <td>
              ${
                expense.receipt
                  ? `<button class="btn btn-sm btn-outline-secondary" onclick="window.viewReceipt(${expense.id})">
                        <i class="fas fa-receipt"></i> View Receipt
                    </button>`
                  : '<span class="text-muted">No receipt</span>'
              }
            </td>
            <td>
                <button class="btn btn-sm btn-danger" onclick="window.deleteExpense(${expense.id})">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </td>
        `
    fragment.appendChild(row)
  })

  tableBody.replaceChildren(fragment)
}

function updateMonthlyReport() {
  const monthLabel = document.getElementById("reportMonthLabel")
  const statusLabel = document.getElementById("reportStatus")
  const totalLabel = document.getElementById("reportTotalSpent")
  const topCategoryLabel = document.getElementById("reportTopCategory")
  const topDayLabel = document.getElementById("reportTopDay")
  const pieCanvas = document.getElementById("monthlyReportPie")
  const barCanvas = document.getElementById("monthlyReportBar")

  if (!monthLabel || !statusLabel || !totalLabel || !topCategoryLabel || !topDayLabel) {
    return
  }

  if (expenses.length === 0) {
    monthLabel.textContent = "No data yet"
    statusLabel.textContent = "Complete a month of tracking to see insights."
    totalLabel.textContent = formatCurrency(0)
    topCategoryLabel.textContent = "—"
    topDayLabel.textContent = "—"
    updateMonthlyReportCharts(pieCanvas, barCanvas, ["No data"], [1], [], [])
    return
  }

  const monthGroups = expenses.reduce((acc, expense) => {
    const key = getMonthKey(expense.date)
    if (!acc[key]) {
      acc[key] = []
    }
    acc[key].push(expense)
    return acc
  }, {})

  const monthKeys = Object.keys(monthGroups)
  if (!monthKeys.length) {
    return
  }

  monthKeys.sort()
  const currentMonthKey = getMonthKey(new Date())
  const completedMonthKeys = monthKeys.filter((key) => key < currentMonthKey)

  if (!completedMonthKeys.length) {
    monthLabel.textContent = "Report coming soon"
    statusLabel.textContent = "Finish the current month to unlock automatic insights."
    totalLabel.textContent = formatCurrency(0)
    topCategoryLabel.textContent = "—"
    topDayLabel.textContent = "—"
    updateMonthlyReportCharts(pieCanvas, barCanvas, ["No data"], [1], [], [])
    return
  }

  const targetKey = completedMonthKeys[completedMonthKeys.length - 1]
  const monthData = monthGroups[targetKey]
  const totalSpent = monthData.reduce((sum, expense) => sum + expense.amount, 0)
  const categoryTotals = monthData.reduce((acc, expense) => {
    acc[expense.category] = (acc[expense.category] || 0) + expense.amount
    return acc
  }, {})
  const dayTotals = monthData.reduce((acc, expense) => {
    const key = new Date(expense.date).toISOString().slice(0, 10)
    acc[key] = (acc[key] || 0) + expense.amount
    return acc
  }, {})

  const topCategoryEntry = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0]
  const topDayEntry = Object.entries(dayTotals).sort((a, b) => b[1] - a[1])[0]

  monthLabel.textContent = formatMonthLabel(targetKey)
  statusLabel.textContent = `Based on ${monthData.length} transactions.`
  totalLabel.textContent = formatCurrency(totalSpent)
  topCategoryLabel.textContent = topCategoryEntry
    ? `${topCategoryEntry[0]} (${formatCurrency(topCategoryEntry[1])})`
    : "—"
  topDayLabel.textContent = topDayEntry
    ? `${formatDate(topDayEntry[0])} (${formatCurrency(topDayEntry[1])})`
    : "—"

  const pieLabels = Object.keys(categoryTotals)
  const pieValues = Object.values(categoryTotals)
  const barLabels = Object.keys(dayTotals)
    .sort()
    .map((date) => formatDate(date))
  const barValues = Object.keys(dayTotals)
    .sort()
    .map((date) => dayTotals[date])

  updateMonthlyReportCharts(pieCanvas, barCanvas, pieLabels.length ? pieLabels : ["No data"], pieValues.length ? pieValues : [1], barLabels, barValues)
}

function updateMonthlyReportCharts(pieCanvas, barCanvas, pieLabels, pieValues, barLabels = [], barValues = []) {
  if (pieCanvas) {
    if (!monthlyReportPieChart) {
      monthlyReportPieChart = new window.Chart(pieCanvas.getContext("2d"), {
        type: "doughnut",
        data: {
          labels: pieLabels,
          datasets: [
            {
              data: pieValues,
              backgroundColor: ["#6366f1", "#ec4899", "#14b8a6", "#f97316", "#a855f7"],
              borderWidth: 0,
            },
          ],
        },
        options: {
          plugins: { legend: { position: "bottom" } },
        },
      })
    } else {
      monthlyReportPieChart.data.labels = pieLabels
      monthlyReportPieChart.data.datasets[0].data = pieValues
      monthlyReportPieChart.update()
    }
  }

  if (barCanvas) {
    if (!monthlyReportBarChart) {
      monthlyReportBarChart = new window.Chart(barCanvas.getContext("2d"), {
        type: "bar",
        data: {
          labels: barLabels,
          datasets: [
            {
              label: "Daily spend",
              data: barValues,
              backgroundColor: "rgba(59, 130, 246, 0.7)",
              borderRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          plugins: {
            legend: { display: false },
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                callback: (value) => formatCurrency(value),
              },
            },
          },
        },
      })
    } else {
      monthlyReportBarChart.data.labels = barLabels
      monthlyReportBarChart.data.datasets[0].data = barValues
      monthlyReportBarChart.update()
    }
  }
}

// ============================================
// UPDATE CHARTS
// ============================================
function updateCharts() {
  window.updatePieChart()
  window.updateBarChart()
  window.animateChartSections()
}

// Update Pie Chart (Category Distribution)
function updatePieChart() {
  const canvas = document.getElementById("categoryPieChart")
  if (!canvas) {
    return
  }

  const ctx = canvas.getContext("2d")

  // Calculate category totals
  const categoryData = {
    Food: 0,
    Travel: 0,
    Shopping: 0,
    Other: 0,
  }

  expenses.forEach((expense) => {
    categoryData[expense.category] += expense.amount
  })

  // Prepare chart data
  const data = {
    labels: Object.keys(categoryData),
    datasets: [
      {
        data: Object.values(categoryData),
        backgroundColor: ["#FF6384", "#36A2EB", "#FFCE56", "#4BC0C0"],
        borderWidth: 2,
        borderColor: "#fff",
      },
    ],
  }

  if (!categoryPieChart) {
    categoryPieChart = new window.Chart(ctx, {
      type: "pie",
      data,
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              padding: 15,
              font: {
                size: 12,
              },
            },
          },
          tooltip: {
            callbacks: {
              label: (context) => `${context.label}: ${formatCurrency(context.parsed)}`,
            },
          },
        },
      },
    })
    return
  }

  categoryPieChart.data.labels = data.labels
  categoryPieChart.data.datasets[0].data = data.datasets[0].data
  categoryPieChart.update()
}

// Update Bar Chart (Monthly Expenses)
function updateBarChart() {
  const canvas = document.getElementById("monthlyBarChart")
  if (!canvas) {
    return
  }

  const ctx = canvas.getContext("2d")

  // Get last 6 months
  const months = []
  const monthlyTotals = []

  for (let i = 5; i >= 0; i--) {
    const date = new Date()
    date.setMonth(date.getMonth() - i)
    const monthYear = date.toLocaleString("default", { month: "short", year: "numeric" })
    months.push(monthYear)

    // Calculate total for this month
    const monthTotal = expenses
      .filter((expense) => {
        const expenseDate = new Date(expense.date)
        return expenseDate.getMonth() === date.getMonth() && expenseDate.getFullYear() === date.getFullYear()
      })
      .reduce((sum, expense) => sum + expense.amount, 0)

    monthlyTotals.push(monthTotal)
  }

  // Prepare chart data
  const data = {
    labels: months,
    datasets: [
      {
        label: "Monthly Expenses",
        data: monthlyTotals,
        backgroundColor: "rgba(54, 162, 235, 0.6)",
        borderColor: "rgba(54, 162, 235, 1)",
        borderWidth: 2,
        borderRadius: 5,
      },
    ],
  }

  if (!monthlyBarChart) {
    monthlyBarChart = new window.Chart(ctx, {
      type: "bar",
      data,
      options: {
        responsive: true,
        maintainAspectRatio: true,
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (value) => formatCurrency(value),
            },
          },
        },
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            callbacks: {
              label: (context) => `Total: ${formatCurrency(context.parsed.y)}`,
            },
          },
        },
      },
    })
    return
  }

  monthlyBarChart.data.labels = data.labels
  monthlyBarChart.data.datasets[0].data = data.datasets[0].data
  monthlyBarChart.update()
}

function animateChartSections() {
  const chartCards = document.querySelectorAll(".card-custom canvas")
  chartCards.forEach((canvas, index) => {
    canvas.style.opacity = 0
    canvas.style.transform = "translateY(12px)"
    setTimeout(() => {
      canvas.style.transition = "opacity 0.4s ease, transform 0.4s ease"
      canvas.style.opacity = 1
      canvas.style.transform = "translateY(0)"
    }, 100 * index)
  })
}

// ============================================
// LOCALSTORAGE FUNCTIONS
// ============================================
function saveExpensesToStorage() {
  localStorage.setItem("expenses", JSON.stringify(expenses))
}

function loadExpensesFromStorage() {
  const storedExpenses = localStorage.getItem("expenses")
  if (storedExpenses) {
    expenses = JSON.parse(storedExpenses)
  }
}

// ============================================
// THEME TOGGLE FUNCTIONALITY
// ============================================
function toggleTheme() {
  const body = document.body
  const themeIcon = document.getElementById("themeIcon")

  body.classList.toggle("dark-mode")

  // Update icon
  if (body.classList.contains("dark-mode")) {
    themeIcon.classList.remove("fa-moon")
    themeIcon.classList.add("fa-sun")
    localStorage.setItem("theme", "dark")
  } else {
    themeIcon.classList.remove("fa-sun")
    themeIcon.classList.add("fa-moon")
    localStorage.setItem("theme", "light")
  }

  // Update charts and UI to match theme
  queueDashboardUpdate()
}

function handleLogout() {
  localStorage.removeItem("isLoggedIn")
  localStorage.removeItem("rememberEmail")
  localStorage.removeItem("currentUserName")
  window.location.href = "/"
}

function setAmountSortOrder(order) {
  amountSortOrder = order === "asc" ? "asc" : "desc"
  queueDashboardUpdate()
}

function handleBudgetSave(event) {
  event.preventDefault()
  const budgetInput = document.getElementById("budgetInput")
  const value = Number.parseFloat(budgetInput.value)

  if (Number.isNaN(value) || value <= 0) {
    alert("Please enter a valid budget greater than 0.")
    return
  }

  monthlyBudget = value
  localStorage.setItem("monthlyBudget", value.toString())
  queueDashboardUpdate()
}

function getReportRangeLabel() {
  if (expenses.length === 0) {
    return "Expense Report"
  }

  const dates = expenses.map((expense) => new Date(expense.date)).sort((a, b) => a - b)
  const minDate = dates[0]
  const maxDate = dates[dates.length - 1]
  const diffDays = (maxDate - minDate) / (1000 * 60 * 60 * 24)

  if (diffDays <= 1) {
    return "Daily expense report"
  }
  if (diffDays <= 7) {
    return "Weekly expense report"
  }
  if (diffDays <= 31) {
    return "Monthly expense report"
  }
  return "Expense report"
}

function exportExpensesToCSV() {
  if (expenses.length === 0) {
    alert("No expenses to export.")
    return
  }

  const header = ["Title", "Amount (INR)", "Category", "Date"]
  const rows = expenses.map((expense) => [
    expense.title,
    expense.amount.toFixed(2),
    expense.category,
    window.formatDate(expense.date),
  ])

  const csvContent = [header, ...rows]
    .map((row) =>
      row
        .map((value) => {
          const stringValue = value.toString().replace(/"/g, '""')
          return `"${stringValue}"`
        })
        .join(","),
    )
    .join("\n")

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `expenses-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function loadJsPdfLibrary() {
  if (jsPdfLibPromise) {
    return jsPdfLibPromise
  }

  jsPdfLibPromise = new Promise((resolve, reject) => {
    if (window.jspdf) {
      resolve(window.jspdf)
      return
    }

    const script = document.createElement("script")
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"
    script.onload = () => resolve(window.jspdf)
    script.onerror = () => reject(new Error("Unable to load PDF library."))
    document.head.appendChild(script)
  })

  return jsPdfLibPromise
}

async function exportExpensesToPDF() {
  if (expenses.length === 0) {
    alert("No expenses to export.")
    return
  }

  try {
    const jsPdfLib = await loadJsPdfLibrary()
    const { jsPDF } = jsPdfLib
    const doc = new jsPDF("p", "pt", "a4")

    const margin = 48
    let cursorY = margin
    const pageHeight = doc.internal.pageSize.getHeight()

    const ensureSpace = (needed = 0) => {
      if (cursorY + needed > pageHeight - margin) {
        doc.addPage()
        cursorY = margin
      }
    }

    const rangeLabel = getReportRangeLabel()
    const totalAmount = expenses.reduce((sum, expense) => sum + expense.amount, 0)
    const averageSpend = totalAmount / expenses.length
    const categoryStats = expenses.reduce((acc, expense) => {
      if (!acc[expense.category]) {
        acc[expense.category] = { amount: 0, count: 0 }
      }
      acc[expense.category].amount += expense.amount
      acc[expense.category].count += 1
      return acc
    }, {})
    const sortedCategories = Object.entries(categoryStats).sort((a, b) => b[1].amount - a[1].amount)
    const topCategory = sortedCategories[0]

    doc.setFillColor(20, 184, 166)
    doc.roundedRect(margin, cursorY - 20, 150, 28, 6, 6, "F")
    doc.setFontSize(10)
    doc.setTextColor(255, 255, 255)
    doc.text(rangeLabel.toUpperCase(), margin + 10, cursorY)

    doc.setTextColor(15, 23, 42)
    doc.setFontSize(22)
    doc.text("Expense Report", margin, (cursorY += 32))

    doc.setFontSize(12)
    doc.setTextColor(71, 85, 105)
    doc.text(rangeLabel, margin, (cursorY += 14))

    doc.setFontSize(11)
    doc.setTextColor(71, 85, 105)
    doc.text(`Generated on ${new Date().toLocaleString()}`, margin, (cursorY += 20))
    doc.text(`Total transactions: ${expenses.length}`, margin, (cursorY += 16))
    doc.text(`Total spend: ${formatCurrency(totalAmount)}`, margin, (cursorY += 16))

    cursorY += 24

    const summaryCards = [
      { label: "Total spend", value: formatCurrency(totalAmount) },
      { label: "Average spend", value: formatCurrency(averageSpend || 0) },
      {
        label: "Top category",
        value: topCategory ? `${topCategory[0]} (${formatCurrency(topCategory[1].amount)})` : "—",
      },
    ]

    const cardWidth = 150
    const cardHeight = 60
    const gap = 16

    ensureSpace(cardHeight + 32)
    summaryCards.forEach((card, index) => {
      const x = margin + index * (cardWidth + gap)
      doc.setFillColor(248, 250, 252)
      doc.roundedRect(x, cursorY, cardWidth, cardHeight, 10, 10, "F")
      doc.setTextColor(100, 116, 139)
      doc.setFontSize(10)
      doc.text(card.label.toUpperCase(), x + 12, cursorY + 18)
      doc.setTextColor(15, 23, 42)
      doc.setFontSize(14)
      doc.text(card.value, x + 12, cursorY + 40, { maxWidth: cardWidth - 24 })
    })

    cursorY += cardHeight + 32

    if (sortedCategories.length) {
      const estimatedCategoryHeight = (Math.min(sortedCategories.length, 6) + 1) * 22 + 40
      ensureSpace(estimatedCategoryHeight)

      doc.setTextColor(15, 23, 42)
      doc.setFontSize(14)
      doc.text("Category snapshot", margin, cursorY)
      cursorY += 12

      const categoryHeaders = ["Category", "Transactions", "Amount"]
      const categoryColumnWidths = [180, 120, 120]
      const categoryTableWidth = categoryColumnWidths.reduce((sum, w) => sum + w, 0)

      const drawCategoryRow = (values, { header = false } = {}) => {
        const rowHeight = 22
        if (header) {
          doc.setFillColor(226, 232, 240)
          doc.rect(margin, cursorY, categoryTableWidth, rowHeight, "F")
        } else {
          doc.rect(margin, cursorY, categoryTableWidth, rowHeight, "S")
        }

        let x = margin + 8
        values.forEach((value, index) => {
          const colWidth = categoryColumnWidths[index]
          doc.setFontSize(header ? 11 : 10)
          doc.setTextColor(header ? 15 : 71, header ? 23 : 85, header ? 42 : 105)
          doc.text(String(value), x, cursorY + rowHeight / 1.5, { maxWidth: colWidth - 16 })
          x += colWidth
        })
        cursorY += rowHeight
      }

      drawCategoryRow(categoryHeaders, { header: true })
      sortedCategories.slice(0, 6).forEach(([category, stats]) => {
        drawCategoryRow([category, stats.count, formatCurrency(stats.amount)])
      })

      cursorY += 24
    }

    const headers = ["#", "Title", "Amount", "Category", "Date"]
    const columnWidths = [30, 180, 90, 90, 120]

    const totalTableWidth = columnWidths.reduce((sum, w) => sum + w, 0)

    const drawRow = (values, { header = false, shaded = false } = {}) => {
      const rowHeight = 24
      if (header) {
        doc.setFillColor(226, 232, 240)
        doc.rect(margin, cursorY, totalTableWidth, rowHeight, "F")
      } else if (shaded) {
        doc.setFillColor(248, 250, 252)
        doc.rect(margin, cursorY, totalTableWidth, rowHeight, "F")
      } else {
        doc.rect(margin, cursorY, totalTableWidth, rowHeight, "S")
      }
      let x = margin + 8
      values.forEach((value, index) => {
        const colWidth = columnWidths[index]
        doc.text(String(value), x, cursorY + rowHeight / 1.5, { maxWidth: colWidth - 16 })
        x += colWidth
      })
      cursorY += rowHeight
    }

    ensureSpace(40)
    doc.setFontSize(11)
    doc.setTextColor(15, 23, 42)
    drawRow(headers, { header: true })

    expenses.forEach((expense, index) => {
      if (cursorY > doc.internal.pageSize.getHeight() - margin) {
        doc.addPage()
        cursorY = margin
        drawRow(headers, { header: true })
      }

      drawRow(
        [index + 1, expense.title, formatCurrency(expense.amount), expense.category, window.formatDate(expense.date)],
        { shaded: index % 2 === 0 },
      )
    })

    const pageCount = doc.internal.getNumberOfPages()
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i)
      const pageHeight = doc.internal.pageSize.getHeight()
      doc.setFontSize(9)
      doc.setTextColor(148, 163, 184)
      doc.text("Generated by Smart Expense Tracker", margin, pageHeight - 24)
      doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.getWidth() - margin, pageHeight - 24, {
        align: "right",
      })
    }

    doc.save(`expense-report-${new Date().toISOString().slice(0, 10)}.pdf`)
  } catch (error) {
    console.error(error)
    alert("Unable to export PDF right now. Please try again.")
  }
}

function loadTheme() {
  const savedTheme = getSavedTheme() || "light"
  applyTheme(savedTheme)
}

function applyTheme(theme) {
  const body = document.body
  body.classList.remove(
    "theme-dark",
    "theme-purple",
    "theme-aqua",
    "theme-orange",
    "theme-neon",
    "theme-purple-gradient",
    "theme-glass",
    "theme-minimal",
  )

  switch (theme) {
    case "dark":
      body.classList.add("theme-dark")
      break
    case "purple":
      body.classList.add("theme-purple")
      break
    case "aqua":
      body.classList.add("theme-aqua")
      break
    case "orange":
      body.classList.add("theme-orange")
      break
    case "neon":
      body.classList.add("theme-neon")
      break
    case "purple-gradient":
      body.classList.add("theme-purple-gradient")
      break
    case "glass":
      body.classList.add("theme-glass")
      break
    case "minimal":
      body.classList.add("theme-minimal")
      break
    default:
      break
  }

  localStorage.setItem("theme", theme)
  const userThemeKey = getUserThemeKey()
  if (userThemeKey) {
    localStorage.setItem(userThemeKey, theme)
  }
}

function getSavedTheme() {
  const userThemeKey = getUserThemeKey()
  if (userThemeKey) {
    const userTheme = localStorage.getItem(userThemeKey)
    if (userTheme) return userTheme
  }
  return localStorage.getItem("theme")
}

function getUserThemeKey() {
  const userName = localStorage.getItem("userName") || localStorage.getItem("registeredName")
  return userName ? `theme_${userName.toLowerCase()}` : null
}

function updateThemeSelection(theme) {
  const themeButtons = document.querySelectorAll(".theme-swatch")
  themeButtons.forEach((button) => {
    if (button.getAttribute("data-theme") === theme) {
      button.classList.add("selected")
    } else {
      button.classList.remove("selected")
    }
  })
}

// ============================================
// UTILITY FUNCTIONS
// ============================================
function formatCurrency(value) {
  return currencyFormatter.format(Number(value) || 0)
}

function formatDate(dateString) {
  const date = new Date(dateString)
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

function getMonthKey(dateInput) {
  const date = new Date(dateInput)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
}

function formatMonthLabel(monthKey) {
  const [year, month] = monthKey.split("-")
  const date = new Date(Number(year), Number(month) - 1, 1)
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" })
}

// Assign functions to window object to avoid undeclared variable errors
window.loadExpensesFromStorage = loadExpensesFromStorage
window.setupEventListeners = setupEventListeners
window.loadTheme = loadTheme
window.updateDashboard = updateDashboard
window.queueDashboardUpdate = queueDashboardUpdate
window.handleAddExpense = handleAddExpense
window.deleteExpense = deleteExpense
window.updateCharts = updateCharts
window.updatePieChart = updatePieChart
window.updateBarChart = updateBarChart
window.saveExpensesToStorage = saveExpensesToStorage
window.formatDate = formatDate
window.formatCurrency = formatCurrency
window.handleLogout = handleLogout
window.setAmountSortOrder = setAmountSortOrder
window.exportExpensesToPDF = exportExpensesToPDF
window.exportExpensesToCSV = exportExpensesToCSV
window.handleBudgetSave = handleBudgetSave
window.applyTheme = applyTheme
window.viewReceipt = viewReceipt
window.updateMonthlyReport = updateMonthlyReport
