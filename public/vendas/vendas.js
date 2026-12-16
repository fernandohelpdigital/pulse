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
  var convite = document.getElementById("convite");
  function codigoValido(v) { return typeof v === "string" && /^[\w.-]{1,60}$/.test(v); }
  // Um visitante da revenda pode ter clicado em links de outras unidades.
  // Nunca usar a atribuição de comprador como identificação de vendedor.
  var ref = codigoValido(q.get("ref")) ? q.get("ref") : "";
  if (!convite) {
    try {
      if (ref) localStorage.setItem("hc_ref", JSON.stringify({ v: ref, t: Date.now() }));
      else if (!q.has("ref")) {
        var salvo = JSON.parse(localStorage.getItem("hc_ref") || "null");
        if (salvo && codigoValido(salvo.v) && Date.now() - salvo.t < 60 * 864e5) ref = salvo.v;
      }
    } catch (e) { /* o código do link vale mesmo sem armazenamento */ }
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

  if (convite) {
    prepararRevenda();
    return;
  }

  function prepararRevenda() {
    var codigo = convite.elements.codigo;
    var oferta = convite.elements.oferta;
    var periodo = convite.elements.periodo;
    var erro = document.getElementById("erro-codigo");
    var retorno = document.getElementById("retorno");
    var mensagem = document.getElementById("mensagem");
    var texto = mensagem.querySelector("textarea");
    codigo.value = ref;
    if (q.get("intervalo") === "ano") periodo.value = "ano";

    function atualizar() {
      retorno.textContent = erro.textContent = "";
      codigo.removeAttribute("aria-invalid");
      var valor = codigo.value.trim();
      var id = codigoValido(valor) ? valor : "";
      var anual = periodo.value === "ano";
      var plano = PLANOS[oferta.value];
      var preco = plano ? (anual
        ? "R$ " + brl(anualTotal(plano.mensal), 2) + " por ano"
        : "R$ " + brl(plano.mensal, 0) + " por mês") : "";
      document.getElementById("preco-convite").textContent = plano
        ? plano.nome + " · " + preco : "A clínica escolhe o plano no link.";
      var linkDemo = demo(id, periodo.value);
      document.querySelectorAll("[data-demo]").forEach(function (a) { a.href = linkDemo; });
      var link = new URL("/planos", location.origin);
      if (id) link.searchParams.set("ref", id);
      link.searchParams.set("intervalo", periodo.value);
      if (plano) link.searchParams.set("assinar", oferta.value);
      else link.hash = "planos";
      texto.value = id ? [
        "Olá! Que tal conhecer o HelpVitae? Você pode acompanhar uma consulta da agenda ao prontuário.",
        "Abra a demonstração sem cadastro e use apenas dados fictícios:\n" + linkDemo,
        (plano ? "Teste o plano " + plano.nome + " por 14 dias grátis. Depois, " + preco + "."
          : "Veja os planos e escolha um para testar por 14 dias grátis.") + "\n" + link.href,
      ].join("\n\n") : "Informe seu código de indicação para preparar o convite.";
    }

    function validar() {
      if (codigoValido(codigo.value.trim())) return true;
      erro.textContent = codigo.value.trim()
        ? "Use até 60 letras sem acento, números, pontos, traços ou sublinhados."
        : "Informe seu código ou peça um à HelpDigital pelo link abaixo.";
      codigo.setAttribute("aria-invalid", "true");
      codigo.focus();
      return false;
    }

    convite.addEventListener("input", atualizar);
    window.addEventListener("pageshow", atualizar);
    // No celular, deixe os controles de envio e o pedido de licença livres.
    if ("IntersectionObserver" in window) {
      var barra = document.querySelector(".fixo");
      new IntersectionObserver(function (entradas) {
        barra.hidden = entradas[0].isIntersecting;
      }).observe(convite);
    }
    atualizar();
    convite.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validar()) return;
      window.open("https://wa.me/?text=" + encodeURIComponent(texto.value), "_blank", "noopener,noreferrer");
      retorno.textContent = "Escolha a clínica no WhatsApp e confirme o envio.";
    });
    document.getElementById("copiar").addEventListener("click", async function () {
      if (!validar()) return;
      var copia = texto.value;
      try {
        await navigator.clipboard.writeText(copia);
        if (copia === texto.value) retorno.textContent = "Convite copiado com os dois links.";
      } catch (e) {
        mensagem.open = true;
        texto.focus();
        texto.select();
        retorno.textContent = "Copie a mensagem selecionada e envie à clínica.";
      }
    });
    document.getElementById("solicitar").addEventListener("click", function () {
      if (!validar()) return;
      if (!oferta.value) {
        retorno.textContent = "Escolha o plano vendido para solicitar a licença.";
        oferta.focus();
        return;
      }
      var pedido = "Olá, HelpDigital! Quero solicitar uma licença do HelpVitae.\n" +
        "Código da unidade: " + codigo.value.trim() + "\nPlano: " + PLANOS[oferta.value].nome +
        "\nPagamento: " + (periodo.value === "ano" ? "anual" : "mensal") +
        "\nClínica: ";
      window.open("https://wa.me/" + ZAP + "?text=" + encodeURIComponent(pedido), "_blank", "noopener,noreferrer");
      retorno.textContent = "Confirme o pedido no WhatsApp. A equipe orientará a ativação.";
    });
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
