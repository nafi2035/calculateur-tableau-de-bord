// ============================================================
// 1. ÉTAT GLOBAL
// ============================================================
let transactions = [];
let chartDoughnut = null;
let chartBar = null;
let currentFilter = 'toutes';
let currentSearch = '';
let currentDate = '';

// ============================================================
// 2. RÉFÉRENCES DOM
// ============================================================
const form = document.getElementById('transactionForm');
const descriptionInput = document.getElementById('description');
const montantInput = document.getElementById('montant');
const categorieSelect = document.getElementById('categorie');
const dateInput = document.getElementById('dateTransaction');

const totalEl = document.getElementById('total');
const totalVentesEl = document.getElementById('totalVentes');
const totalDepensesEl = document.getElementById('totalDepenses');
const nbTransactionsEl = document.getElementById('nbTransactions');

const catVentesEl = document.getElementById('catVentes');
const catAchatsEl = document.getElementById('catAchats');
const catFraisEl = document.getElementById('catFrais');
const catAutreEl = document.getElementById('catAutre');

const filterCategorie = document.getElementById('filterCategorie');
const searchInput = document.getElementById('searchInput');
const filterDate = document.getElementById('filterDate');
const clearFiltersBtn = document.getElementById('clearFilters');
const listCount = document.getElementById('listCount');

const listEl = document.getElementById('transactionList');
const ctxDoughnut = document.getElementById('chartDoughnut').getContext('2d');
const ctxBar = document.getElementById('chartBar').getContext('2d');

const themeToggle = document.getElementById('themeToggle');
const exportBtn = document.getElementById('exportCsv');
const exportPdfBtn = document.getElementById('exportPdf');
const importBtn = document.getElementById('importCsv');

// ============================================================
// 3. TOAST NOTIFICATIONS
// ============================================================
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('toast-out');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ============================================================
// 4. SAUVEGARDE / CHARGEMENT
// ============================================================
function loadFromStorage() {
    const stored = localStorage.getItem('transactions_pro_v2');
    if (stored) {
        try {
            transactions = JSON.parse(stored);
        } catch (e) {
            transactions = [];
        }
    }
    if (localStorage.getItem('darkMode_v2') === 'true') {
        document.body.classList.add('dark-mode');
        themeToggle.textContent = '☀️';
    }
}

function saveToStorage() {
    localStorage.setItem('transactions_pro_v2', JSON.stringify(transactions));
}

// ============================================================
// 5. GESTION DES TRANSACTIONS (CRUD)
// ============================================================
function addTransaction(description, montant, categorie, date) {
    const transaction = {
        id: Date.now(),
        description: description.trim(),
        montant: parseFloat(montant),
        categorie: categorie,
        date: date || new Date().toLocaleDateString('fr-FR')
    };
    transactions.push(transaction);
    saveToStorage();
    renderAll();
    showToast(`✅ Transaction ajoutée : ${transaction.description}`, 'success');
}

function deleteTransaction(id) {
    if (!confirm('Supprimer cette transaction ?')) return;
    const t = transactions.find(t => t.id === id);
    transactions = transactions.filter(t => t.id !== id);
    saveToStorage();
    renderAll();
    showToast(`🗑️ Transaction supprimée : ${t.description}`, 'info');
}

function editTransaction(id) {
    const transaction = transactions.find(t => t.id === id);
    if (!transaction) return;

    const newDesc = prompt('Description :', transaction.description);
    if (newDesc === null) return;
    const newMontant = prompt('Montant (€) :', transaction.montant);
    if (newMontant === null) return;
    const newCategorie = prompt('Catégorie (vente/achat/frais/autre) :', transaction.categorie);
    if (newCategorie === null) return;

    const montantValide = parseFloat(newMontant);
    if (isNaN(montantValide)) {
        showToast('❌ Montant invalide', 'error');
        return;
    }

    transaction.description = newDesc.trim();
    transaction.montant = montantValide;
    transaction.categorie = newCategorie.trim().toLowerCase();
    saveToStorage();
    renderAll();
    showToast(`✏️ Transaction modifiée : ${transaction.description}`, 'info');
}

// ============================================================
// 6. FILTRES
// ============================================================
function getFilteredTransactions() {
    let filtered = [...transactions];

    if (currentFilter !== 'toutes') {
        filtered = filtered.filter(t => t.categorie === currentFilter);
    }

    if (currentSearch.trim() !== '') {
        const search = currentSearch.trim().toLowerCase();
        filtered = filtered.filter(t =>
            t.description.toLowerCase().includes(search)
        );
    }

    if (currentDate) {
        const dateLimite = new Date(currentDate);
        filtered = filtered.filter(t => {
            const [day, month, year] = t.date.split('/');
            const tDate = new Date(year, month - 1, day);
            return tDate >= dateLimite;
        });
    }

    return filtered;
}

