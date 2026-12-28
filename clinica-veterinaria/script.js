"use strict";

/* ===== Configurações ===== */

const NUMERO_WHATSAPP = "5511999999999";
const FUSO_HORARIO = "America/Sao_Paulo";
const HORARIO_CONSULTAS = { abre: 8, fecha: 20, diasFechados: ["Sun"] };
const INTERVALO_TESTEMUNHOS = 8000;

const reduzMovimento = window.matchMedia("(prefers-reduced-motion: reduce)");
const telaDesktop = window.matchMedia("(min-width: 1024px)");


/* ===== Utilitários ===== */

function aoAparecer(elementos, callback, opcoes = { threshold: 0.4 }) {
    const lista = [...elementos];
    if (lista.length === 0) return;

    if (!("IntersectionObserver" in window)) {
        lista.forEach(callback);
        return;
    }

    const observador = new IntersectionObserver((entradas, obs) => {
        entradas.forEach((entrada) => {
            if (!entrada.isIntersecting) return;
            callback(entrada.target);
            obs.unobserve(entrada.target);
        });
    }, opcoes);

    lista.forEach((el) => observador.observe(el));
}

function adicionarSwipe(elemento, aoAnterior, aoProximo) {
    let inicioX = null;
    let inicioY = null;

    elemento.addEventListener("touchstart", (evento) => {
        inicioX = evento.touches[0].clientX;
        inicioY = evento.touches[0].clientY;
    }, { passive: true });

    elemento.addEventListener("touchend", (evento) => {
        if (inicioX === null) return;

        const distanciaX = evento.changedTouches[0].clientX - inicioX;
        const distanciaY = evento.changedTouches[0].clientY - inicioY;
        inicioX = null;

        if (Math.abs(distanciaX) > 50 && Math.abs(distanciaX) > Math.abs(distanciaY)) {
            distanciaX < 0 ? aoProximo() : aoAnterior();
        }
    }, { passive: true });
}

function aoRedimensionar(callback) {
    let agendado = false;
    window.addEventListener("resize", () => {
        if (agendado) return;
        agendado = true;
        requestAnimationFrame(() => {
            agendado = false;
            callback();
        });
    });
}

function definirVisibilidade(elemento, visivel) {
    elemento.toggleAttribute("inert", !visivel);
    elemento.setAttribute("aria-hidden", String(!visivel));
}


/* ===== Menu ===== */

function iniciarMenu() {
    const botao = document.querySelector(".botao-menu");
    const nav = document.querySelector(".menu-principal");
    if (!botao || !nav) return;

    const icone = botao.querySelector("i");
    const gatilhos = nav.querySelectorAll(".dropdown > a, .linha > a");

    gatilhos.forEach((gatilho) => gatilho.setAttribute("aria-expanded", "false"));

    function fecharItem(item) {
        item.classList.remove("aberto");
        item.querySelector(":scope > a")?.setAttribute("aria-expanded", "false");
        item.querySelectorAll(".aberto").forEach(fecharItem);
    }

    function definirMenuAberto(aberto) {
        nav.classList.toggle("aberto", aberto);
        botao.setAttribute("aria-expanded", String(aberto));
        botao.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
        icone?.classList.toggle("fa-bars", !aberto);
        icone?.classList.toggle("fa-xmark", aberto);

        if (!aberto) nav.querySelectorAll(".aberto").forEach(fecharItem);
    }

    botao.addEventListener("click", () => {
        definirMenuAberto(!nav.classList.contains("aberto"));
    });

    nav.addEventListener("click", (evento) => {
        const link = evento.target.closest("a");
        if (!link) return;

        const item = link.parentElement;
        const ehGatilho = item.matches(".dropdown, .linha") && link === item.firstElementChild;

        if (ehGatilho) {
            evento.preventDefault();
            if (telaDesktop.matches) return;

            const abrir = !item.classList.contains("aberto");
            item.parentElement.querySelectorAll(":scope > .aberto").forEach(fecharItem);
            item.classList.toggle("aberto", abrir);
            link.setAttribute("aria-expanded", String(abrir));
            return;
        }

        if (link.getAttribute("href") === "#") evento.preventDefault();
        if (!telaDesktop.matches) definirMenuAberto(false);
    });

    document.addEventListener("keydown", (evento) => {
        if (evento.key !== "Escape") return;

        if (nav.classList.contains("aberto") && !telaDesktop.matches) {
            definirMenuAberto(false);
            botao.focus();
        } else if (telaDesktop.matches && nav.contains(document.activeElement)) {
            document.activeElement.blur();
        }
    });

    document.addEventListener("click", (evento) => {
        if (telaDesktop.matches || !nav.classList.contains("aberto")) return;
        if (!nav.contains(evento.target) && !botao.contains(evento.target)) {
            definirMenuAberto(false);
        }
    });

    telaDesktop.addEventListener("change", () => definirMenuAberto(false));
}


