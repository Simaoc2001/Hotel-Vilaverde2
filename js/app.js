
const quartos = [
    { id: 101, tipo: "Single", preco: 50 },
    { id: 102, tipo: "Duplo", preco: 80 },
    { id: 103, tipo: "Suite", preco: 150 },
    { id: 104, tipo: "Familiar", preco: 120 }
];

let reservas = [
    { id: 1, cliente: "João Silva", quartoId: 101, in: "2025-01-10", out: "2025-01-15", valor: 250, estado: "ativa" },
    { id: 2, cliente: "Ana Gomes", quartoId: 103, in: "2025-02-01", out: "2025-02-03", valor: 300, estado: "ativa" },
    { id: 3, cliente: "Carlos Vaz", quartoId: 102, in: "2025-03-10", out: "2025-03-12", valor: 160, estado: "cancelada" },
    { id: 4, cliente: "Marta Dias", quartoId: 104, in: "2025-01-20", out: "2025-01-25", valor: 600, estado: "ativa" }
];

const coresMeses = ["#4e73df", "#1cc88a", "#36b9cc", "#f6c23e", "#e74a3b", "#858796", "#5a5c69", "#fd7e14", "#20c997", "#6610f2", "#e83e8c", "#6f42c1"];
const nomesMeses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];


function mostrarSeccao(id) {
    document.querySelectorAll('.seccao-conteudo').forEach(d => d.classList.add('d-none'));
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    document.getElementById(id).classList.remove('d-none');
    
    const menuMap = { 'dashboard': 0, 'reservas': 1, 'quartos': 2 };
    document.querySelectorAll('.nav-link')[menuMap[id]].classList.add('active');

    if(id === 'dashboard') atualizarDashboard();
    if(id === 'reservas') atualizarTabelaReservas();
    if(id === 'quartos') atualizarListaQuartos();
}


function getMesDeData(dataStr) {
    return parseInt(dataStr.split('-')[1]) - 1;
}

// --- DASHBOARD ---
function atualizarDashboard() {
    let faturacao = 0, diasOcupados = 0, countAtivas = 0;
    let mesesValor = Array(12).fill(0);
    let quartosCount = {}; 
    quartos.forEach(q => quartosCount[q.id] = 0);

    reservas.forEach(r => {
        if(r.estado === 'ativa') {
            faturacao += r.valor; countAtivas++;
            const diff = Math.ceil(Math.abs(new Date(r.out) - new Date(r.in)) / (86400000));
            diasOcupados += diff; 
            
            const mesIndex = getMesDeData(r.in);
            if (mesIndex >= 0 && mesIndex < 12) mesesValor[mesIndex] += r.valor;

            if(quartosCount[r.quartoId] !== undefined) quartosCount[r.quartoId]++;
        }
    });

    document.getElementById('kpi-faturacao').innerText = faturacao.toLocaleString('pt-PT') + " €";
    document.getElementById('kpi-reservas').innerText = countAtivas;
    document.getElementById('kpi-ticket').innerText = (countAtivas ? Math.round(faturacao/countAtivas) : 0) + " €";
    document.getElementById('kpi-ocupacao').innerText = ((diasOcupados / (4 * 365)) * 100).toFixed(1) + "%";

    desenharGraficoCircular(mesesValor, faturacao);

    const containerTipos = document.getElementById('grafico-tipos'); containerTipos.innerHTML = '';
    quartos.forEach(q => {
        const qtd = quartosCount[q.id]; const pct = (countAtivas ? (qtd/countAtivas)*100 : 0);
        containerTipos.innerHTML += `<div class="tipo-row"><div class="tipo-header"><span class="fw-bold">${q.tipo}</span><span class="text-muted">${qtd} res.</span></div><div class="progress progress-thin"><div class="progress-bar bg-info" style="width: ${pct}%"></div></div></div>`;
    });

    const tbodyProx = document.getElementById('tabela-proximas'); tbodyProx.innerHTML = '';
    const sorted = [...reservas].filter(r => r.estado === 'ativa').sort((a,b) => new Date(a.in) - new Date(b.in)).slice(0,5);
    if(!sorted.length) tbodyProx.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Sem dados</td></tr>';
    sorted.forEach(r => {
        const q = quartos.find(x => x.id === r.quartoId);
        tbodyProx.innerHTML += `<tr><td class="ps-4 fw-bold text-dark">${r.cliente}</td><td><span class="badge bg-light text-dark border">${q.tipo}</span></td><td>${new Date(r.in).toLocaleDateString('pt-PT', {day:'2-digit', month:'short'})}</td><td><span class="badge bg-success bg-opacity-10 text-success">Ok</span></td><td class="fw-bold text-muted">${r.valor}€</td></tr>`;
    });
}

