/* ============================================================
   SmartFix - Assistência Técnica
   script.js - dados, telas, formulários e impressão da OS
   Os registros são salvos no localStorage do navegador.
   ============================================================ */

(function () {
  "use strict";

  const STORAGE_KEY = "smartfix_db_v1";

  const STATUS = [
    { value: "recebido", label: "Equipamento recebido", color: "#94a3b8", cls: "st-recebido" },
    { value: "diagnostico", label: "Em diagnóstico", color: "#0ea5e9", cls: "st-diagnostico" },
    { value: "aguardando_aprovacao", label: "Aguardando aprovação", color: "#f59e0b", cls: "st-aguardando" },
    { value: "em_manutencao", label: "Em manutenção", color: "#8b5cf6", cls: "st-manutencao" },
    { value: "pronto", label: "Pronto para retirada", color: "#10b981", cls: "st-pronto" },
    { value: "entregue", label: "Entregue ao cliente", color: "#14b8a6", cls: "st-entregue" },
  ];

  const TIPOS = ["Notebook", "Desktop", "Smartphone", "Tablet", "Impressora", "Console", "Outro"];
  const PAGAMENTOS = ["Dinheiro", "PIX", "Cartão de débito", "Cartão de crédito", "Boleto"];

  /* ---------------- utilidades ---------------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const uid = () => Math.random().toString(36).slice(2, 10);
  const brl = (valor) => (Number(valor) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const hoje = () => new Date().toISOString().slice(0, 10);
  const statusInfo = (valor) => STATUS.find((item) => item.value === valor) || STATUS[0];
  const esc = (texto) =>
    String(texto == null ? "" : texto).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const dataBR = (iso) => {
    if (!iso) return "—";
    const partes = String(iso).slice(0, 10).split("-");
    if (partes.length !== 3) return "—";
    return partes[2] + "/" + partes[1] + "/" + partes[0];
  };

  /* ---------------- dados iniciais (fictícios) ---------------- */
  function seed() {
    const nomes = [
      "João Pereira", "Ana Silva", "Carlos Martins", "Maria L. Costa", "Pedro Almeida",
      "Fernanda Souza", "Rafael Lima", "Juliana Rocha", "Bruno Carvalho", "Patrícia Gomes",
      "Lucas Ribeiro", "Camila Ferreira", "Marcos Barbosa", "Beatriz Nunes", "Thiago Moreira",
      "Larissa Cardoso", "Gustavo Teixeira", "Renata Alves", "Felipe Araújo", "Vanessa Dias",
      "Rodrigo Pires", "Aline Castro", "Eduardo Mendes", "Tatiane Freitas", "Vinícius Ramos",
    ];
    const cidades = ["São Paulo", "Campinas", "Santos", "Guarulhos", "Osasco", "Sorocaba", "Jundiaí"];
    const slug = (nome) =>
      nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z ]/g, "").trim().split(/\s+/).join(".");

    const clientes = nomes.map((nome, i) => ({
      id: uid(),
      nome: nome,
      telefone: "(11) 9" + (8000 + i * 37) + "-" + (1000 + i * 91),
      email: slug(nome) + "@email.com",
      documento: (100 + i) + "." + (400 + i) + "." + (700 + i) + "-0" + (i % 9),
      endereco: "Rua das Oficinas, " + (120 + i * 7),
      cidade: cidades[i % cidades.length],
      observacoes: i % 5 === 0 ? "Cliente indicado por parceiro." : "",
    }));

    const tecnicos = [
      { nome: "Rafael Moreira", especialidade: "Notebooks e desktops", telefone: "(11) 98888-1010", email: "rafael@smartfix.com", ativo: true },
      { nome: "Camila Duarte", especialidade: "Smartphones e tablets", telefone: "(11) 97777-2020", email: "camila@smartfix.com", ativo: true },
      { nome: "Diego Fontes", especialidade: "Impressoras e periféricos", telefone: "(11) 96666-3030", email: "diego@smartfix.com", ativo: true },
      { nome: "Priscila Andrade", especialidade: "Eletrônica geral", telefone: "(11) 95555-4040", email: "priscila@smartfix.com", ativo: false },
    ].map((tecnico) => ({ id: uid(), ...tecnico }));

    const equipBase = [
      ["Notebook", "Dell", "Inspiron 15", "DL-4821"], ["Smartphone", "Samsung", "Galaxy S22", "SM-3391"],
      ["Desktop", "PC", "Home Office", "PC-7742"], ["Notebook", "Lenovo", "IdeaPad 3", "LN-1188"],
      ["Smartphone", "Motorola", "Moto G84", "MT-5521"], ["Impressora", "HP", "LaserJet M404", "HP-9021"],
      ["Notebook", "Acer", "Aspire 5", "AC-3345"], ["Smartphone", "Xiaomi", "Redmi Note 12", "XM-6672"],
      ["Desktop", "Gamer", "Ryzen 5", "GM-2214"], ["Tablet", "Apple", "iPad 9", "AP-8890"],
      ["Notebook", "HP", "Pavilion 14", "HP-4471"], ["Smartphone", "Apple", "iPhone 12", "AP-1123"],
      ["Impressora", "Epson", "EcoTank L3250", "EP-7789"], ["Notebook", "Samsung", "Book 2", "SS-3341"],
      ["Console", "Sony", "PlayStation 5", "PS-5567"], ["Notebook", "Dell", "Vostro 3400", "DL-9932"],
      ["Smartphone", "Motorola", "Edge 30", "MT-4410"], ["Desktop", "Positivo", "Master D570", "PT-2287"],
    ];
    const equipamentos = equipBase.map((item, i) => ({
      id: uid(),
      clienteId: clientes[i].id,
      tipo: item[0], marca: item[1], modelo: item[2], serie: item[3],
      observacoes: "",
    }));

    const ordensBase = [
      [1020, 4, 4, 1, "entregue", 850, true, "2026-11-10", "2026-11-14", "2026-11-13", "Smartphone não carregava", "Reparo no conector de carga"],
      [1021, 3, 3, 0, "pronto", 900, false, "2026-11-24", "2026-11-28", "", "Teclado com teclas travando", "Troca do teclado"],
      [1022, 2, 2, 0, "em_manutencao", 380, false, "2026-11-25", "2026-11-30", "", "Computador reiniciando sozinho", "Limpeza e troca de pasta térmica"],
      [1023, 1, 1, 1, "aguardando_aprovacao", 640, false, "2026-11-26", "2026-12-02", "", "Tela trincada após queda", "Troca de tela"],
      [1024, 0, 0, 0, "diagnostico", 450, false, "2026-11-28", "2026-12-05", "", "Notebook não liga", ""],
      [1025, 5, 5, 2, "entregue", 1200, true, "2026-11-05", "2026-11-09", "2026-11-08", "Impressora puxando duas folhas", "Troca do kit de tração"],
      [1026, 6, 6, 0, "em_manutencao", 250, false, "2026-11-27", "2026-12-03", "", "Superaquecimento", "Limpeza interna e troca de cooler"],
      [1027, 7, 7, 1, "entregue", 950, true, "2026-11-08", "2026-11-12", "2026-11-11", "Bateria descarregando rápido", "Troca de bateria"],
      [1028, 8, 8, 0, "em_manutencao", 190, false, "2026-11-29", "2026-12-06", "", "Sem sinal de vídeo", "Reinstalação de memória"],
      [1029, 9, 9, 1, "pronto", 850, false, "2026-11-22", "2026-11-27", "", "Tablet com tela sensível falhando", "Troca do digitalizador"],
      [1030, 10, 10, 0, "entregue", 750, true, "2026-11-03", "2026-11-07", "2026-11-06", "Sistema travando", "Formatação e backup"],
      [1031, 11, 11, 1, "em_manutencao", 300, false, "2026-11-30", "2026-12-08", "", "Alto-falante sem áudio", "Troca do alto-falante"],
      [1032, 12, 12, 2, "recebido", 210, false, "2026-12-01", "2026-12-09", "", "Impressora não reconhecida", ""],
      [1033, 13, 13, 0, "em_manutencao", 275, false, "2026-12-01", "2026-12-07", "", "Teclado sem funcionar", "Troca de flat do teclado"],
      [1034, 14, 14, 3, "diagnostico", 520, false, "2026-12-02", "2026-12-10", "", "Console desligando em jogos", ""],
      [1035, 15, 15, 0, "entregue", 1100, true, "2026-10-28", "2026-11-04", "2026-11-03", "Não inicializa o Windows", "Troca de SSD e reinstalação"],
      [1036, 16, 16, 1, "em_manutencao", 410, false, "2026-11-30", "2026-12-06", "", "Câmera embaçada", "Troca do módulo de câmera"],
      [1037, 17, 17, 0, "em_manutencao", 360, false, "2026-12-02", "2026-12-09", "", "Ruído alto no gabinete", "Troca de ventoinha"],
    ];
    const ordens = ordensBase.map((linha) => ({
      id: uid(),
      numero: "OS-" + linha[0],
      clienteId: clientes[linha[1]].id,
      equipamentoId: equipamentos[linha[2]].id,
      tecnicoId: tecnicos[linha[3]].id,
      status: linha[4],
      valor: linha[5],
      pago: linha[6],
      dataEntrada: linha[7],
      previsao: linha[8],
      entrega: linha[9],
      problema: linha[10],
      servico: linha[11],
      formaPagamento: linha[6] ? "PIX" : "",
    }));

    return {
      clientes: clientes,
      tecnicos: tecnicos,
      equipamentos: equipamentos,
      ordens: ordens,
      config: {
        nome: "SmartFix Assistência Técnica",
        cnpj: "12.345.678/0001-90",
        telefone: "(11) 4002-8922",
        email: "contato@smartfix.com.br",
        endereco: "Av. das Tecnologias, 450 - São Paulo/SP",
        garantia: 90,
      },
    };
  }

  /* ---------------- persistência ---------------- */
  let db;
  try {
    db = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch (erro) {
    db = null;
  }
  if (!db || !db.clientes) {
    db = seed();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }

  /* ---------------- consultas ---------------- */
  const cliente = (id) => db.clientes.find((item) => item.id === id) || {};
  const equipamento = (id) => db.equipamentos.find((item) => item.id === id) || {};
  const tecnico = (id) => db.tecnicos.find((item) => item.id === id) || {};
  const clienteNome = (id) => cliente(id).nome || "Cliente removido";
  const tecnicoNome = (id) => tecnico(id).nome || "Não atribuído";
  const equipLabel = (id) => {
    const item = equipamento(id);
    return item.tipo ? (item.tipo + " " + (item.marca || "") + " " + (item.modelo || "")).replace(/\s+/g, " ").trim() : "Equipamento removido";
  };
  const concluida = (ordem) => ordem.status === "pronto" || ordem.status === "entregue";
  const soma = (lista) => lista.reduce((total, ordem) => total + (Number(ordem.valor) || 0), 0);
  const ordenadas = () => db.ordens.slice().sort((a, b) => String(b.numero).localeCompare(String(a.numero), "pt-BR"));
  const proximoNumero = () => {
    const numeros = db.ordens.map((ordem) => parseInt(String(ordem.numero).replace(/\D/g, ""), 10)).filter((n) => !isNaN(n));
    return "OS-" + ((numeros.length ? Math.max.apply(null, numeros) : 1019) + 1);
  };

  /* ---------------- feedback ---------------- */
  let toastTimer;
  function toast(mensagem) {
    const el = $("#toast");
    el.textContent = mensagem;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  /* ---------------- navegação ---------------- */
  let paginaAtual = "dashboard";
  let filtroOrdens = "todos";
  let filtroFin = "todos";

  function goTo(pagina) {
    paginaAtual = pagina;
    document.querySelectorAll(".nav-item").forEach((botao) => botao.classList.toggle("active", botao.dataset.page === pagina));
    document.querySelectorAll(".page").forEach((secao) => secao.classList.toggle("active", secao.id === "page-" + pagina));
    fecharMenu();
    window.scrollTo({ top: 0, behavior: "smooth" });
    render();
  }

  function abrirMenu() {
    $("#sidebar").classList.add("open");
    $("#overlay").classList.add("show");
  }
  function fecharMenu() {
    $("#sidebar").classList.remove("open");
    $("#overlay").classList.remove("show");
  }

  /* ---------------- componentes ---------------- */
  function kpi(label, valor, dica, tom, icone) {
    return (
      '<div class="kpi"><div class="kpi-top"><div>' +
      '<p class="kpi-label">' + label + "</p>" +
      '<p class="kpi-value">' + valor + "</p>" +
      '<p class="kpi-hint">' + dica + "</p>" +
      '</div><span class="kpi-icon tone-' + tom + '"><svg class="ico"><use href="#i-' + icone + '"/></svg></span></div></div>'
    );
  }

  function badge(status) {
    const info = statusInfo(status);
    return '<span class="badge ' + info.cls + '">' + info.label + "</span>";
  }

  function linhaVazia(colunas, texto) {
    return '<tr><td colspan="' + colunas + '" class="empty">' + texto + "</td></tr>";
  }

  function acoes(botoes) {
    return '<div class="row-actions">' + botoes.join("") + "</div>";
  }

  function botaoAcao(action, id, icone, titulo, classe) {
    return (
      '<button data-action="' + action + '" data-id="' + id + '" title="' + titulo + '" class="' + (classe || "") + '">' +
      '<svg class="ico"><use href="#i-' + icone + '"/></svg></button>'
    );
  }

  /* ---------------- renderização ---------------- */
  function render() {
    if (paginaAtual === "dashboard") renderDashboard();
    if (paginaAtual === "clientes") renderClientes();
    if (paginaAtual === "tecnicos") renderTecnicos();
    if (paginaAtual === "equipamentos") renderEquipamentos();
    if (paginaAtual === "ordens") renderOrdens();
    if (paginaAtual === "financeiro") renderFinanceiro();
    if (paginaAtual === "relatorios") renderRelatorios();
    if (paginaAtual === "configuracoes") renderConfiguracoes();
  }

  function renderDashboard() {
    const ordens = db.ordens;
    const recebido = soma(ordens.filter((ordem) => ordem.pago));
    const pendente = soma(ordens.filter((ordem) => !ordem.pago && concluida(ordem)));
    const contagem = {};
    STATUS.forEach((status) => { contagem[status.value] = ordens.filter((ordem) => ordem.status === status.value).length; });

    $("#kpis").innerHTML = [
      kpi("Clientes cadastrados", db.clientes.length, "Base de clientes ativa", "indigo", "users"),
      kpi("Ordens de serviço", ordens.length, "Todas as ordens registradas", "blue", "clipboard"),
      kpi("Em manutenção", contagem.em_manutencao, "Equipamentos na bancada", "amber", "wrench"),
      kpi("Serviços concluídos", contagem.entregue, "Entregues ao cliente", "emerald", "clipboard"),
      kpi("Faturamento", brl(recebido), "Serviços já pagos", "emerald", "wallet"),
      kpi("Recebimentos pendentes", brl(pendente), "Concluídas e não pagas", "amber", "chart"),
    ].join("");

    $("#flow").innerHTML = STATUS.map((status, indice) =>
      '<span class="flow-step"><span class="flow-num" style="background:' + status.color + '">' + (indice + 1) + "</span>" +
      status.label + '<span class="flow-count">' + contagem[status.value] + "</span></span>" +
      (indice < STATUS.length - 1 ? '<span class="flow-arrow">→</span>' : "")
    ).join("");

    const recentes = ordenadas().slice(0, 5);
    $("#recent-orders").innerHTML = recentes.length
      ? recentes.map((ordem) =>
          "<tr>" +
          '<td class="mono">' + esc(ordem.numero) + "</td>" +
          '<td class="strong">' + esc(clienteNome(ordem.clienteId)) + "</td>" +
          "<td>" + esc(equipLabel(ordem.equipamentoId)) + "</td>" +
          "<td>" + esc(ordem.servico || ordem.problema || "—") + "</td>" +
          "<td>" + badge(ordem.status) + "</td>" +
          "<td>" + dataBR(ordem.previsao) + "</td>" +
          "</tr>"
        ).join("")
      : linhaVazia(6, "Nenhuma ordem de serviço registrada ainda.");
  }

  function renderClientes() {
    const lista = db.clientes.slice().sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    $("#clientes-count").textContent = lista.length + " registros";
    $("#clientes-body").innerHTML = lista.length
      ? lista.map((item) => {
          const total = db.ordens.filter((ordem) => ordem.clienteId === item.id).length;
          return (
            "<tr>" +
            '<td><span class="strong">' + esc(item.nome) + '</span><span class="sub">' + esc(item.endereco || "—") + "</span></td>" +
            "<td>" + esc(item.telefone || "—") + '<span class="sub">' + esc(item.email || "—") + "</span></td>" +
            "<td>" + esc(item.cidade || "—") + "</td>" +
            "<td>" + esc(item.documento || "—") + "</td>" +
            '<td><span class="pill-count">' + total + "</span></td>" +
            '<td><div class="row-actions">' +
            botaoAcao("edit-cliente", item.id, "edit", "Editar cliente") +
            botaoAcao("del-cliente", item.id, "trash", "Excluir cliente", "danger") +
            "</div></td></tr>"
          );
        }).join("")
      : linhaVazia(6, "Nenhum cliente cadastrado. Clique em “Novo cliente” para começar.");
  }

  function renderTecnicos() {
    const lista = db.tecnicos.slice().sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    $("#tecnicos-count").textContent = lista.length + " técnicos";
    $("#tecnicos-body").innerHTML = lista.length
      ? lista.map((item) => {
          const total = db.ordens.filter((ordem) => ordem.tecnicoId === item.id).length;
          return (
            "<tr>" +
            '<td><span class="strong">' + esc(item.nome) + '</span><span class="sub">' + esc(item.especialidade || "—") + "</span></td>" +
            "<td>" + esc(item.telefone || "—") + '<span class="sub">' + esc(item.email || "—") + "</span></td>" +
            '<td><span class="pill-count">' + total + " OS</span></td>" +
            '<td><span class="tag ' + (item.ativo ? "tag-pago" : "tag-pendente") + '">' + (item.ativo ? "Ativo" : "Inativo") + "</span></td>" +
            '<td><div class="row-actions">' +
            botaoAcao("edit-tecnico", item.id, "edit", "Editar técnico") +
            botaoAcao("del-tecnico", item.id, "trash", "Excluir técnico", "danger") +
            "</div></td></tr>"
          );
        }).join("")
      : linhaVazia(5, "Nenhum técnico cadastrado.");
  }

  function renderEquipamentos() {
    const lista = db.equipamentos.slice().sort((a, b) => clienteNome(a.clienteId).localeCompare(clienteNome(b.clienteId), "pt-BR"));
    $("#equipamentos-count").textContent = lista.length + " registros";
    $("#equipamentos-body").innerHTML = lista.length
      ? lista.map((item) =>
          "<tr>" +
          '<td><span class="strong">' + esc(item.tipo + " " + (item.marca || "")) + '</span><span class="sub">' + esc(item.modelo || "—") + "</span></td>" +
          "<td>" + esc(clienteNome(item.clienteId)) + "</td>" +
          '<td class="mono">' + esc(item.serie || "—") + "</td>" +
          '<td><div class="row-actions">' +
          botaoAcao("edit-equipamento", item.id, "edit", "Editar equipamento") +
          botaoAcao("del-equipamento", item.id, "trash", "Excluir equipamento", "danger") +
          "</div></td></tr>"
        ).join("")
      : linhaVazia(4, "Nenhum equipamento cadastrado.");
  }

  function renderOrdens() {
    $("#ordens-filtros").innerHTML = [{ value: "todos", label: "Todas" }].concat(STATUS).map((item) => {
      const total = item.value === "todos" ? db.ordens.length : db.ordens.filter((ordem) => ordem.status === item.value).length;
      return (
        '<button class="chip ' + (filtroOrdens === item.value ? "active" : "") + '" data-filtro="' + item.value + '">' +
        item.label + " <span>(" + total + ")</span></button>"
      );
    }).join("");

    const lista = ordenadas().filter((ordem) => filtroOrdens === "todos" || ordem.status === filtroOrdens);
    $("#ordens-count").textContent = lista.length + " ordens nesta visualização";
    $("#ordens-body").innerHTML = lista.length
      ? lista.map((ordem) => {
          const proximo = STATUS[STATUS.findIndex((s) => s.value === ordem.status) + 1];
          return (
            "<tr>" +
            '<td class="mono">' + esc(ordem.numero) + "</td>" +
            '<td class="strong">' + esc(clienteNome(ordem.clienteId)) + "</td>" +
            "<td>" + esc(equipLabel(ordem.equipamentoId)) + "</td>" +
            "<td>" + esc(tecnicoNome(ordem.tecnicoId)) + "</td>" +
            "<td>" + dataBR(ordem.dataEntrada) + "</td>" +
            "<td>" + dataBR(ordem.previsao) + "</td>" +
            '<td class="strong">' + brl(ordem.valor) + "</td>" +
            "<td>" + badge(ordem.status) + "</td>" +
            '<td><div class="row-actions">' +
            botaoAcao("ver-ordem", ordem.id, "eye", "Ver / imprimir OS") +
            botaoAcao("edit-ordem", ordem.id, "edit", "Editar OS") +
            (proximo ? botaoAcao("avancar-ordem", ordem.id, "next", "Avançar para " + proximo.label) : "") +
            botaoAcao("del-ordem", ordem.id, "trash", "Excluir OS", "danger") +
            "</div></td></tr>"
          );
        }).join("")
      : linhaVazia(9, "Nenhuma ordem de serviço nesta visualização.");
  }

  function renderFinanceiro() {
    const recebido = soma(db.ordens.filter((ordem) => ordem.pago));
    const aReceber = soma(db.ordens.filter((ordem) => !ordem.pago && concluida(ordem)));
    $("#fin-kpis").innerHTML = [
      kpi("Recebido", brl(recebido), "Serviços já pagos", "emerald", "wallet"),
      kpi("A receber", brl(aReceber), "Concluídas aguardando pagamento", "amber", "chart"),
      kpi("Total faturado", brl(recebido + aReceber), "Soma dos serviços concluídos", "blue", "clipboard"),
    ].join("");

    const lista = ordenadas().filter((ordem) => {
      if (filtroFin === "pagos") return ordem.pago;
      if (filtroFin === "pendentes") return !ordem.pago;
      return true;
    });
    $("#fin-count").textContent = lista.length + " lançamentos";
    $("#fin-body").innerHTML = lista.length
      ? lista.map((ordem) =>
          "<tr>" +
          '<td class="mono">' + esc(ordem.numero) + "</td>" +
          '<td class="strong">' + esc(clienteNome(ordem.clienteId)) + "</td>" +
          "<td>" + esc(ordem.servico || ordem.problema || "—") + "</td>" +
          '<td class="strong">' + brl(ordem.valor) + "</td>" +
          '<td><span class="tag ' + (ordem.pago ? "tag-pago" : "tag-pendente") + '">' + (ordem.pago ? "Pago" : "Pendente") + "</span></td>" +
          '<td class="right"><button class="btn btn-sm ' + (ordem.pago ? "btn-ghost" : "btn-success") + '" data-action="pagar-ordem" data-id="' + ordem.id + '">' +
          (ordem.pago ? "Estornar" : "Registrar pagamento") + "</button></td></tr>"
        ).join("")
      : linhaVazia(6, "Nenhum lançamento nesta visualização.");
  }

  function renderRelatorios() {
    const ordens = db.ordens;
    const concluidas = ordens.filter(concluida);
    const faturado = soma(concluidas);
    const ticket = concluidas.length ? faturado / concluidas.length : 0;

    $("#rel-kpis").innerHTML = [
      kpi("Ticket médio", brl(ticket), "Média por serviço concluído", "blue", "wallet"),
      kpi("Serviços concluídos", concluidas.length, "Prontos ou entregues", "emerald", "clipboard"),
      kpi("Faturamento total", brl(faturado), "Somatório dos serviços concluídos", "indigo", "chart"),
    ].join("");

    const maximo = Math.max.apply(null, STATUS.map((status) => ordens.filter((ordem) => ordem.status === status.value).length).concat([1]));
    $("#rel-status").innerHTML = STATUS.map((status) => {
      const total = ordens.filter((ordem) => ordem.status === status.value).length;
      return (
        '<div class="bar-row"><span class="label">' + status.label + "</span>" +
        '<span class="bar-track"><span class="bar-fill" style="width:' + (total / maximo) * 100 + "%;background:" + status.color + '"></span></span>' +
        '<span class="value">' + total + "</span></div>"
      );
    }).join("");

    const meses = [];
    const referencia = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const data = new Date(referencia.getFullYear(), referencia.getMonth() - i, 1);
      const chave = data.getFullYear() + "-" + String(data.getMonth() + 1).padStart(2, "0");
      const label = data.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "") + "/" + String(data.getFullYear()).slice(2);
      const total = soma(ordens.filter((ordem) => String(ordem.dataEntrada || "").slice(0, 7) === chave && ordem.pago));
      meses.push({ label: label, total: total });
    }
    const maxMes = Math.max.apply(null, meses.map((mes) => mes.total).concat([1]));
    $("#rel-meses").innerHTML = meses.map((mes) =>
      '<div class="bar-row"><span class="label">' + mes.label + "</span>" +
      '<span class="bar-track"><span class="bar-fill" style="width:' + (mes.total / maxMes) * 100 + '%;background:#2563eb"></span></span>' +
      '<span class="value">' + brl(mes.total) + "</span></div>"
    ).join("");
  }

  function renderConfiguracoes() {
    const form = $("#config-form");
    form.nome.value = db.config.nome || "";
    form.cnpj.value = db.config.cnpj || "";
    form.telefone.value = db.config.telefone || "";
    form.email.value = db.config.email || "";
    form.endereco.value = db.config.endereco || "";
    form.garantia.value = db.config.garantia || 0;

    $("#config-flow").innerHTML = STATUS.map((status, indice) =>
      '<li><span class="flow-num" style="background:' + status.color + '">' + (indice + 1) + "</span>" + status.label + "</li>"
    ).join("");
  }

  /* ---------------- modal e formulários ---------------- */
  let submitAtual = null;

  function campoHTML(campo) {
    const valor = campo.value == null ? "" : campo.value;
    const classe = campo.full ? "full" : "";
    const obrigatorio = campo.required ? "required" : "";
    const rotulo = '<span>' + campo.label + (campo.required ? " *" : "") + "</span>";

    if (campo.type === "select") {
      const opcoes = (campo.options || []).map((opcao) =>
        '<option value="' + esc(opcao.value) + '"' + (String(opcao.value) === String(valor) ? " selected" : "") + ">" + esc(opcao.label) + "</option>"
      ).join("");
      return '<label class="' + classe + '">' + rotulo + '<select name="' + campo.name + '" ' + obrigatorio + "><option value=\"\">Selecione...</option>" + opcoes + "</select></label>";
    }
    if (campo.type === "textarea") {
      return '<label class="' + classe + '">' + rotulo + '<textarea name="' + campo.name + '">' + esc(valor) + "</textarea></label>";
    }
    const tipo = campo.type === "number" ? "number" : campo.type === "date" ? "date" : "text";
    return '<label class="' + classe + '">' + rotulo + '<input name="' + campo.name + '" type="' + tipo + '" value="' + esc(valor) + '" ' + obrigatorio + " /></label>";
  }

  function abrirModal(titulo, campos, aoSalvar) {
    $("#modal-title").textContent = titulo;
    const form = $("#modal-form");
    form.innerHTML = campos.map(campoHTML).join("") +
      '<div class="form-actions full"><button type="button" class="btn btn-ghost" data-close-modal>Cancelar</button>' +
      '<button type="submit" class="btn btn-primary">Salvar</button></div>';
    submitAtual = aoSalvar;
    $("#modal-backdrop").classList.add("show");
    const primeiro = form.querySelector("input, select, textarea");
    if (primeiro) primeiro.focus();
  }

  function fecharModal() {
    $("#modal-backdrop").classList.remove("show");
    submitAtual = null;
  }

  /* ---------------- formulários por entidade ---------------- */
  function formCliente(item) {
    const dados = item || {};
    abrirModal(item ? "Editar cliente" : "Novo cliente", [
      { name: "nome", label: "Nome completo", required: true, value: dados.nome },
      { name: "telefone", label: "Telefone", value: dados.telefone },
      { name: "email", label: "E-mail", value: dados.email },
      { name: "documento", label: "CPF / CNPJ", value: dados.documento },
      { name: "cidade", label: "Cidade", value: dados.cidade },
      { name: "endereco", label: "Endereço", value: dados.endereco, full: true },
      { name: "observacoes", label: "Observações", type: "textarea", value: dados.observacoes, full: true },
    ], (valores) => {
      if (item) Object.assign(item, valores);
      else db.clientes.push({ id: uid(), ...valores });
      save(); render(); toast(item ? "Cliente atualizado." : "Cliente cadastrado.");
    });
  }

  function formTecnico(item) {
    const dados = item || {};
    abrirModal(item ? "Editar técnico" : "Novo técnico", [
      { name: "nome", label: "Nome do técnico", required: true, value: dados.nome },
      { name: "especialidade", label: "Especialidade", value: dados.especialidade },
      { name: "telefone", label: "Telefone", value: dados.telefone },
      { name: "email", label: "E-mail", value: dados.email },
      {
        name: "ativo", label: "Disponível para atendimentos", type: "select",
        options: [{ value: "sim", label: "Sim" }, { value: "nao", label: "Não" }],
        value: dados.ativo === false ? "nao" : "sim", full: true,
      },
    ], (valores) => {
      const payload = { ...valores, ativo: valores.ativo !== "nao" };
      if (item) Object.assign(item, payload);
      else db.tecnicos.push({ id: uid(), ...payload });
      save(); render(); toast(item ? "Técnico atualizado." : "Técnico cadastrado.");
    });
  }

  function formEquipamento(item) {
    const dados = item || {};
    abrirModal(item ? "Editar equipamento" : "Novo equipamento", [
      {
        name: "clienteId", label: "Cliente", type: "select", required: true, value: dados.clienteId,
        options: db.clientes.map((c) => ({ value: c.id, label: c.nome })),
      },
      {
        name: "tipo", label: "Tipo", type: "select", required: true, value: dados.tipo,
        options: TIPOS.map((tipo) => ({ value: tipo, label: tipo })),
      },
      { name: "marca", label: "Marca", value: dados.marca },
      { name: "modelo", label: "Modelo", value: dados.modelo },
      { name: "serie", label: "Número de série", value: dados.serie },
      { name: "observacoes", label: "Observações", type: "textarea", value: dados.observacoes, full: true },
    ], (valores) => {
      if (item) Object.assign(item, valores);
      else db.equipamentos.push({ id: uid(), ...valores });
      save(); render(); toast(item ? "Equipamento atualizado." : "Equipamento cadastrado.");
    });
  }

  function formOrdem(item) {
    const dados = item || { numero: proximoNumero(), dataEntrada: hoje(), status: "recebido", pago: false, valor: 0 };
    abrirModal(item ? "Editar " + item.numero : "Nova Ordem de Serviço", [
      { name: "numero", label: "Número de identificação", required: true, value: dados.numero },
      {
        name: "clienteId", label: "Cliente", type: "select", required: true, value: dados.clienteId,
        options: db.clientes.map((c) => ({ value: c.id, label: c.nome })),
      },
      {
        name: "equipamentoId", label: "Equipamento", type: "select", value: dados.equipamentoId,
        options: db.equipamentos.map((e) => ({ value: e.id, label: e.tipo + " " + e.marca + " - " + clienteNome(e.clienteId) })),
      },
      {
        name: "tecnicoId", label: "Técnico responsável", type: "select", value: dados.tecnicoId,
        options: db.tecnicos.map((t) => ({ value: t.id, label: t.nome })),
      },
      { name: "dataEntrada", label: "Data de entrada", type: "date", value: dados.dataEntrada },
      { name: "previsao", label: "Previsão de entrega", type: "date", value: dados.previsao },
      { name: "problema", label: "Descrição do problema", type: "textarea", value: dados.problema, full: true },
      { name: "servico", label: "Serviço realizado", type: "textarea", value: dados.servico, full: true },
      { name: "valor", label: "Valor do serviço (R$)", type: "number", value: dados.valor },
      {
        name: "status", label: "Status do atendimento", type: "select", value: dados.status,
        options: STATUS.map((status) => ({ value: status.value, label: status.label })),
      },
      {
        name: "pago", label: "Serviço pago", type: "select", value: dados.pago ? "sim" : "nao",
        options: [{ value: "sim", label: "Sim" }, { value: "nao", label: "Não" }],
      },
      {
        name: "formaPagamento", label: "Forma de pagamento", type: "select", value: dados.formaPagamento,
        options: PAGAMENTOS.map((forma) => ({ value: forma, label: forma })),
      },
    ], (valores) => {
      const payload = { ...valores, valor: Number(valores.valor) || 0, pago: valores.pago === "sim" };
      if (item) Object.assign(item, payload);
      else db.ordens.push({ id: uid(), entrega: "", ...payload });
      save(); render(); toast(item ? "Ordem atualizada." : "Ordem de serviço criada.");
    });
  }

  /* ---------------- impressão da OS ---------------- */
  function imprimirOS(id) {
    const ordem = db.ordens.find((item) => item.id === id);
    if (!ordem) return;
    const cli = cliente(ordem.clienteId);
    const eq = equipamento(ordem.equipamentoId);
    const cfg = db.config;
    const info = statusInfo(ordem.status);

    $("#print-area").innerHTML =
      '<div class="os-sheet">' +
      '<div class="os-head"><div><h1>' + esc(cfg.nome) + "</h1>" +
      "<p>CNPJ " + esc(cfg.cnpj) + "</p><p>" + esc(cfg.endereco) + "</p>" +
      "<p>" + esc(cfg.telefone) + " · " + esc(cfg.email) + "</p></div>" +
      '<div class="os-number"><span>ORDEM DE SERVIÇO</span><strong>' + esc(ordem.numero) + "</strong>" +
      "<p>Entrada: " + dataBR(ordem.dataEntrada) + "</p>" +
      '<span class="badge ' + info.cls + '">' + info.label + "</span></div></div>" +
      '<div class="os-grid">' +
      "<div><h4>Cliente</h4><p><strong>" + esc(cli.nome || "—") + "</strong></p>" +
      "<p>Telefone: " + esc(cli.telefone || "—") + "</p><p>CPF/CNPJ: " + esc(cli.documento || "—") + "</p>" +
      "<p>Endereço: " + esc((cli.endereco || "") + (cli.cidade ? " - " + cli.cidade : "")) + "</p></div>" +
      "<div><h4>Equipamento</h4><p><strong>" + esc((eq.tipo || "") + " " + (eq.marca || "") + " " + (eq.modelo || "")) + "</strong></p>" +
      "<p>Nº de série: " + esc(eq.serie || "—") + "</p><p>Técnico: " + esc(tecnicoNome(ordem.tecnicoId)) + "</p>" +
      "<p>Previsão de entrega: " + dataBR(ordem.previsao) + "</p></div></div>" +
      '<div class="os-grid"><div><h4>Descrição do problema</h4><p>' + esc(ordem.problema || "—") + "</p></div>" +
      "<div><h4>Serviço realizado</h4><p>" + esc(ordem.servico || "A definir") + "</p></div></div>" +
      '<table class="os-table"><thead><tr><th>Serviço</th><th>Situação do pagamento</th><th class="right">Valor</th></tr></thead><tbody>' +
      "<tr><td>" + esc(ordem.servico || ordem.problema || "Serviço técnico") + "</td><td>" +
      (ordem.pago ? "Pago" + (ordem.formaPagamento ? " · " + esc(ordem.formaPagamento) : "") : "Pendente") +
      '</td><td class="right">' + brl(ordem.valor) + "</td></tr>" +
      '<tr class="total"><td colspan="2">Total</td><td class="right">' + brl(ordem.valor) + "</td></tr></tbody></table>" +
      "<p class=\"os-note\">Garantia de " + esc(cfg.garantia) + " dias sobre o serviço executado, contados a partir da data de entrega. " +
      "Equipamentos não retirados em até 90 dias após o aviso de conclusão estarão sujeitos a taxa de armazenagem.</p>" +
      '<div class="os-sign"><div>Assinatura do cliente</div><div>' + esc(cfg.nome) + " · Responsável técnico</div></div>" +
      "</div>";

    window.print();
  }

  function verOS(id) {
    const ordem = db.ordens.find((item) => item.id === id);
    if (!ordem) return;
    abrirModal(ordem.numero, [
      { name: "cliente", label: "Cliente", value: clienteNome(ordem.clienteId), full: true },
      { name: "equipamento", label: "Equipamento", value: equipLabel(ordem.equipamentoId), full: true },
      { name: "tecnico", label: "Técnico responsável", value: tecnicoNome(ordem.tecnicoId) },
      { name: "status", label: "Status", value: statusInfo(ordem.status).label },
      { name: "problema", label: "Descrição do problema", value: ordem.problema || "—", full: true },
      { name: "servico", label: "Serviço realizado", value: ordem.servico || "A definir", full: true },
      { name: "valor", label: "Valor do serviço", value: brl(ordem.valor) },
      { name: "pagamento", label: "Pagamento", value: ordem.pago ? "Pago" : "Pendente" },
    ], null);
    const form = $("#modal-form");
    form.querySelectorAll("input, select, textarea").forEach((campo) => campo.setAttribute("readonly", "readonly"));
    const botaoSalvar = form.querySelector('button[type="submit"]');
    if (botaoSalvar) botaoSalvar.remove();
    const imprimir = document.createElement("button");
    imprimir.type = "button";
    imprimir.className = "btn btn-primary";
    imprimir.textContent = "Imprimir OS";
    imprimir.addEventListener("click", () => imprimirOS(id));
    form.querySelector(".form-actions").appendChild(imprimir);
  }

  /* ---------------- eventos ---------------- */
  document.addEventListener("click", (evento) => {
    const navItem = evento.target.closest(".nav-item");
    if (navItem) { goTo(navItem.dataset.page); return; }

    const goto = evento.target.closest("[data-goto]");
    if (goto) { goTo(goto.dataset.goto); return; }

    const novo = evento.target.closest("[data-new]");
    if (novo) {
      const tipo = novo.dataset.new;
      if (tipo === "cliente") formCliente(null);
      if (tipo === "tecnico") formTecnico(null);
      if (tipo === "equipamento") formEquipamento(null);
      return;
    }

    if (evento.target.closest("[data-new-os]")) { formOrdem(null); return; }

    const filtro = evento.target.closest("[data-filtro]");
    if (filtro) { filtroOrdens = filtro.dataset.filtro; renderOrdens(); return; }

    const fin = evento.target.closest("[data-fin]");
    if (fin) {
      filtroFin = fin.dataset.fin;
      document.querySelectorAll("[data-fin]").forEach((botao) => botao.classList.toggle("active", botao.dataset.fin === filtroFin));
      renderFinanceiro();
      return;
    }

    if (evento.target.closest("[data-close-modal]")) { fecharModal(); return; }

    const acao = evento.target.closest("[data-action]");
    if (acao) {
      const id = acao.dataset.id;
      switch (acao.dataset.action) {
        case "edit-cliente": formCliente(db.clientes.find((item) => item.id === id)); break;
        case "del-cliente":
          if (confirm("Excluir este cliente do cadastro?")) {
            db.clientes = db.clientes.filter((item) => item.id !== id);
            save(); render(); toast("Cliente removido.");
          }
          break;
        case "edit-tecnico": formTecnico(db.tecnicos.find((item) => item.id === id)); break;
        case "del-tecnico":
          if (confirm("Excluir este técnico do cadastro?")) {
            db.tecnicos = db.tecnicos.filter((item) => item.id !== id);
            save(); render(); toast("Técnico removido.");
          }
          break;
        case "edit-equipamento": formEquipamento(db.equipamentos.find((item) => item.id === id)); break;
        case "del-equipamento":
          if (confirm("Excluir este equipamento do cadastro?")) {
            db.equipamentos = db.equipamentos.filter((item) => item.id !== id);
            save(); render(); toast("Equipamento removido.");
          }
          break;
        case "edit-ordem": formOrdem(db.ordens.find((item) => item.id === id)); break;
        case "ver-ordem": verOS(id); break;
        case "del-ordem":
          if (confirm("Excluir esta ordem de serviço?")) {
            db.ordens = db.ordens.filter((item) => item.id !== id);
            save(); render(); toast("Ordem de serviço excluída.");
          }
          break;
        case "avancar-ordem": {
          const ordem = db.ordens.find((item) => item.id === id);
          const indice = STATUS.findIndex((item) => item.value === ordem.status);
          const proximo = STATUS[indice + 1];
          if (proximo) {
            ordem.status = proximo.value;
            if (proximo.value === "entregue") ordem.entrega = hoje();
            save(); render(); toast("Status atualizado para " + proximo.label + ".");
          }
          break;
        }
        case "pagar-ordem": {
          const ordem = db.ordens.find((item) => item.id === id);
          ordem.pago = !ordem.pago;
          if (ordem.pago && !ordem.formaPagamento) ordem.formaPagamento = "PIX";
          save(); render(); toast(ordem.pago ? "Recebimento registrado." : "Pagamento estornado.");
          break;
        }
        default: break;
      }
    }
  });

  $("#modal-form").addEventListener("submit", (evento) => {
    evento.preventDefault();
    if (!submitAtual) { fecharModal(); return; }
    const dados = {};
    new FormData(evento.target).forEach((valor, chave) => { dados[chave] = valor; });
    submitAtual(dados);
    fecharModal();
  });

  $("#modal-close").addEventListener("click", fecharModal);
  $("#modal-backdrop").addEventListener("click", (evento) => {
    if (evento.target === $("#modal-backdrop")) fecharModal();
  });
  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") fecharModal();
  });

  $("#menuBtn").addEventListener("click", abrirMenu);
  $("#overlay").addEventListener("click", fecharMenu);

  $("#config-form").addEventListener("submit", (evento) => {
    evento.preventDefault();
    const dados = new FormData(evento.target);
    db.config = {
      nome: dados.get("nome"),
      cnpj: dados.get("cnpj"),
      telefone: dados.get("telefone"),
      email: dados.get("email"),
      endereco: dados.get("endereco"),
      garantia: Number(dados.get("garantia")) || 0,
    };
    save();
    toast("Configurações salvas.");
  });

  /* ---------------- início ---------------- */
  render();
})();
