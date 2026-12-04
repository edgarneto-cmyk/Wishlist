(() => {
  "use strict";

  const KEY = "wishlist_rascunho_v1";
  const $ = (s) => document.querySelector(s);
  const base = window.WISHLIST || { titulo: "Minha Wishlist", subtitulo: "", produtos: [] };
  const admin = location.hash === "#admin";

  // Rascunho local só vale no modo admin; visitantes sempre veem o produtos.js publicado.
  let estado = { titulo: base.titulo, subtitulo: base.subtitulo, produtos: base.produtos.map((p) => ({ ...p })) };
  if (admin) {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.produtos)) estado = d;
    } catch (e) { /* sem rascunho */ }
  }
  const salvarRascunho = () => {
    try { localStorage.setItem(KEY, JSON.stringify(estado)); } catch (e) { /* ignora */ }
  };

  const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const ROTULO = { 3: "Quero muito", 2: "Quero", 1: "Seria legal" };
  let filtroCat = "Todos";

  function el(tag, props = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    }
    kids.flat().forEach((c) => { if (c != null && c !== false) n.append(c); });
    return n;
  }

  function urlSegura(u) {
    try {
      const x = new URL(u);
      return x.protocol === "http:" || x.protocol === "https:" ? x.href : null;
    } catch (e) { return null; }
  }
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };

  /* ---------- Vitrine ---------- */
  function cartao(p) {
    const link = urlSegura(p.url);
    const imgUrl = urlSegura(p.imagem);
    const prio = Math.min(3, Math.max(1, Number(p.prioridade) || 2));
    return el("article", { class: "card" + (p.ganhou ? " done" : "") },
      el("div", { class: "thumb" },
        imgUrl && el("img", { src: imgUrl, alt: p.nome, loading: "lazy", referrerpolicy: "no-referrer",
          onerror: (e) => e.target.remove() }),
        p.ganhou && el("span", { class: "badge" }, "Já ganhei")
      ),
      el("div", { class: "body" },
        el("div", { class: "meta" },
          el("span", { class: "stars", title: ROTULO[prio] },
            "★".repeat(prio), el("span", { class: "off" }, "★".repeat(3 - prio))),
          el("span", {}, p.categoria || "")
        ),
        el("h3", {}, p.nome),
        p.nota && el("p", { class: "nota" }, p.nota),
        p.preco > 0 && el("div", { class: "preco" }, brl.format(p.preco)),
        link && el("a", { class: "btn", href: link, target: "_blank", rel: "noopener noreferrer" },
          "Ver em " + (host(link) || "loja"))
      )
    );
  }

  function ordenar(lista, modo) {
    const l = lista.slice();
    const preco = (p) => (p.preco > 0 ? p.preco : Infinity);
    if (modo === "menor") l.sort((a, b) => preco(a) - preco(b));
    else if (modo === "maior") l.sort((a, b) => (b.preco || 0) - (a.preco || 0));
    else if (modo === "recentes") l.reverse();
    else l.sort((a, b) => (b.prioridade || 0) - (a.prioridade || 0));
    return l.sort((a, b) => Number(!!a.ganhou) - Number(!!b.ganhou)); // ganhos vão pro fim
  }

  function renderChips() {
    const cats = ["Todos", ...new Set(estado.produtos.map((p) => p.categoria).filter(Boolean))];
    if (!cats.includes(filtroCat)) filtroCat = "Todos";
    const box = $("#chips");
    box.replaceChildren(...cats.map((c) =>
      el("button", { class: "chip", type: "button", "aria-pressed": String(c === filtroCat),
        onclick: () => { filtroCat = c; renderChips(); renderGrid(); } }, c)));
    box.hidden = cats.length <= 2;
  }

  function renderGrid() {
    const q = $("#busca").value.trim().toLowerCase();
    let lista = estado.produtos.filter((p) =>
      (filtroCat === "Todos" || p.categoria === filtroCat) &&
      (!q || (p.nome + " " + (p.nota || "") + " " + (p.categoria || "")).toLowerCase().includes(q)));
    lista = ordenar(lista, $("#ordem").value);
    $("#grid").replaceChildren(...lista.map(cartao));
    $("#vazio").hidden = lista.length > 0;
    $("#contagem").textContent = lista.length === 1 ? "1 item" : lista.length + " itens";
  }

  function renderCabecalho() {
    $("#titulo").textContent = estado.titulo || "Wishlist";
    $("#subtitulo").textContent = estado.subtitulo || "";
    document.title = estado.titulo || "Wishlist";
  }

  function renderTudo() { renderCabecalho(); renderChips(); renderGrid(); if (admin) renderAdmin(); }

  /* ---------- Admin ---------- */
  let editandoId = null;
  const msg = (id, t) => { $(id).textContent = t; };

  function renderAdmin() {
    $("#cats").replaceChildren(...[...new Set(estado.produtos.map((p) => p.categoria).filter(Boolean))]
      .map((c) => el("option", { value: c })));
    $("#lista-admin").replaceChildren(...estado.produtos.map((p) =>
      el("li", {},
        el("span", { class: "nm" }, p.nome),
        el("span", { class: "btns" },
          el("button", { type: "button", class: "ghost", onclick: () => editar(p.id) }, "Editar"),
          el("button", { type: "button", class: "ghost danger", onclick: () => remover(p.id) }, "Excluir")))));
  }

  function limparForm() {
    $("#form").reset();
    $("#f-prioridade").value = "2";
    editandoId = null;
    $("#form-titulo").textContent = "Adicionar produto";
    $("#btn-salvar").textContent = "Adicionar";
    $("#btn-cancelar").hidden = true;
    msg("#auto-msg", "");
  }

  function editar(id) {
    const p = estado.produtos.find((x) => x.id === id);
    if (!p) return;
    editandoId = id;
    $("#f-url").value = p.url || "";
    $("#f-nome").value = p.nome || "";
    $("#f-imagem").value = p.imagem || "";
    $("#f-preco").value = p.preco > 0 ? String(p.preco).replace(".", ",") : "";
    $("#f-categoria").value = p.categoria || "";
    $("#f-prioridade").value = String(p.prioridade || 2);
    $("#f-nota").value = p.nota || "";
    $("#f-ganhou").checked = !!p.ganhou;
    $("#form-titulo").textContent = "Editando produto";
    $("#btn-salvar").textContent = "Salvar alterações";
    $("#btn-cancelar").hidden = false;
    $("#form").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function remover(id) {
    const p = estado.produtos.find((x) => x.id === id);
    if (!p || !window.confirm('Excluir "' + p.nome + '"?')) return;
    estado.produtos = estado.produtos.filter((x) => x.id !== id);
    salvarRascunho();
    renderTudo();
  }

  const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : "p" + Date.now() + Math.random().toString(36).slice(2, 7));
  const lerPreco = (s) => {
    const n = parseFloat(String(s).replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}\b)/g, "").replace(",", "."));
    return Number.isFinite(n) && n > 0 ? n : 0;
  };

  async function autoPreencher() {
    const url = urlSegura($("#f-url").value.trim());
    if (!url) { msg("#auto-msg", "Cole um link válido (começando com https://)."); return; }
    msg("#auto-msg", "Buscando dados da página...");
    try {
      const r = await fetch("https://api.microlink.io/?url=" + encodeURIComponent(url));
      const j = await r.json();
      if (j.status !== "success") throw new Error("sem dados");
      const d = j.data || {};
      if (d.title && !$("#f-nome").value) $("#f-nome").value = d.title;
      if (d.image && d.image.url && !$("#f-imagem").value) $("#f-imagem").value = d.image.url;
      msg("#auto-msg", "Pronto. Confira os campos e informe o preço manualmente. Algumas lojas bloqueiam esse recurso; nesse caso, preencha à mão.");
    } catch (e) {
      msg("#auto-msg", "Não consegui ler essa página. Preencha nome e imagem manualmente.");
    }
  }

  function salvarForm(ev) {
    ev.preventDefault();
    const url = urlSegura($("#f-url").value.trim());
    if (!url) { msg("#auto-msg", "O link do produto precisa começar com http:// ou https://"); return; }
    const imagem = $("#f-imagem").value.trim();
    const item = {
      id: editandoId || novoId(),
      nome: $("#f-nome").value.trim(),
      url,
      imagem: urlSegura(imagem) ? imagem : "",
      preco: lerPreco($("#f-preco").value),
      categoria: $("#f-categoria").value.trim(),
      prioridade: Number($("#f-prioridade").value),
      nota: $("#f-nota").value.trim(),
      ganhou: $("#f-ganhou").checked
    };
    const i = estado.produtos.findIndex((x) => x.id === item.id);
    if (i >= 0) estado.produtos[i] = item; else estado.produtos.push(item);
    salvarRascunho();
    limparForm();
    renderTudo();
    msg("#admin-msg", "Rascunho salvo neste navegador. Baixe o produtos.js para publicar.");
  }

  function gerarArquivo() {
    const dados = { titulo: estado.titulo, subtitulo: estado.subtitulo, produtos: estado.produtos };
    return "// Gerado pelo modo admin. Substitua o produtos.js do site por este arquivo.\n" +
      "window.WISHLIST = " + JSON.stringify(dados, null, 2) + ";\n";
  }

  function baixar() {
    const blob = new Blob([gerarArquivo()], { type: "text/javascript" });
    const a = el("a", { href: URL.createObjectURL(blob), download: "produtos.js" });
    document.body.append(a); a.click(); a.remove();
    msg("#admin-msg", "Arquivo gerado. Substitua o produtos.js no seu site e publique de novo.");
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(gerarArquivo());
      msg("#admin-msg", "Código copiado. Cole dentro do produtos.js.");
    } catch (e) {
      msg("#admin-msg", "Não deu para copiar automaticamente. Use o botão de baixar.");
    }
  }

  function descartar() {
    if (!window.confirm("Descartar o rascunho e voltar para a lista publicada?")) return;
    try { localStorage.removeItem(KEY); } catch (e) { /* ignora */ }
    location.reload();
  }

  function iniciarAdmin() {
    $("#admin").hidden = false;
    $("#a-titulo").value = estado.titulo || "";
    $("#a-subtitulo").value = estado.subtitulo || "";
    $("#a-titulo").addEventListener("input", (e) => { estado.titulo = e.target.value; salvarRascunho(); renderCabecalho(); });
    $("#a-subtitulo").addEventListener("input", (e) => { estado.subtitulo = e.target.value; salvarRascunho(); renderCabecalho(); });
    $("#form").addEventListener("submit", salvarForm);
    $("#btn-auto").addEventListener("click", autoPreencher);
    $("#btn-cancelar").addEventListener("click", limparForm);
    $("#btn-baixar").addEventListener("click", baixar);
    $("#btn-copiar").addEventListener("click", copiar);
    $("#btn-descartar").addEventListener("click", descartar);
    $("#link-admin").hidden = true;
  }

  /* ---------- Início ---------- */
  $("#busca").addEventListener("input", renderGrid);
  $("#ordem").addEventListener("change", renderGrid);
  window.addEventListener("hashchange", () => location.reload());
  if (admin) iniciarAdmin();
  renderTudo();
})();