/* ===== Botões de agendamento ===== */

function iniciarAgendamento() {
    const secao = document.querySelector("#fale-conosco");
    const nome = document.querySelector("#nome");
    const mensagem = document.querySelector("#mensagem");

    document.querySelectorAll("[data-tipo]").forEach((botao) => {
        botao.addEventListener("click", () => {
            const servico = botao.dataset.tipo === "exame" ? "um exame" : "uma consulta";
            const texto = `Olá! Gostaria de agendar ${servico} para o meu pet.`;

            if (!secao || !mensagem) {
                window.open(`https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(texto)}`, "_blank");
                return;
            }

            if (!mensagem.value.trim() || mensagem.dataset.automatica === "true") {
                mensagem.value = texto;
                mensagem.dataset.automatica = "true";
                mensagem.dispatchEvent(new Event("input", { bubbles: true }));
            }

            secao.scrollIntoView({ behavior: reduzMovimento.matches ? "auto" : "smooth", block: "start" });
            nome?.focus({ preventScroll: true });
        });
    });
}


/* ===== Contadores ===== */

function iniciarContadores() {
    const formatador = new Intl.NumberFormat("pt-BR");

    function escrever(elemento, valor) {
        elemento.textContent = formatador.format(valor) + (elemento.dataset.sufixo || "");
    }

    aoAparecer(document.querySelectorAll(".contador[data-valor]"), (elemento) => {
        const alvo = Number(elemento.dataset.valor) || 0;

        if (reduzMovimento.matches) {
            escrever(elemento, alvo);
            return;
        }

        const duracao = 2000;
        const inicio = performance.now();

        function passo(agora) {
            const progresso = Math.min((agora - inicio) / duracao, 1);
            const suavizado = 1 - Math.pow(1 - progresso, 3);
            escrever(elemento, Math.round(alvo * suavizado));
            if (progresso < 1) requestAnimationFrame(passo);
        }

        requestAnimationFrame(passo);
    }, { threshold: 0.5 });
}


/* ===== Barras de progresso ===== */

function iniciarBarras() {
    aoAparecer(document.querySelectorAll(".progresso[data-porcentagem]"), (barra) => {
        const valor = Math.min(Math.max(Number(barra.dataset.porcentagem) || 0, 0), 100);
        barra.style.width = `${valor}%`;
    }, { threshold: 0.5 });
}


/* ===== Carrossel de testemunhos ===== */

