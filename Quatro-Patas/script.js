/* =========================================================
   1. INDICADOR DE RESOLUÇÃO (remover em produção)
   ========================================================= */

function iniciarIndicador() {
    const indicador = document.querySelector("#dimensoes-janela");
    if (!indicador) return;

    function atualizarDimensoes() {
        indicador.textContent = `${window.innerWidth} × ${window.innerHeight} px`;
    }

    window.addEventListener("resize", atualizarDimensoes);
    atualizarDimensoes();
}


/* =========================================================
   2. MENU MOBILE
   ========================================================= */

function iniciarMenu() {
    const botaoMenu = document.querySelector(".botao-menu");
    const menu = document.querySelector("#menu-principal");
    if (!botaoMenu || !menu) return;

    const telaMobile = window.matchMedia("(max-width: 1023.98px)");
    const iconeMenu = botaoMenu.querySelector("i");

    function alternarMenu(abrir) {
        menu.classList.toggle("aberto", abrir);
        botaoMenu.setAttribute("aria-expanded", abrir);
        botaoMenu.setAttribute("aria-label", abrir ? "Fechar menu" : "Abrir menu");
        iconeMenu.className = abrir ? "fa-solid fa-xmark" : "fa-solid fa-bars";

        if (!abrir) {
            menu.querySelectorAll(".aberto").forEach((item) => item.classList.remove("aberto"));
        }
    }

    botaoMenu.addEventListener("click", () => {
        alternarMenu(!menu.classList.contains("aberto"));
    });

    // Itens com submenu: abrem/fecham no mobile e não navegam
    menu.querySelectorAll(".dropdown > a, .linha > a").forEach((link) => {
        link.addEventListener("click", (evento) => {
            evento.preventDefault();
            if (telaMobile.matches) link.parentElement.classList.toggle("aberto");
        });
    });

    // Links de âncora fecham o menu
    menu.querySelectorAll('a[href^="#"]:not([href="#"])').forEach((link) => {
        link.addEventListener("click", () => alternarMenu(false));
    });

    // Ao ir para o desktop, o menu mobile é fechado
    telaMobile.addEventListener("change", (evento) => {
        if (!evento.matches) alternarMenu(false);
    });
}


/* =========================================================
   3. MÉTRICAS: CONTADORES ANIMADOS
   ========================================================= */

/* Executa "callback" uma única vez quando cada elemento aparece na tela */
function quandoAparecer(elementos, limite, callback) {
    if (!("IntersectionObserver" in window)) {
        elementos.forEach(callback);
        return;
    }

    const observador = new IntersectionObserver((entradas, obs) => {
        entradas.forEach((entrada) => {
            if (!entrada.isIntersecting) return;

            callback(entrada.target);
            obs.unobserve(entrada.target);
        });
    }, { threshold: limite });

    elementos.forEach((elemento) => observador.observe(elemento));
}

function iniciarContadores() {
    const DURACAO = 2000;
    const contadores = document.querySelectorAll(".contador");
    if (!contadores.length) return;

    quandoAparecer(contadores, 1, (contador) => {
        const valorFinal = Number(contador.dataset.valor);
        const sufixo = contador.dataset.sufixo || "";
        const inicio = performance.now();

        function animar(tempoAtual) {
            const progresso = Math.min((tempoAtual - inicio) / DURACAO, 1);
            const valorAtual = Math.floor(progresso * valorFinal);

            contador.textContent = valorAtual.toLocaleString("pt-BR") + sufixo;

            if (progresso < 1) requestAnimationFrame(animar);
        }

        requestAnimationFrame(animar);
    });
}


/* =========================================================
   INICIALIZAÇÃO
   ========================================================= */

iniciarIndicador();
iniciarMenu();
iniciarContadores();