function desenharGraficoCircular(dadosMeses, total) {
    const canvas = document.getElementById('graficoCircular'); if(!canvas) return;
    const ctx = canvas.getContext('2d'); 
    const legenda = document.getElementById('legenda-grafico');
    
    ctx.clearRect(0, 0, canvas.width, canvas.height); legenda.innerHTML = '';
    const centroX = canvas.width / 2;
    const centroY = canvas.height / 2;
    
    if (total === 0) { 
        ctx.beginPath(); ctx.arc(centroX, centroY, 100, 0, 2 * Math.PI); ctx.fillStyle = "#e9ecef"; ctx.fill(); 
        ctx.beginPath(); ctx.arc(centroX, centroY, 75, 0, 2 * Math.PI); ctx.fillStyle = "#ffffff"; ctx.fill();
        ctx.fillStyle = "#6c757d"; ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("Sem Dados", centroX, centroY);
        legenda.innerHTML = '<div class="text-center text-muted mt-5">Sem faturação</div>'; 
        return; 
    }

    let anguloInicial = -0.5 * Math.PI;

    dadosMeses.forEach((valor, index) => {
        if(valor > 0) {
            const fatia = (valor / total) * 2 * Math.PI; 
            const anguloFinal = anguloInicial + fatia;
            
            ctx.beginPath(); ctx.moveTo(centroX, centroY); ctx.arc(centroX, centroY, 100, anguloInicial, anguloFinal); ctx.fillStyle = coresMeses[index]; ctx.fill(); 
            ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff"; ctx.stroke();
            
            
            legenda.innerHTML += `
                <div class="legenda-item">
                    <span class="legenda-cor" style="background-color: ${coresMeses[index]}"></span>
                    <span class="legenda-mes text-dark">${nomesMeses[index]}:</span>
                    <span class="legenda-valor">${valor} €</span>
                    <span class="legenda-pct">(${((valor/total)*100).toFixed(0)}%)</span>
                </div>`;
            
            anguloInicial = anguloFinal;
        }
    });

    ctx.beginPath(); ctx.arc(centroX, centroY, 75, 0, 2 * Math.PI); ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.fillStyle = "#858796"; ctx.font = "14px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "bottom"; ctx.fillText("Total 2025", centroX, centroY - 5);
    ctx.fillStyle = "#333"; ctx.font = "bold 24px sans-serif"; ctx.textBaseline = "top"; ctx.fillText(total + " €", centroX, centroY - 2);
}

// --- RESERVAS
function atualizarTabelaReservas() {
    const tbody = document.getElementById('tabela-reservas'); tbody.innerHTML = '';
    const termo = document.getElementById('search-cliente').value.toLowerCase();
    reservas.forEach(r => {
        if(!r.cliente.toLowerCase().includes(termo)) return;
        const cl = r.estado === 'ativa' ? 'status-ativa' : 'status-cancelada';
        const acts = r.estado === 'ativa' ? `<button class="btn btn-sm btn-light border text-primary me-1" onclick="editar(${r.id})"><i class="bi bi-pencil"></i></button><button class="btn btn-sm btn-light border text-danger" onclick="anular(${r.id})"><i class="bi bi-trash"></i></button>` : '-';
        tbody.innerHTML += `<tr><td>#${r.id}</td><td class="fw-bold">${r.cliente}</td><td>${r.quartoId}</td><td>${r.in}</td><td>${r.out}</td><td>${r.valor}€</td><td><span class="${cl}">${r.estado}</span></td><td>${acts}</td></tr>`;
    });
}