function iniciarTestemunhos() {
    const secao = document.querySelector(".testemunhos");
    if (!secao) return;

    const janela = secao.querySelector(".janela-testemunhos");
    const trilho = secao.querySelector(".trilho-testemunhos");
    const botaoAnterior = secao.querySelector(".seta-esquerda");
    const botaoProximo = secao.querySelector(".seta-direita");
    const areaPontos = secao.querySelector(".pontos-testemunhos");
    const slides = trilho ? [...trilho.querySelectorAll(".slide-testemunho")] : [];
    if (!janela || slides.length === 0) return;

    let atual = 0;
    let timer = null;
    const estado = { mouse: false, foco: false, visivel: false };

    const pontos = slides.map((slide, indice) => {
        const nomePet = slide.querySelector("h3")?.textContent.trim() || "";
        const ponto = document.createElement("button");
        ponto.type = "button";
        ponto.className = "ponto-testemunho";
        ponto.setAttribute("aria-label", `Ir para o testemunho ${indice + 1}${nomePet ? `: ${nomePet}` : ""}`);
        ponto.addEventListener("click", () => irPara(indice));
        areaPontos?.append(ponto);
        return ponto;
    });

    function ajustarAltura() {
        janela.style.height = `${slides[atual].offsetHeight}px`;
    }

    function irPara(indice, manual = true) {
        atual = (indice + slides.length) % slides.length;

        janela.setAttribute("aria-live", manual ? "polite" : "off");
        trilho.style.transform = `translateX(-${atual * 100}%)`;

        slides.forEach((slide, i) => definirVisibilidade(slide, i === atual));
        pontos.forEach((ponto, i) => {
            ponto.classList.toggle("ativo", i === atual);
            ponto.setAttribute("aria-current", i === atual ? "true" : "false");
        });

        ajustarAltura();
        if (manual) reiniciarAutoplay();
    }

    function pararAutoplay() {
        clearInterval(timer);
        timer = null;
    }

    function reiniciarAutoplay() {
        pararAutoplay();
        const pausado = estado.mouse || estado.foco || !estado.visivel || document.hidden || reduzMovimento.matches;
        if (!pausado) timer = setInterval(() => irPara(atual + 1, false), INTERVALO_TESTEMUNHOS);
    }

    botaoAnterior?.addEventListener("click", () => irPara(atual - 1));
    botaoProximo?.addEventListener("click", () => irPara(atual + 1));
    adicionarSwipe(janela, () => irPara(atual - 1), () => irPara(atual + 1));

    secao.addEventListener("keydown", (evento) => {
        if (evento.key === "ArrowLeft") irPara(atual - 1);
        if (evento.key === "ArrowRight") irPara(atual + 1);
    });

    secao.addEventListener("mouseenter", () => { estado.mouse = true; reiniciarAutoplay(); });
    secao.addEventListener("mouseleave", () => { estado.mouse = false; reiniciarAutoplay(); });
    secao.addEventListener("focusin", () => { estado.foco = true; reiniciarAutoplay(); });
    secao.addEventListener("focusout", (evento) => {
        if (secao.contains(evento.relatedTarget)) return;
        estado.foco = false;
        reiniciarAutoplay();
    });

    document.addEventListener("visibilitychange", reiniciarAutoplay);
    reduzMovimento.addEventListener("change", reiniciarAutoplay);

    if ("IntersectionObserver" in window) {
        new IntersectionObserver(([entrada]) => {
            estado.visivel = entrada.isIntersecting;
            reiniciarAutoplay();
        }, { threshold: 0.3 }).observe(secao);
    } else {
        estado.visivel = true;
    }

    if ("ResizeObserver" in window) {
        const observador = new ResizeObserver(ajustarAltura);
        slides.forEach((slide) => observador.observe(slide));
    } else {
        aoRedimensionar(ajustarAltura);
    }

    irPara(0, false);
}


/* ===== Carrossel de avaliações ===== */

function iniciarAvaliacoes() {
    const secao = document.querySelector(".avaliacoes");
    if (!secao) return;

    const janela = secao.querySelector(".janela-avaliacoes");
    const trilho = secao.querySelector(".trilho-avaliacoes");
    const botaoAnterior = secao.querySelector(".seta-avaliacao-anterior");
    const botaoProximo = secao.querySelector(".seta-avaliacao-proximo");
    const itens = trilho ? [...trilho.querySelectorAll(".item-avaliacao")] : [];
    if (!janela || itens.length === 0) return;

    let indice = 0;

    const porVez = () => Math.max(1, parseInt(getComputedStyle(secao).getPropertyValue("--por-vez"), 10) || 1);
    const maximo = () => Math.max(0, itens.length - porVez());

    function atualizar(anunciar = false) {
        const quantidade = porVez();
        indice = Math.min(indice, maximo());

        janela.setAttribute("aria-live", anunciar ? "polite" : "off");
        trilho.style.transform = `translateX(-${indice * (100 / quantidade)}%)`;

        itens.forEach((item, i) => {
            definirVisibilidade(item, i >= indice && i < indice + quantidade);
        });
    }

    function proximo() {
        indice = indice >= maximo() ? 0 : Math.min(indice + porVez(), maximo());
        atualizar(true);
    }

    function anterior() {
        indice = indice <= 0 ? maximo() : Math.max(indice - porVez(), 0);
        atualizar(true);
    }

    botaoProximo?.addEventListener("click", proximo);
    botaoAnterior?.addEventListener("click", anterior);
    adicionarSwipe(janela, anterior, proximo);
    aoRedimensionar(() => atualizar());

    atualizar();
}


