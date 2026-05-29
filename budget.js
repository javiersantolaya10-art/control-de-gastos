const LS_BUDGET_KEY = 'monthly_budget_app_v1'
const form = document.getElementById('budget-form')
const typeEl = document.getElementById('type')
const nameEl = document.getElementById('item-name')
const amountEl = document.getElementById('item-amount')
const dateEl = document.getElementById('item-date')
const categoryEl = document.getElementById('item-category')
const monthlyBudgetEl = document.getElementById('monthly-budget')
const savingGoalEl = document.getElementById('saving-goal')
const totalExpensesEl = document.getElementById('total-expenses')
const totalSavingsEl = document.getElementById('total-savings')
const netBalanceEl = document.getElementById('net-balance')
const savingPercentEl = document.getElementById('saving-percent')
const transactionList = document.getElementById('transaction-list')
const balanceCanvas = document.getElementById('balanceChart')
const expenseCanvas = document.getElementById('expenseChart')
const budgetInput = document.getElementById('budget-input')
const savingGoalInput = document.getElementById('saving-goal-input')
const updateGoalsBtn = document.getElementById('update-goals')

let budgetData = {
  budget: 1200,
  savingGoal: 300,
  entries: []
}

function loadBudget(){
  try{
    const saved = localStorage.getItem(LS_BUDGET_KEY)
    if(saved){
      budgetData = JSON.parse(saved)
    }
  }catch(e){
    console.warn('No se pudo leer budget de localStorage.', e)
  }
}

function saveBudget(){
  localStorage.setItem(LS_BUDGET_KEY, JSON.stringify(budgetData))
}

function formatCurrency(value){
  return new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(value)
}

function getTotals(){
  const expenses = budgetData.entries.filter(e => e.type === 'expense')
  const savings = budgetData.entries.filter(e => e.type === 'saving')
  const totalExpenses = expenses.reduce((sum,item) => sum + item.amount, 0)
  const totalSavings = savings.reduce((sum,item) => sum + item.amount, 0)
  const netBalance = budgetData.budget - totalExpenses + totalSavings
  const savingPercent = budgetData.budget > 0 ? Math.round((totalSavings / budgetData.budget) * 100) : 0
  return {totalExpenses, totalSavings, netBalance, savingPercent, expenses}
}

function updateHeadlines(){
  monthlyBudgetEl.textContent = formatCurrency(budgetData.budget)
  savingGoalEl.textContent = formatCurrency(budgetData.savingGoal)
  const totals = getTotals()
  totalExpensesEl.textContent = formatCurrency(totals.totalExpenses)
  totalSavingsEl.textContent = formatCurrency(totals.totalSavings)
  netBalanceEl.textContent = formatCurrency(totals.netBalance)
  savingPercentEl.textContent = `${totals.savingPercent}%`
}

function setGoalInputs(){
  budgetInput.value = budgetData.budget
  savingGoalInput.value = budgetData.savingGoal
}

function renderTransactions(){
  transactionList.innerHTML = ''
  const sorted = budgetData.entries.slice().sort((a,b) => new Date(b.date) - new Date(a.date))
  for(const entry of sorted){
    const row = document.createElement('tr')
    row.innerHTML = `
      <td>${entry.date}</td>
      <td>${entry.type === 'expense' ? 'Gasto' : 'Ahorro'}</td>
      <td>${entry.name}</td>
      <td>${formatCurrency(entry.amount)}</td>
    `
    transactionList.appendChild(row)
  }
}

let balanceChart = null
let expenseChart = null

function createCharts(){
  const totals = getTotals()
  const doughnutData = [totals.totalExpenses, totals.totalSavings]
  const doughnutLabels = ['Gastos', 'Ahorros']
  if(balanceChart) balanceChart.destroy()
  balanceChart = new Chart(balanceCanvas.getContext('2d'),{
    type:'doughnut',
    data:{labels:doughnutLabels,datasets:[{data:doughnutData,backgroundColor:['#ef4444','#16a34a'],borderWidth:0}]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom'}}}
  })

  const expenses = budgetData.entries.filter(entry => entry.type === 'expense')
  const categoryTotals = expenses.reduce((acc,item) => {
    const category = item.category || 'General'
    acc[category] = (acc[category] || 0) + item.amount
    return acc
  }, {})
  const categoryLabels = Object.keys(categoryTotals)
  const categoryValues = categoryLabels.map(label => categoryTotals[label])
  if(expenseChart) expenseChart.destroy()
  expenseChart = new Chart(expenseCanvas.getContext('2d'),{
    type:'bar',
    data:{labels:categoryLabels.length ? categoryLabels : ['Sin gastos'],datasets:[{label:'Gasto por categoría',data:categoryValues.length ? categoryValues : [0],backgroundColor:'#2563eb'}]},
    options:{responsive:true,maintainAspectRatio:false,scales:{y:{beginAtZero:true,ticks:{callback:value => `€${value}`}}}}
  })
}

function refreshApp(){
  updateHeadlines()
  renderTransactions()
  createCharts()
}

form.addEventListener('submit',(event) => {
  event.preventDefault()
  const type = typeEl.value
  const name = nameEl.value.trim()
  const amount = Number(amountEl.value)
  const date = dateEl.value
  const category = categoryEl.value
  if(!name || !amount || !date) return
  budgetData.entries.push({ type, name, amount, date, category: type === 'expense' ? category : 'Ahorro' })
  saveBudget()
  refreshApp()
  form.reset()
})

updateGoalsBtn.addEventListener('click',()=>{
  const newBudget = Number(budgetInput.value)
  const newGoal = Number(savingGoalInput.value)
  if(newBudget >= 0) budgetData.budget = newBudget
  if(newGoal >= 0) budgetData.savingGoal = newGoal
  saveBudget()
  refreshApp()
})

loadBudget()
setGoalInputs()
refreshApp()

window.budgetApp = { budgetData, refreshApp }
