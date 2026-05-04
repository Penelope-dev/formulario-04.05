// main.js - Interface e lógica principal
import { getAllRecords, addRecord, updateRecord, deleteRecord } from "./crud.js";
import { db } from "./firebaseConfig.js";

let currentEditId = null;
let chartInstance = null;

// Elementos DOM
const nomeInput = document.getElementById("nomeInput");
const fotoInput = document.getElementById("fotoInput");
const turmaInput = document.getElementById("turmaInput");
const tempoInput = document.getElementById("tempoInput");
const btnSalvar = document.getElementById("btnSalvar");
const btnCancelar = document.getElementById("btnCancelar");
const tableBody = document.getElementById("table-body");
const feedbackDiv = document.getElementById("formFeedback");
const previewImg = document.getElementById("previewImg");

// Testar conexão com Firebase ao iniciar
async function testarConexao() {
    try {
        const testCollection = await getAllRecords();
        console.log("✅ Conexão com Firebase OK! Registros encontrados:", testCollection.length);
        feedbackDiv.innerHTML = "✅ Conectado ao Firebase!";
        feedbackDiv.style.color = "#2c7a5e";
        setTimeout(() => {
            if (feedbackDiv.innerHTML === "✅ Conectado ao Firebase!") {
                feedbackDiv.innerHTML = "";
            }
        }, 3000);
        return true;
    } catch (error) {
        console.error("❌ Falha na conexão:", error);
        feedbackDiv.innerHTML = "❌ Erro ao conectar com Firebase! Verifique o console (F12)";
        feedbackDiv.style.color = "#c2410c";
        return false;
    }
}

// Atualizar pré-visualização da foto
fotoInput.addEventListener("input", (e) => {
    const url = e.target.value;
    if (url) {
        previewImg.src = url;
        previewImg.onerror = () => { 
            previewImg.src = `https://ui-avatars.com/api/?background=2c9c7c&color=fff&name=${encodeURIComponent(nomeInput.value || "User")}`;
        };
    } else {
        const nomePreview = nomeInput.value || "User";
        previewImg.src = `https://ui-avatars.com/api/?background=2c9c7c&color=fff&name=${encodeURIComponent(nomePreview)}`;
    }
});

nomeInput.addEventListener("input", () => {
    if (!fotoInput.value) {
        const nomeVal = nomeInput.value || "User";
        previewImg.src = `https://ui-avatars.com/api/?background=2c9c7c&color=fff&name=${encodeURIComponent(nomeVal)}`;
    }
});

// Carregar dados
async function loadDataAndRender() {
    try {
        const records = await getAllRecords();
        renderTable(records);
        drawChart(records);
    } catch (error) {
        console.error("Erro ao carregar:", error);
        tableBody.innerHTML = `<tr><td colspan="6">❌ Erro ao carregar dados: ${error.message}</td></tr>`;
    }
}

// Desenhar gráfico
function drawChart(records) {
    if (!window.google) {
        setTimeout(() => drawChart(records), 200);
        return;
    }
    
    google.charts.load('current', { packages: ['corechart'] });
    google.charts.setOnLoadCallback(() => {
        const data = new google.visualization.DataTable();
        data.addColumn('string', 'Atleta');
        data.addColumn('number', 'Tempo (segundos)');
        
        const topRecords = [...records].sort((a, b) => a.tempo - b.tempo).slice(0, 10);
        
        if (topRecords.length === 0) {
            data.addRows([['Nenhum dado', 0]]);
        } else {
            topRecords.forEach(rec => {
                let nomeExib = rec.nome.length > 20 ? rec.nome.substring(0, 17) + "..." : rec.nome;
                data.addRow([`${nomeExib} (${rec.tempo.toFixed(2)}s)`, rec.tempo]);
            });
        }
        
        const options = {
            title: 'Melhores Tempos (menor = mais rápido)',
            hAxis: { title: 'Tempo em segundos', minValue: 0 },
            vAxis: { title: 'Atletas' },
            backgroundColor: 'transparent',
            colors: ['#1f8a6b'],
            legend: { position: 'none' },
            chartArea: { width: '70%', height: '70%' }
        };
        
        const chartDiv = document.getElementById('chart_div');
        if (chartInstance && chartInstance.clearChart) {
            chartInstance.clearChart();
        }
        chartInstance = new google.visualization.BarChart(chartDiv);
        chartInstance.draw(data, options);
    });
}