document.getElementById('form-reserva').addEventListener('submit', function(e) {
    e.preventDefault();
    const id = document.getElementById('edit-id').value; const cli = document.getElementById('cliente').value; const qId = parseInt(document.getElementById('select-quarto').value); const inD = document.getElementById('checkin').value; const outD = document.getElementById('checkout').value;
    if(new Date(inD) >= new Date(outD)) return alert("Datas inválidas");
    const val = Math.ceil((new Date(outD)-new Date(inD))/86400000) * quartos.find(x=>x.id===qId).preco;
    if(id) { const r = reservas.find(x=>x.id==id); Object.assign(r, {cliente:cli, quartoId:qId, in:inD, out:outD, valor:val}); } 
    else { reservas.push({id:reservas.length?reservas[reservas.length-1].id+1:1, cliente:cli, quartoId:qId, in:inD, out:outD, valor:val, estado:'ativa'}); }
    bootstrap.Modal.getInstance(document.getElementById('modalNovaReserva')).hide(); atualizarTabelaReservas(); atualizarDashboard();
});

function editar(id) {
    const r = reservas.find(x=>x.id===id); document.getElementById('edit-id').value = r.id; document.getElementById('cliente').value = r.cliente; document.getElementById('select-quarto').value = r.quartoId; document.getElementById('checkin').value = r.in; document.getElementById('checkout').value = r.out; new bootstrap.Modal(document.getElementById('modalNovaReserva')).show();
}
function anular(id) { if(confirm("Anular?")) { reservas.find(x=>x.id===id).estado='cancelada'; atualizarTabelaReservas(); atualizarDashboard(); } }

function atualizarListaQuartos() {
    const c = document.getElementById('lista-quartos'); c.innerHTML='';
    const s = document.getElementById('select-quarto'); s.innerHTML='';
    quartos.forEach(q => {
        c.innerHTML += `
            <div class="col-md-3 mb-4">
                <div class="card card-quarto h-100 border-0 shadow-sm">
                    <div class="card-body d-flex flex-column p-4">
                        <div class="d-flex align-items-center mb-3">
                            <div class="bg-light p-3 rounded-circle me-3 text-success">
                                <i class="bi bi-door-open-fill fs-3"></i>
                            </div>
                            <div>
                                <h5 class="card-title mb-0 fw-bold">${q.tipo}</h5>
                                <span class="badge bg-secondary opacity-75">Nº ${q.id}</span>
                            </div>
                        </div>
                        <div class="mt-auto pt-3 border-top d-flex justify-content-between align-items-center">
                            <h4 class="text-dark fw-bold mb-0">${q.preco} € <small class="fs-6 text-muted">/noite</small></h4>
                            <button onclick="abrirModalPreco(${q.id})" class="btn btn-sm btn-outline-success rounded-pill px-3" title="Alterar Preço">
                                <i class="bi bi-pencil-fill"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>`;
        s.innerHTML += `<option value="${q.id}">${q.tipo} (${q.preco}€)</option>`;
    });
}

function abrirModalPreco(id) {
    const quarto = quartos.find(q => q.id === id);
    if (!quarto) return;
    document.getElementById('id-quarto-preco').value = quarto.id;
    document.getElementById('nome-quarto-preco').value = `Quarto ${quarto.id} - ${quarto.tipo}`;
    document.getElementById('novo-valor-preco').value = quarto.preco;
    new bootstrap.Modal(document.getElementById('modalEditarPreco')).show();
}

document.getElementById('form-editar-preco').addEventListener('submit', function(e) {
    e.preventDefault();
    const id = parseInt(document.getElementById('id-quarto-preco').value);
    const novoPreco = parseFloat(document.getElementById('novo-valor-preco').value);
    const index = quartos.findIndex(q => q.id === id);
    if (index !== -1) { quartos[index].preco = novoPreco; }
    bootstrap.Modal.getInstance(document.getElementById('modalEditarPreco')).hide();
    atualizarListaQuartos(); atualizarDashboard();
});

document.getElementById('search-cliente').addEventListener('input', atualizarTabelaReservas);
document.addEventListener('DOMContentLoaded', () => { atualizarListaQuartos(); atualizarDashboard(); });