// ============================================================
// 7. CALCULS
// ============================================================
function calculerStatistiques(data) {
    const total = data.reduce((sum, t) => sum + t.montant, 0);
    const totalVentes = data.filter(t => t.categorie === 'vente').reduce((sum, t) => sum + t.montant, 0);
    const totalDepenses = data.filter(t => t.categorie === 'achat' || t.categorie === 'frais').reduce((sum, t) => sum + t.montant, 0);
    const nbTransactions = data.length;

    const catVentes = data.filter(t => t.categorie === 'vente').reduce((s, t) => s + t.montant, 0);
    const catAchats = data.filter(t => t.categorie === 'achat').reduce((s, t) => s + t.montant, 0);
    const catFrais = data.filter(t => t.categorie === 'frais').reduce((s, t) => s + t.montant, 0);
    const catAutre = data.filter(t => t.categorie === 'autre').reduce((s, t) => s + t.montant, 0);

    return { total, totalVentes, totalDepenses, nbTransactions, catVentes, catAchats, catFrais, catAutre };
}

// ============================================================
// 8. RENDU STATISTIQUES
// ============================================================
function renderStats(data) {
    const stats = calculerStatistiques(data);
    totalEl.textContent = stats.total.toFixed(2) + ' €';
    totalVentesEl.textContent = stats.totalVentes.toFixed(2) + ' €';
    totalDepensesEl.textContent = stats.totalDepenses.toFixed(2) + ' €';
    nbTransactionsEl.textContent = stats.nbTransactions;

    catVentesEl.textContent = `Ventes: ${stats.catVentes.toFixed(2)} €`;
    catAchatsEl.textContent = `Achats: ${stats.catAchats.toFixed(2)} €`;
    catFraisEl.textContent = `Frais: ${stats.catFrais.toFixed(2)} €`;
    catAutreEl.textContent = `Autre: ${stats.catAutre.toFixed(2)} €`;
}

// ============================================================
// 9. RENDU LISTE
// ============================================================
function renderList(data) {
    listCount.textContent = data.length + ' transaction(s)';

    if (data.length === 0) {
        listEl.innerHTML = '<li class="empty-message">Aucune transaction trouvée</li>';
        return;
    }

    const sorted = [...data].reverse();
    listEl.innerHTML = sorted.map(t => {
        const signe = t.montant >= 0 ? '+' : '';
        const classeMontant = t.montant >= 0 ? 'montant-positif' : 'montant-negatif';
        return `
            <li data-id="${t.id}">
                <div class="transaction-info">
                    <strong>${t.description}</strong>
                    <span class="badge ${t.categorie}">${t.categorie}</span>
                    <span class="transaction-date">${t.date}</span>
                </div>
                <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
                    <span class="${classeMontant}">${signe}${t.montant.toFixed(2)} €</span>
                    <div class="transaction-actions">
                        <button class="btn-action edit" data-id="${t.id}" title="Modifier">✏️</button>
                        <button class="btn-action delete" data-id="${t.id}" title="Supprimer">🗑️</button>
                    </div>
                </div>
            </li>
        `;
    }).join('');

    document.querySelectorAll('.btn-action.edit').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            editTransaction(parseInt(btn.dataset.id));
        });
    });

    document.querySelectorAll('.btn-action.delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteTransaction(parseInt(btn.dataset.id));
        });
    });
}

// ============================================================
// 10. RENDU GRAPHIQUES
// ============================================================
function renderCharts(data) {
    const categories = ['vente', 'achat', 'frais', 'autre'];
    const labels = ['Ventes', 'Achats', 'Frais', 'Autre'];
    const colors = ['#22c55e', '#ef4444', '#eab308', '#64748b'];

    const totals = categories.map(cat =>
        data.filter(t => t.categorie === cat).reduce((s, t) => s + t.montant, 0)
    );

    // Doughnut
    if (chartDoughnut) chartDoughnut.destroy();
    chartDoughnut = new Chart(ctxDoughnut, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: totals,
                backgroundColor: colors,
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 12,
                        usePointStyle: true,
                        pointStyle: 'circle'
                    }
                }
            }
        }
    });

    // Bar Chart (par mois)
    const moisLabels = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
    const moisData = moisLabels.map((_, idx) => {
        return data.filter(t => {
            const [day, month, year] = t.date.split('/');
            return parseInt(month) - 1 === idx;
        }).reduce((s, t) => s + t.montant, 0);
    });

    if (chartBar) chartBar.destroy();
    chartBar = new Chart(ctxBar, {
        type: 'bar',
        data: {
            labels: moisLabels,
            datasets: [{
                label: 'Total par mois (€)',
                data: moisData,
                backgroundColor: '#3b82f6',
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { callback: v => v + ' €' }
                }
            }
        }
    });
}

