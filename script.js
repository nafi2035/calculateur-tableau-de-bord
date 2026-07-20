// ---------- ÉTAT ----------
let transactions = [];
let chartInstance = null;

// ---------- RÉFÉRENCES DOM ----------
const form = document.getElementById('transactionForm');
const descriptionInput = document.getElementById('description');
const montantInput = document.getElementById('montant');
const categorieSelect = document.getElementById('categorie');
const totalEl = document.getElementById('total');
const totalVentesEl = document.getElementById('totalVentes');
const totalDepensesEl = document.getElementById('totalDepenses');
const nbTransactionsEl = document.getElementById('nbTransactions');
const listEl = document.getElementById('transactionList');
const ctx = document.getElementById('myChart').getContext('2d');

// ---------- CHARGEMENT DES DONNÉES ----------
// On charge depuis le localStorage si disponible
function loadFromStorage() {
    const stored = localStorage.getItem('transactions');
    if (stored) {
        try {
            transactions = JSON.parse(stored);
        } catch (e) {
            transactions = [];
        }
    }
}

function saveToStorage() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

// ---------- AJOUT D'UNE TRANSACTION ----------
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

// ---------- CALCULS ----------
function calculerStatistiques() {
    const total = transactions.reduce((sum, t) => sum + t.montant, 0);
    const totalVentes = transactions
        .filter(t => t.categorie === 'vente')
        .reduce((sum, t) => sum + t.montant, 0);
    const totalDepenses = transactions
        .filter(t => t.categorie === 'achat' || t.categorie === 'frais')
        .reduce((sum, t) => sum + t.montant, 0);
    const nbTransactions = transactions.length;

    return { total, totalVentes, totalDepenses, nbTransactions };
}

// ---------- AFFICHAGE DES STATISTIQUES ----------
function renderStats() {
    const stats = calculerStatistiques();
    totalEl.textContent = stats.total.toFixed(2) + ' €';
    totalVentesEl.textContent = stats.totalVentes.toFixed(2) + ' €';
    totalDepensesEl.textContent = stats.totalDepenses.toFixed(2) + ' €';
    nbTransactionsEl.textContent = stats.nbTransactions;
}

// ---------- AFFICHAGE DE LA LISTE ----------
function renderList() {
    if (transactions.length === 0) {
        listEl.innerHTML = '<li style="color:#94a3b8; text-align:center; padding:20px;">Aucune transaction pour le moment</li>';
        return;
    }

    // On affiche les plus récentes en premier
    const sorted = [...transactions].reverse();
    listEl.innerHTML = sorted.map(t => {
        const signe = t.montant >= 0 ? '+' : '';
        const classeMontant = t.montant >= 0 ? 'montant-positif' : 'montant-negatif';
        const badgeClass = t.categorie;
        return `
            <li>
                <div>
                    <strong>${t.description}</strong>
                    <span class="badge ${badgeClass}">${t.categorie}</span>
                    <span style="font-size:0.75rem; color:#94a3b8; margin-left:8px;">${t.date}</span>
                </div>
                <span class="${classeMontant}">${signe}${t.montant.toFixed(2)} €</span>
            </li>
        `;
    }).join('');
}

// ---------- AFFICHAGE DU GRAPHIQUE ----------
function renderChart() {
    // Regrouper par catégorie
    const categories = ['vente', 'achat', 'frais', 'autre'];
    const labels = ['Ventes', 'Achats', 'Frais', 'Autre'];
    const data = categories.map(cat => {
        return transactions
            .filter(t => t.categorie === cat)
            .reduce((sum, t) => sum + t.montant, 0);
    });

    const colors = ['#22c55e', '#ef4444', '#eab308', '#64748b'];

    if (chartInstance) {
        chartInstance.destroy();
    }

    chartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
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

// ---------- RENDU COMPLET ----------
function renderAll() {
    renderStats();
    renderList();
    renderChart();
}

// ---------- GESTIONNAIRE DE FORMULAIRE ----------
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

    // Réinitialiser le formulaire
    descriptionInput.value = '';
    montantInput.value = '';
    descriptionInput.focus();
});

// ---------- INITIALISATION ----------
loadFromStorage();
renderAll();