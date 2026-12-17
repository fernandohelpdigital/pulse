/* Páginas públicas de vendas do HelpVitae (/planos e /revenda). Sem dependências. */
(function () {
  "use strict";
  var PLANOS = {
    essencial: { nome: "Essencial", mensal: 197 },
    profissional: { nome: "Profissional", mensal: 397 },
    clinica: { nome: "Clínica+", mensal: 697 },
  };
  var EXTRA = 49;
  var DESCONTO = 0.4;
  var ZAP = "5562985139000";

  function brl(v, casas) {
    return v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
  }
  function anualTotal(mensal) { return Math.round(mensal * 12 * (1 - DESCONTO) * 100) / 100; }
  function anualMes(mensal) { return Math.round(mensal * (1 - DESCONTO) * 100) / 100; }

  var q = new URLSearchParams(location.search);
  // Cada convite acompanha o próprio percurso. Nunca recuperar o vendedor
  // de outra aba, de outra pessoa neste navegador ou de uma visita antiga.
  var ref = q.get("ref") || "";
  var invalido = q.has("ref") && (q.getAll("ref").length !== 1 || !/^hv_[A-Za-z0-9_-]{43}$/.test(ref));
  if (invalido) ref = "invalido";
  if (ref) {
    document.querySelectorAll('a[href="/planos"], a[href="/revenda"]').forEach(function (a) {
      var destino = new URL(a.href);
      destino.searchParams.set("ref", ref);
      if (q.get("intervalo") === "ano") destino.searchParams.set("intervalo", "ano");
      a.href = destino.href;
    });
    document.querySelectorAll("[data-revenda]").forEach(function (a) { a.remove(); });
  }

  // Links de WhatsApp com mensagem pronta
  document.querySelectorAll("a[data-zap]").forEach(function (a) {
    var msg = a.getAttribute("data-zap") || "Olá! Quero saber mais sobre o HelpVitae.";
    a.href = "https://wa.me/" + ZAP + "?text=" + encodeURIComponent(msg);
    a.target = "_blank";
    a.rel = "noopener";
  });

  function demo(codigo, periodo) {
    var url = new URL("/admin?demo", location.origin);
    if (codigo) url.searchParams.set("ref", codigo);
    if (periodo === "ano") url.searchParams.set("intervalo", "ano");
    return url.href;
  }

  if (document.getElementById("convite")) {
    document.querySelectorAll("[data-demo]").forEach(function (a) { a.href = demo(ref, q.get("intervalo")); });
    return;
  }

  // Alternar mensal / anual
  var linksDemo = document.querySelectorAll('a[href^="/admin?demo"]');
  var intervalo = new URLSearchParams(location.search).get("intervalo") === "ano" ? "ano" : "mes";
  function pintar() {
    linksDemo.forEach(function (a) {
      a.href = demo(ref, intervalo);
    });
    document.querySelectorAll("[data-intervalo]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-intervalo") === intervalo));
    });
    document.querySelectorAll(".plano[data-plano]").forEach(function (card) {
      var p = PLANOS[card.getAttribute("data-plano")];
      if (!p) return;
      var valor = card.querySelector(".valor");
      var obs = card.querySelector(".preco-obs");
      if (intervalo === "ano") {
        valor.textContent = brl(anualMes(p.mensal), 2);
        obs.innerHTML = "<s>R$ " + brl(p.mensal, 0) + "</s>R$ " + brl(anualTotal(p.mensal), 2) + " cobrado uma vez por ano.";
      } else {
        valor.textContent = brl(p.mensal, 0);
        obs.textContent = "Cobrado todo mês no cartão.";
      }
    });
    var extra = document.getElementById("extra-texto");
    if (extra) {
      extra.textContent = intervalo === "ano"
        ? "Precisa de mais profissionais? No anual, cada um a mais sai por R$ " + brl(anualMes(EXTRA), 2) + " por mês."
        : "Precisa de mais profissionais? Cada um a mais custa R$ " + brl(EXTRA, 0) + " por mês.";
    }
    resumo();
  }
  document.querySelectorAll("[data-intervalo]").forEach(function (b) {
    b.addEventListener("click", function () { intervalo = b.getAttribute("data-intervalo"); pintar(); });
  });

  // Formulário de cadastro
  var dlg = document.getElementById("assinar");
  var form = document.getElementById("form-assinar");
  function resumo() {
    if (!form) return;
    var p = PLANOS[form.plano.value];
    var anual = form.intervalo.value === "ano";
    var texto = p.nome + ", " + (anual
      ? "R$ " + brl(anualTotal(p.mensal), 2) + " por ano (R$ " + brl(anualMes(p.mensal), 2) + " por mês)"
      : "R$ " + brl(p.mensal, 0) + " por mês") + ". Primeira cobrança só depois de 14 dias.";
    document.getElementById("f-resumo").textContent = texto;
  }
  function abrir(plano) {
    if (!dlg || !form) return;
    if (PLANOS[plano]) form.plano.value = plano;
    form.intervalo.value = intervalo;
    resumo();
    document.getElementById("f-erro").textContent = "";
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    form.nome.focus();
  }
  document.querySelectorAll("[data-assinar]").forEach(function (b) {
    b.addEventListener("click", function () { abrir(b.getAttribute("data-assinar")); });
  });
  document.querySelectorAll("[data-fechar]").forEach(function (b) {
    b.addEventListener("click", function () { dlg.close(); });
  });
  if (dlg) dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });

  if (form) {
    form.plano.addEventListener("change", resumo);
    form.intervalo.addEventListener("change", resumo);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var erro = document.getElementById("f-erro");
      var botao = document.getElementById("f-enviar");
      erro.textContent = "";
      if (invalido) return falha("Convite inválido. Peça um novo link à unidade que indicou o HelpVitae.");
      if (form.nome.value.trim().length < 2) return falha("Informe o seu nome.", form.nome);
      if (form.clinica.value.trim().length < 2) return falha("Informe o nome da clínica.", form.clinica);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.value.trim())) return falha("Confira o e-mail.", form.email);
      if (form.senha.value.length < 10) return falha("A senha precisa ter pelo menos 10 caracteres.", form.senha);
      if (!form.aceite.checked) return falha("Aceite os termos para continuar.", form.aceite);
      botao.disabled = true;
      botao.textContent = "Criando sua conta…";
      fetch("/api/public/assinar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          nome: form.nome.value, clinica: form.clinica.value, email: form.email.value,
          whatsapp: form.whatsapp.value, senha: form.senha.value,
          plano: form.plano.value, intervalo: form.intervalo.value, ref: ref,
        }),
      })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          if (res.ok && res.d.url) { botao.textContent = "Abrindo o pagamento seguro…"; location.href = res.d.url; return; }
          erro.textContent = (res.d && res.d.error) || "Não foi possível criar a conta agora.";
          if (res.d && res.d.code === "EMAIL_EXISTS") {
            var a = document.createElement("a");
            a.href = "/admin";
            a.textContent = " Entrar no painel";
            erro.appendChild(a);
          }
          reativar();
        })
        .catch(function () { erro.textContent = "Sem conexão. Tente de novo em instantes."; reativar(); });
      function reativar() { botao.disabled = false; botao.textContent = "Continuar para o pagamento seguro"; }
    });
  }
  function falha(msg, campo) {
    document.getElementById("f-erro").textContent = msg;
    if (campo) campo.focus();
  }

  // Abre o formulário direto com ?assinar=plano (útil para links de campanha)
  try {
    var pre = new URLSearchParams(location.search).get("assinar");
    if (pre && Object.hasOwn(PLANOS, pre)) abrir(pre);
  } catch (e) { /* ignora */ }

  pintar();
})();