/* ===== Status de atendimento ===== */

function iniciarStatusAtendimento() {
    const status = document.querySelector(".status-atendimento");
    const texto = status?.querySelector(".texto-status");
    if (!status || !texto) return;

    const formatador = new Intl.DateTimeFormat("en-US", {
        timeZone: FUSO_HORARIO,
        weekday: "short",
        hour: "numeric",
        hourCycle: "h23",
    });

    function atualizar() {
        const partes = Object.fromEntries(
            formatador.formatToParts(new Date()).map((parte) => [parte.type, parte.value])
        );
        const hora = Number(partes.hour);
        const consultasAbertas =
            !HORARIO_CONSULTAS.diasFechados.includes(partes.weekday) &&
            hora >= HORARIO_CONSULTAS.abre &&
            hora < HORARIO_CONSULTAS.fecha;

        status.classList.toggle("consultas-abertas", consultasAbertas);

        const novoTexto = consultasAbertas
            ? "Consultas e emergência 24h abertas agora"
            : "Emergência 24h aberta agora";

        if (texto.textContent !== novoTexto) texto.textContent = novoTexto;
    }

    atualizar();
    setInterval(atualizar, 60000);
}


/* ===== Dúvidas frequentes ===== */

function iniciarDuvidas() {
    const botoes = [...document.querySelectorAll(".botao-duvida")];

    function definirAberto(botao, aberto) {
        botao.setAttribute("aria-expanded", String(aberto));
        botao.closest(".item-duvida")?.classList.toggle("aberto", aberto);
    }

    botoes.forEach((botao) => {
        botao.addEventListener("click", () => {
            const abrir = botao.getAttribute("aria-expanded") !== "true";
            botoes.forEach((outro) => {
                if (outro !== botao) definirAberto(outro, false);
            });
            definirAberto(botao, abrir);
        });
    });
}


/* ===== Formulário de contato ===== */