// ============================================================
// 11. RENDU COMPLET
// ============================================================
function renderAll() {
    const filtered = getFilteredTransactions();
    renderStats(filtered);
    renderList(filtered);
    renderCharts(filtered);
}

// ============================================================
// 12. EXPORTER CSV
// ============================================================
function exportCSV() {
    if (transactions.length === 0) {
        showToast('❌ Aucune transaction à exporter', 'error');
        return;
    }

    const headers = ['Description', 'Montant', 'Catégorie', 'Date'];
    const rows = transactions.map(t => [t.description, t.montant, t.categorie, t.date]);
    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `transactions_${new Date().toISOString().slice(0,10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    showToast('📥 CSV exporté avec succès', 'success');
}

// ============================================================
// 13. EXPORTER PDF
// ============================================================
function exportPDF() {
    if (transactions.length === 0) {
        showToast('❌ Aucune transaction à exporter', 'error');
        return;
    }
    const element = document.querySelector('main');
    html2pdf().from(element).save('tableau-de-bord.pdf');
    showToast('📄 PDF exporté avec succès', 'success');
}

// ============================================================
// 14. IMPORTER CSV
// ============================================================
function importCSV() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv';
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const lignes = e.target.result.split('\n');
                const headers = lignes[0].split(',');
                let count = 0;
                for (let i = 1; i < lignes.length; i++) {
                    const cols = lignes[i].split(',');
                    if (cols.length >= 3) {
                        const desc = cols[0].trim();
                        const montant = parseFloat(cols[1]);
                        const categorie = cols[2].trim().toLowerCase();
                        const date = cols[3]?.trim() || new Date().toLocaleDateString('fr-FR');
                        if (desc && !isNaN(montant) && ['vente', 'achat', 'frais', 'autre'].includes(categorie)) {
                            transactions.push({
                                id: Date.now() + count,
                                description: desc,
                                montant: montant,
                                categorie: categorie,
                                date: date
                            });
                            count++;
                        }
                    }
                }
                saveToStorage();
                renderAll();
                showToast(`📤 ${count} transaction(s) importée(s)`, 'success');
            } catch (error) {
                showToast('❌ Erreur lors de l\'import', 'error');
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

// ============================================================
// 15. THÈME
// ============================================================
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    themeToggle.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('darkMode_v2', isDark);
}

// ============================================================
// 16. ÉVÉNEMENTS
// ============================================================

// Formulaire
form.addEventListener('submit', function(e) {
    e.preventDefault();

    const description = descriptionInput.value.trim();
    const montant = parseFloat(montantInput.value);
    const categorie = categorieSelect.value;
    const date = dateInput.value ? new Date(dateInput.value).toLocaleDateString('fr-FR') : null;

    if (!description) {
        showToast('❌ Veuillez saisir une description', 'error');
        return;
    }
    if (isNaN(montant) || montant === 0) {
        showToast('❌ Veuillez saisir un montant valide', 'error');
        return;
    }

    addTransaction(description, montant, categorie, date);
    descriptionInput.value = '';
    montantInput.value = '';
    dateInput.value = '';
    descriptionInput.focus();
});

// Filtres
filterCategorie.addEventListener('change', function() {
    currentFilter = this.value;
    renderAll();
});

searchInput.addEventListener('input', function() {
    currentSearch = this.value;
    renderAll();
});

filterDate.addEventListener('change', function() {
    currentDate = this.value;
    renderAll();
});

clearFiltersBtn.addEventListener('click', function() {
    filterCategorie.value = 'toutes';
    searchInput.value = '';
    filterDate.value = '';
    currentFilter = 'toutes';
    currentSearch = '';
    currentDate = '';
    renderAll();
    showToast('🔍 Filtres réinitialisés', 'info');
});

// Thème
themeToggle.addEventListener('click', toggleTheme);

// Export/Import
exportBtn.addEventListener('click', exportCSV);
exportPdfBtn.addEventListener('click', exportPDF);
importBtn.addEventListener('click', importCSV);

// ============================================================
// 17. INITIALISATION
// ============================================================
loadFromStorage();
renderAll();

// Date par défaut
dateInput.value = new Date().toISOString().slice(0, 10);

// ============================================================
// 18. RACCOURCIS CLAVIER
// ============================================================
document.addEventListener('keydown', function(e) {
    if (e.ctrlKey && e.key === 'e') {
        e.preventDefault();
        exportCSV();
    }
    if (e.ctrlKey && e.key === 'p') {
        e.preventDefault();
        exportPDF();
    }
    if (e.key === 'Escape') {
        document.getElementById('searchInput').value = '';
        currentSearch = '';
        renderAll();
    }
});
