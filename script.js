// ============================================================
// 1. ÉTAT GLOBAL
// ============================================================
let transactions = [];
let chartInstance = null;
let currentFilter = 'toutes';
let currentSearch = '';

// ============================================================
// 2. RÉFÉRENCES DOM
// ============================================================
const form = document.getElementById('transactionForm');
const descriptionInput = document.getElementById('description');
const montantInput = document.getElementById('montant');
const categorieSelect = document.getElementById('categorie');

const totalEl = document.getElementById('total');
const totalVentesEl = document.getElementById('totalVentes');
const totalDepensesEl = document.getElementById('totalDepenses');
const nbTransactionsEl = document.getElementById('nbTransactions');

const filterCategorie = document.getElementById('filterCategorie');
const searchInput = document.getElementById('searchInput');
const clearFiltersBtn = document.getElementById('clearFilters');
const listCount = document.getElementById('listCount');

const listEl = document.getElementById('transactionList');
const ctx = document.getElementById('myChart').getContext('2d');

const themeToggle = document.getElementById('themeToggle');
const exportBtn = document.getElementById('exportCsv');

// ============================================================
// 3. SAUVEGARDE / CHARGEMENT
// ============================================================
function loadFromStorage() {
    const stored = localStorage.getItem('transactions_pro');
    if (stored) {
        try {
            transactions = JSON.parse(stored);
        } catch (e) {
            transactions = [];
        }
    }
    // Charger le thème
    if (localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark-mode');
        themeToggle.textContent = '☀️';
    }
}

function saveToStorage() {
    localStorage.setItem('transactions_pro', JSON.stringify(transactions));
}

// ============================================================
// 4. GESTION DES TRANSACTIONS (CRUD)
// ============================================================
function addTransaction(description, montant, categorie) {
    const transaction = {
        id: Date.now(),
        description: description.trim(),
        montant: parseFloat(montant),
        categorie: categorie,
        date: new Date().toLocaleDateString('fr-FR')
    };
    transactions.push(transaction);
    saveToStorage();
    renderAll();
}

function deleteTransaction(id) {
    if (!confirm('Supprimer cette transaction ?')) return;
    transactions = transactions.filter(t => t.id !== id);
    saveToStorage();
    renderAll();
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
        alert('Montant invalide');
        return;
    }

    transaction.description = newDesc.trim();
    transaction.montant = montantValide;
    transaction.categorie = newCategorie.trim().toLowerCase();
    saveToStorage();
    renderAll();
}

// ============================================================
// 5. FILTRES ET RECHERCHE
// ============================================================
function getFilteredTransactions() {
    let filtered = [...transactions];

    // Filtre par catégorie
    if (currentFilter !== 'toutes') {
        filtered = filtered.filter(t => t.categorie === currentFilter);
    }

    // Recherche textuelle
    if (currentSearch.trim() !== '') {
        const search = currentSearch.trim().toLowerCase();
        filtered = filtered.filter(t =>
            t.description.toLowerCase().includes(search)
        );
    }

    return filtered;
}

// ============================================================
// 6. CALCULS
// ============================================================
function calculerStatistiques(data) {
    const total = data.reduce((sum, t) => sum + t.montant, 0);
    const totalVentes = data
        .filter(t => t.categorie === 'vente')
        .reduce((sum, t) => sum + t.montant, 0);
    const totalDepenses = data
        .filter(t => t.categorie === 'achat' || t.categorie === 'frais')
        .reduce((sum, t) => sum + t.montant, 0);
    const nbTransactions = data.length;

    return { total, totalVentes, totalDepenses, nbTransactions };
}

// ============================================================
// 7. RENDU STATISTIQUES
// ============================================================
function renderStats(data) {
    const stats = calculerStatistiques(data);
    totalEl.textContent = stats.total.toFixed(2) + ' €';
    totalVentesEl.textContent = stats.totalVentes.toFixed(2) + ' €';
    totalDepensesEl.textContent = stats.totalDepenses.toFixed(2) + ' €';
    nbTransactionsEl.textContent = stats.nbTransactions;
}

// ============================================================
// 8. RENDU LISTE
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
                    <span style="font-size:0.75rem; color:#94a3b8;">${t.date}</span>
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

    // Écouteurs pour les boutons "Modifier" et "Supprimer"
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
// 9. RENDU GRAPHIQUE
// ============================================================
function renderChart(data) {
    const categories = ['vente', 'achat', 'frais', 'autre'];
    const labels = ['Ventes', 'Achats', 'Frais', 'Autre'];
    const colors = ['#22c55e', '#ef4444', '#eab308', '#64748b'];

    const totals = categories.map(cat => {
        return data
            .filter(t => t.categorie === cat)
            .reduce((sum, t) => sum + t.montant, 0);
    });

    if (chartInstance) {
        chartInstance.destroy();
    }

    chartInstance = new Chart(ctx, {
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
                        padding: 16,
                        usePointStyle: true,
                        pointStyle: 'circle'
                    }
                }
            }
        }
    });
}

// ============================================================
// 10. RENDU COMPLET
// ============================================================
function renderAll() {
    const filtered = getFilteredTransactions();
    renderStats(filtered);
    renderList(filtered);
    renderChart(filtered);
}

// ============================================================
// 11. EXPORTER EN CSV
// ============================================================
function exportCSV() {
    if (transactions.length === 0) {
        alert('Aucune transaction à exporter');
        return;
    }

    const headers = ['Description', 'Montant', 'Catégorie', 'Date'];
    const rows = transactions.map(t => [
        t.description,
        t.montant,
        t.categorie,
        t.date
    ]);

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
}

// ============================================================
// 12. THÈME SOMBRE
// ============================================================
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    themeToggle.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('darkMode', isDark);
}

// ============================================================
// 13. ÉVÉNEMENTS
// ============================================================

// --- Formulaire d'ajout ---
form.addEventListener('submit', function(e) {
    e.preventDefault();

    const description = descriptionInput.value.trim();
    const montant = parseFloat(montantInput.value);
    const categorie = categorieSelect.value;

    if (!description) {
        alert('Veuillez saisir une description');
        return;
    }
    if (isNaN(montant) || montant === 0) {
        alert('Veuillez saisir un montant valide (différent de 0)');
        return;
    }

    addTransaction(description, montant, categorie);
    descriptionInput.value = '';
    montantInput.value = '';
    descriptionInput.focus();
});

// --- Filtre par catégorie ---
filterCategorie.addEventListener('change', function() {
    currentFilter = this.value;
    renderAll();
});

// --- Recherche ---
searchInput.addEventListener('input', function() {
    currentSearch = this.value;
    renderAll();
});

// --- Réinitialiser les filtres ---
clearFiltersBtn.addEventListener('click', function() {
    filterCategorie.value = 'toutes';
    searchInput.value = '';
    currentFilter = 'toutes';
    currentSearch = '';
    renderAll();
});

// --- Thème sombre ---
themeToggle.addEventListener('click', toggleTheme);

// --- Exporter CSV ---
exportBtn.addEventListener('click', exportCSV);

// ============================================================
// 14. INITIALISATION
// ============================================================
loadFromStorage();
renderAll();