// Renderizar tabela
function renderTable(records) {
    if (!tableBody) return;
    
    if (records.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6">📭 Nenhum registro encontrado. Adicione o primeiro atleta!</td></tr>';
        return;
    }
    
    const sorted = [...records].sort((a, b) => a.tempo - b.tempo);
    tableBody.innerHTML = "";
    
    sorted.forEach((rec, idx) => {
        const tr = document.createElement("tr");
        const posicao = idx + 1;
        const fotoUrl = rec.foto && rec.foto !== "" ? rec.foto : `https://ui-avatars.com/api/?background=2c9c7c&color=fff&name=${encodeURIComponent(rec.nome)}`;
        
        tr.innerHTML = `
            <td><span class="rank-stone">#${posicao}</span></td>
            <td><img class="user-photo-list" src="${fotoUrl}" alt="foto" onerror="this.src='https://ui-avatars.com/api/?background=2c9c7c&color=fff&name=${encodeURIComponent(rec.nome)}'"></td>
            <td><strong>${escapeHtml(rec.nome)}</strong></td>
            <td>${escapeHtml(rec.turma)}</td>
            <td><span class="tempo-badge">⏱️ ${rec.tempo.toFixed(2)} s</span></td>
            <td class="action-buttons">
                <button class="small-btn edit-btn" data-id="${rec.id}">✏️ Editar</button>
                <button class="small-btn btn-danger delete-btn" data-id="${rec.id}">🗑️ Excluir</button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
    
    document.querySelectorAll(".edit-btn").forEach(btn => {
        btn.addEventListener("click", async (e) => {
            const id = btn.getAttribute("data-id");
            const recordsAtuais = await getAllRecords();
            const record = recordsAtuais.find(r => r.id === id);
            if (record) preencherFormEdicao(record);
        });
    });
    
    document.querySelectorAll(".delete-btn").forEach(btn => {
        btn.addEventListener("click", async (e) => {
            const id = btn.getAttribute("data-id");
            if (confirm("Tem certeza que deseja excluir este atleta?")) {
                try {
                    await deleteRecord(id);
                    feedbackDiv.innerHTML = "✅ Registro excluído!";
                    setTimeout(() => feedbackDiv.innerHTML = "", 2000);
                    await loadDataAndRender();
                    limparFormulario();
                } catch (err) {
                    feedbackDiv.innerHTML = "❌ Erro: " + err.message;
                }
            }
        });
    });
}

function preencherFormEdicao(record) {
    currentEditId = record.id;
    nomeInput.value = record.nome;
    fotoInput.value = record.foto || "";
    turmaInput.value = record.turma;
    tempoInput.value = record.tempo;
    previewImg.src = record.foto || `https://ui-avatars.com/api/?background=2c9c7c&color=fff&name=${encodeURIComponent(record.nome)}`;
    btnSalvar.textContent = "✏️ Atualizar";
    feedbackDiv.innerHTML = "✏️ Modo edição";
}

function limparFormulario() {
    currentEditId = null;
    nomeInput.value = "";
    fotoInput.value = "";
    turmaInput.value = "";
    tempoInput.value = "";
    previewImg.src = "https://ui-avatars.com/api/?background=2c9c7c&color=fff&name=?";
    btnSalvar.textContent = "💾 Salvar";
}

async function salvarOuAtualizar() {
    const nome = nomeInput.value.trim();
    const foto = fotoInput.value.trim();
    const turma = turmaInput.value.trim();
    const tempo = tempoInput.value;
    
    if (!nome) {
        feedbackDiv.innerHTML = "❌ Nome obrigatório!";
        return;
    }
    if (!tempo || parseFloat(tempo) <= 0) {
        feedbackDiv.innerHTML = "❌ Tempo válido obrigatório!";
        return;
    }
    
    try {
        if (currentEditId) {
            await updateRecord(currentEditId, nome, foto, turma, parseFloat(tempo));
            feedbackDiv.innerHTML = "✅ Atualizado com sucesso!";
        } else {
            await addRecord(nome, foto, turma, parseFloat(tempo));
            feedbackDiv.innerHTML = "✅ Salvo com sucesso!";
        }
        limparFormulario();
        await loadDataAndRender();
        setTimeout(() => feedbackDiv.innerHTML = "", 2000);
    } catch (error) {
        feedbackDiv.innerHTML = "❌ " + error.message;
        console.error(error);
    }
}

function escapeHtml(str) {
    if (!str) return "";
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

btnSalvar.addEventListener("click", salvarOuAtualizar);
btnCancelar.addEventListener("click", limparFormulario);

// Iniciar
(async function init() {
    await testarConexao();
    await loadDataAndRender();
})();