function mascararTelefone(valor) {
    const digitos = valor.replace(/\D/g, "").slice(0, 11);

    if (digitos.length === 0) return "";
    if (digitos.length <= 2) return `(${digitos}`;
    if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
    if (digitos.length <= 10) return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

function iniciarFormulario() {
    const form = document.querySelector("#formulario-contato");
    if (!form) return;

    const campos = {
        nome: form.querySelector("#nome"),
        telefone: form.querySelector("#telefone"),
        mensagem: form.querySelector("#mensagem"),
    };
    if (Object.values(campos).some((campo) => !campo)) return;

    const unidade = form.querySelector("#unidade");
    const contador = form.querySelector("#contador-mensagem");
    const status = form.querySelector(".status-formulario");
    const limite = campos.mensagem.maxLength > 0 ? campos.mensagem.maxLength : 600;

    const regras = {
        nome(valor) {
            const texto = valor.trim();
            if (!texto) return "Informe seu nome.";
            if (texto.length < 2) return "O nome precisa ter pelo menos 2 letras.";
            if (!/^[\p{L}\s'.-]+$/u.test(texto)) return "Use apenas letras no nome.";
            return "";
        },
        telefone(valor) {
            const digitos = valor.replace(/\D/g, "");
            if (!digitos) return "Informe seu telefone ou WhatsApp.";
            if (digitos.length < 10) return "Digite o telefone completo, com DDD.";
            if (digitos.length === 11 && digitos[2] !== "9") return "Celulares começam com 9 depois do DDD.";
            return "";
        },
        mensagem(valor) {
            const texto = valor.trim();
            if (!texto) return "Escreva sua mensagem.";
            if (texto.length < 10) return "Conte um pouco mais (mínimo de 10 caracteres).";
            return "";
        },
    };

    function validar(nomeCampo) {
        const campo = campos[nomeCampo];
        const erro = regras[nomeCampo](campo.value);
        const saida = form.querySelector(`#erro-${nomeCampo}`);

        campo.setAttribute("aria-invalid", erro ? "true" : "false");
        if (saida) saida.textContent = erro;
        return !erro;
    }

    function atualizarContador() {
        if (!contador) return;
        const total = campos.mensagem.value.length;
        contador.textContent = `${total}/${limite}`;
        contador.classList.toggle("limite", total >= limite * 0.9);
    }

    function mostrarStatus(texto, tipo, link) {
        if (!status) return;
        status.className = `status-formulario campo-inteiro ${tipo}`;
        status.textContent = texto;

        if (link) {
            const ancora = document.createElement("a");
            ancora.href = link;
            ancora.target = "_blank";
            ancora.rel = "noopener noreferrer";
            ancora.textContent = "Abrir o WhatsApp";
            status.append(" ", ancora);
        }
    }

    function limparStatus() {
        if (!status || !status.textContent) return;
        status.textContent = "";
        status.className = "status-formulario campo-inteiro";
    }

    campos.telefone.addEventListener("input", () => {
        campos.telefone.value = mascararTelefone(campos.telefone.value);
    });

    campos.mensagem.addEventListener("input", (evento) => {
        if (evento.isTrusted) delete campos.mensagem.dataset.automatica;
        atualizarContador();
    });

    Object.entries(campos).forEach(([nomeCampo, campo]) => {
        campo.addEventListener("blur", () => {
            if (campo.value.trim()) validar(nomeCampo);
        });

        campo.addEventListener("input", () => {
            limparStatus();
            if (campo.getAttribute("aria-invalid") === "true") validar(nomeCampo);
        });
    });

    form.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const invalidos = Object.keys(campos).filter((nomeCampo) => !validar(nomeCampo));
        if (invalidos.length > 0) {
            campos[invalidos[0]].focus();
            mostrarStatus("Confira os campos destacados antes de enviar.", "erro");
            return;
        }

        const linhas = [
            `Olá! Meu nome é ${campos.nome.value.trim()}.`,
            `Telefone: ${campos.telefone.value}`,
            unidade?.value ? `Unidade de preferência: ${unidade.value}` : null,
            "",
            campos.mensagem.value.trim(),
        ].filter((linha) => linha !== null);

        const url = `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(linhas.join("\n"))}`;
        const novaAba = window.open(url, "_blank");

        if (novaAba) {
            novaAba.opener = null;
            form.reset();
            delete campos.mensagem.dataset.automatica;
            Object.values(campos).forEach((campo) => campo.removeAttribute("aria-invalid"));
            atualizarContador();
            mostrarStatus("Tudo certo! Abrimos o WhatsApp com a sua mensagem. Não abriu?", "sucesso", url);
        } else {
            mostrarStatus("O navegador bloqueou a nova aba. Clique para continuar:", "erro", url);
        }
    });

    atualizarContador();
}


/* ===== Imagens com falha ===== */

function iniciarImagensSeguras() {
    document.querySelectorAll(".foto-blog img, .foto-unidade img").forEach((imagem) => {
        function tratarErro() {
            if (imagem.closest(".foto-blog")) {
                imagem.remove();
            } else {
                imagem.hidden = true;
            }
        }

        if (imagem.complete && imagem.naturalWidth === 0 && imagem.currentSrc) {
            tratarErro();
        } else {
            imagem.addEventListener("error", tratarErro, { once: true });
        }
    });
}


/* ===== Inicialização ===== */

iniciarMenu();
iniciarAgendamento();
iniciarContadores();
iniciarBarras();
iniciarTestemunhos();
iniciarAvaliacoes();
iniciarStatusAtendimento();
iniciarDuvidas();
iniciarFormulario();
iniciarImagensSeguras();
