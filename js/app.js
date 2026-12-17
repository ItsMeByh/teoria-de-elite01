const $ = (s, r = document) => r.querySelector(s);
const KEY = "te:v1";
const NIVEIS = ["Iniciante", "Aprendiz", "Leitor", "Músico", "Maestro"];
const CLAVES_INSTRUMENTOS = {
  violino: "Clave de Sol",
  viola: "Clave de Dó na 3ª linha",
  violoncelo: "Clave de Fá na 4ª linha",
  tuba: "Clave de Fá",
  trompete: "Clave de Sol",
  clarinete: "Clave de Sol",
  flauta: "Clave de Sol",
  orgao: "Claves de Sol e Fá"
};

const claveDoInstrumento = instrumento =>
  CLAVES_INSTRUMENTOS[instrumento] || "Clave não definida";
const NIVEIS_CONHEC = ["Não sei nada", "Sei pouco", "Sei o básico", "Sei bastante coisa", "Avançado"];
let S = null;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
const legacy = S && !S.uid ? S : null; // dados locais antigos, migrados no primeiro login
if (DB.on) S = null; // com banco, a fonte é a conta autenticada
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (DB.on && S && S.uid) DB.sync(S); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const nivel = () => Math.min(Math.floor(S.xp / 100), 4);
const pct = () => Math.round(S.feitas.length / LESSONS.length * 100);
const livre = l => {
  if (S?.admin === true) return true;
  if (S.feitas.includes(l.id)) return true;
  if (!S.inicio_curso) return l.id === 1;

  const inicio = new Date(S.inicio_curso);
  if (Number.isNaN(inicio.getTime())) return l.id === 1;

  const hoje = new Date();
  const dataBrasil = d => new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(d);

  const dias = Math.floor(
    (Date.parse(dataBrasil(hoje) + "T12:00:00Z") -
     Date.parse(dataBrasil(inicio) + "T12:00:00Z")) / 86400000
  );

  return l.id <= dias + 1 && (l.id === 1 || S.feitas.includes(l.id - 1));
};
const guia = m => `<div class="guia"><span class="sel">TE</span><p>${m}</p></div>`;
const barra = p => `<div class="barra"><i style="width:${p}%"></i></div>`;
const stat = (v, l) => `<div class="card stat"><b>${v}</b><span>${l}</span></div>`;
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 2600); }

const CONQ = [
  { id: "passo", nome: "Primeiro passo", d: "Concluiu a primeira aula.", ok: () => S.feitas.length >= 1 },
  { id: "ritmo", nome: "Ritmo constante", d: "Concluiu 5 aulas.", ok: () => S.feitas.length >= 5 },
  { id: "leitor", nome: "Leitor musical", d: "Tirou 70% ou mais em um simulado.", ok: () => S.simulados.some(s => s.p >= 70) },
  { id: "hist", nome: "Historiador", d: "Explorou todos os períodos da história.", ok: () => S.hist.length >= PERIODOS.length }
];
function checar() {
  CONQ.forEach(c => { if (!S.conquistas.includes(c.id) && c.ok()) { S.conquistas.push(c.id); toast("Conquista: " + c.nome); } });
  save();
}
function tick() {
  const dia = d => d.toISOString().slice(0, 10), hoje = dia(new Date());
  if (S.dia === hoje) return;
  S.streak = S.dia === dia(new Date(Date.now() - 864e5)) ? S.streak + 1 : 1;
  S.dia = hoje; save();
}

// ---------- Telas ----------
const home = () => `<section class="hero pg">
<svg class="pauta" viewBox="0 0 600 120" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<line x1="0" x2="600" y1="${20 + i * 20}" y2="${20 + i * 20}" style="--d:${i * .15}s"/>`).join("")}${[[120, 80], [210, 60], [300, 100], [390, 40], [480, 70]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="9" style="--d:${1 + i * .3}s"/>`).join("")}</svg>
<h1>Teoria de Elite</h1><p class="lead">Sua jornada musical começa aqui.</p>
<p class="mute">Uma plataforma gratuita para aprender música de forma organizada e constante: teoria, história, prática e avaliações em um só caminho.</p>
<a class="btn" href="#/${S ? "painel" : "entrada"}">${S ? "CONTINUAR" : "COMEÇAR"}</a></section>`;

const entrada = () => `<section class="pg"><h2>Antes de começar</h2><p class="mute">Seus dados ficam salvos apenas neste navegador.</p>
${guia("Sou o guia da sua jornada. Diga quem você é e eu organizo o caminho.")}
<form id="perfil"><label>Nome<input name="nome" required maxlength="40" autocomplete="given-name" value="${S ? esc(S.nome) : ""}"></label>
<label>Idade<input name="idade" type="number" min="5" max="120" required value="${S ? S.idade : ""}"></label>
<label>Seu nível de conhecimento musical<select name="nivel">${NIVEIS_CONHEC.map(n => `<option ${S && S.nivel === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
<button class="btn">${S ? "SALVAR PERFIL" : "ENTRAR NA JORNADA"}</button></form></section>`;

function proxima() { return LESSONS.find(l => !S.feitas.includes(l.id) && livre(l)); }

const painel = () => {
  const p = proxima(), n = nivel();
  return `<section class="pg"><p class="mute">Nível ${String(n + 1).padStart(2, "0")} · ${NIVEIS[n]}</p><h2>Olá, ${esc(S.nome)}</h2>
${barra(S.xp % 100)}<p class="mute">${S.xp % 100}/100 XP para o próximo nível</p>
<div class="grid">${stat(S.xp, "XP")}${stat(pct() + "%", "da jornada")}${stat(S.feitas.length + "/" + LESSONS.length, "aulas")}${stat(S.estrelas, "estrelas")}${stat(S.streak + " dia(s)", "sequência")}</div>
${guia(p ? `Seu próximo passo: <b>${esc(p.titulo)}</b>.` : "Você concluiu tudo o que está disponível. Novas aulas virão.")}
${p ? `<a class="btn" href="#/aula/${p.id}">${S.feitas.length ? "CONTINUAR" : "PRIMEIRA AULA"}</a>` : ""}
<h3 style="margin-top:32px">Conquistas</h3><div class="grid">${conqCards()}</div></section>`;
};
const conqCards = () => CONQ.map(c => `<div class="card conq ${S.conquistas.includes(c.id) ? "on" : ""}"><h3>${c.nome}</h3><span class="mute">${c.d}</span></div>`).join("");
const figurasRitmo = [
  { nome: "Semibreve", valor: 4 },
  { nome: "Mínima", valor: 2 },
  { nome: "Semínima", valor: 1 },
  { nome: "Colcheia", valor: 0.5 }
];

let indiceRitmo = 0;

const treinadorRitmo = () => {
  const figura = figurasRitmo[indiceRitmo];

  const preenchimento =
    figura.nome === "Semibreve" || figura.nome === "Mínima"
      ? "none"
      : "currentColor";

  return `
    <section class="pg" id="treinador-ritmo">
      <h2>🥁 Treinador de Ritmo</h2>
      <p>Aprenda a reconhecer figuras musicais!</p>

      <div class="card" style="margin:20px 0">
        <h3>🎼 Nível 1 — Valores musicais</h3>

        <p>Figura ${indiceRitmo + 1} de ${figurasRitmo.length}</p>
        <p>Considere a semínima valendo 1 tempo.</p>

        <svg viewBox="0 0 200 120"
             style="width:100%;max-width:220px;display:block;margin:20px auto"
             role="img"
             aria-label="Figura musical ${figura.nome}">

          <ellipse cx="90" cy="80"
                   rx="${figura.nome === "Semibreve" ? 17 : 13}"
                   ry="9"
                   fill="${preenchimento}"
                   stroke="currentColor"
                   stroke-width="3"
                   transform="rotate(-20 90 80)" />

          ${figura.nome !== "Semibreve" ? `
            <line x1="102" y1="78"
                  x2="102" y2="20"
                  stroke="currentColor"
                  stroke-width="3" />
          ` : ""}

          ${figura.nome === "Colcheia" ? `
            <path d="M102 20 Q140 28 122 62"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="3" />
          ` : ""}
        </svg>

        <p><b>🎵 Quantos tempos vale esta figura?</b></p>

        <div class="opcoes-ritmo">
          <button class="op" type="button" data-ritmo-resposta="0.5">½ tempo</button>
          <button class="op" type="button" data-ritmo-resposta="1">1 tempo</button>
          <button class="op" type="button" data-ritmo-resposta="2">2 tempos</button>
          <button class="op" type="button" data-ritmo-resposta="4">4 tempos</button>
        </div>

        <p id="resultado-ritmo" aria-live="polite"></p>

        <button class="btn" type="button"
                data-ritmo-proxima disabled>
          ${indiceRitmo === figurasRitmo.length - 1
            ? "🔄 Recomeçar treino"
            : "🎵 Próxima figura"}
        </button>
      </div>

      <a class="btn" href="#/curso">Voltar ao curso</a>
    </section>
  `;
};

document.addEventListener("click", e => {
  const proximo = e.target.closest("[data-ritmo-proxima]");

  if (proximo) {
    indiceRitmo = (indiceRitmo + 1) % figurasRitmo.length;

    const pagina = document.querySelector("#treinador-ritmo");

    if (pagina) {
      pagina.outerHTML = treinadorRitmo();
    }

    return;
  }

  const botao = e.target.closest("[data-ritmo-resposta]");
  if (!botao) return;

  const pagina = document.querySelector("#treinador-ritmo");
  if (!pagina) return;

  const resultado = pagina.querySelector("#resultado-ritmo");
  const resposta = Number(botao.dataset.ritmoResposta);
  const correta = figurasRitmo[indiceRitmo].valor;

  if (resposta === correta) {
    resultado.textContent = "✅ Parabéns! Você acertou!";
    resultado.style.color = "#75d88a";

    pagina.querySelector("[data-ritmo-proxima]").disabled = false;

    pagina.querySelectorAll("[data-ritmo-resposta]")
      .forEach(b => b.disabled = true);
  } else {
    resultado.textContent = "❌ Tente novamente!";
    resultado.style.color = "#ff8585";
  }
});
const menuCurso = () => `
  <section class="pg">
    <h2>🎓 Curso — Teoria de Elite</h2>
    <p>Escolha o que deseja estudar hoje!</p>

    <div class="grid">
   <a class="card" href="#/formacaoGeral">
        <h3>📚 Formação Musical Geral</h3>
        <p>Nível I — Básico</p>
        <p>Nível II — Intermediário</p>
        <p>Nível III — Avançado</p>
        <span>Entrar nas aulas →</span>
      </a>

     <a class="card" href="#/formacaoInstrumental">
  <h3>🎻 Formação por Instrumento</h3>
  <p>Violino, viola, flauta e outros instrumentos.</p>
  <span>Explorar instrumentos →</span>
</a>
    </div>

    <h3>🎮 Centro de Treinamento</h3>
    <p>Pratique suas habilidades musicais!</p>

    <div class="grid">
      <a class="card" href="#/desafioOuvido">
        <h3>🎧 Desafio de Ouvido Musical</h3>
        <p>Escute as notas e teste seu ouvido musical.</p>
        <span>Começar desafio →</span>
      </a>

      <a class="card" href="#/treinadorRitmo">
        <h3>🥁 Treinador de Ritmo</h3>
        <p>Aprenda a contar tempos e reconhecer figuras musicais.</p>
        <span>Começar treinamento →</span>
      </a>
    </div>
  </section>
`;
 const formacaoInstrumental = () => `
  <section class="pg">
    <h2>🎻 Formação por Instrumento</h2>
    <p>Escolha o instrumento que deseja estudar!</p>

    <div class="grid">

      <a class="card" href="#/metodoViolino">
        <h3>🎻 Violino</h3>
        <p>Método Musical Teoria de Elite — Violino.</p>
        <span>Explorar método →</span>
      </a>

      <div class="card">
        <h3>🎻 Viola</h3>
        <p>Formação específica para viola.</p>
        <span>Em desenvolvimento</span>
      </div>

      <div class="card">
        <h3>🎻 Violoncelo</h3>
        <p>Formação específica para violoncelo.</p>
        <span>Em desenvolvimento</span>
      </div>

      <div class="card">
        <h3>🪈 Flauta</h3>
        <p>Formação específica para flauta.</p>
        <span>Em desenvolvimento</span>
      </div>

    </div>

    <a class="btn" href="#/curso">
      ← Voltar ao curso
    </a>
  </section>
`;
const metodoViolino = () => `
  <section class="pg">
    <h2>🎻 Método Musical Teoria de Elite — Violino</h2>

    <p>
      Bem-vindo à formação de violino!
      Aqui você desenvolverá sua técnica, postura,
      afinação e interpretação musical.
    </p>
<div class="grid">
    <a class="card" href="#/materialViolino">
  <h3>📚 Método de Violino</h3>
  <p>Material didático organizado para seus estudos.</p>
  <span>Explorar material →</span>
</a>

      <div class="card">
        <h3>🎻 Aulas Práticas</h3>
        <p>Postura, arco, afinação e técnica instrumental.</p>
        <span>Em desenvolvimento</span>
      </div>

      <div class="card">
        <h3>🎥 Videoaulas</h3>
        <p>Explicações e demonstrações práticas.</p>
        <span>Em desenvolvimento</span>
      </div>

      <div class="card">
        <h3>📝 Exercícios e Avaliações</h3>
        <p>Acompanhe sua evolução no instrumento.</p>
        <span>Em desenvolvimento</span>
      </div>
    </div>

    <a class="btn" href="#/formacaoInstrumental">
      ← Voltar aos instrumentos
    </a>
  </section>
`;
const formacaoGeral = () => `
  <section class="pg">
    <h2>📚 Formação Musical Geral</h2>
    <p>Escolha seu nível de formação musical.</p>

    <div class="grid">
      <a class="card" href="#/jornada">
        <h3>🎵 Nível I — Básico</h3>
        <p>Aprenda os fundamentos da música.</p>
        <span>Entrar no Nível I →</span>
      </a>

      <div class="card">
        <h3>🎼 Nível II — Intermediário</h3>
        <p>Aprofunde seus conhecimentos musicais.</p>
        <span>Em desenvolvimento</span>
      </div>

      <div class="card">
        <h3>🏆 Nível III — Avançado</h3>
        <p>Domine conteúdos musicais avançados.</p>
        <span>Em desenvolvimento</span>
      </div>
    </div>

    <a class="btn" href="#/curso">
      ← Voltar ao curso
    </a>
  </section>
`;
const materialViolino = () => `
  <section class="pg">
    <h2>📚 Método de Violino — Teoria de Elite</h2>

    <p>
      Bem-vindo ao seu material de estudos!
      Aqui você encontrará os conteúdos e exercícios
      do Método Musical Teoria de Elite — Violino.
    </p>

    <div class="grid">
      <div class="card">
        <h3>📖 Capítulos do Método</h3>
        <p>Conteúdos organizados para seu aprendizado.</p>
        <span>Em preparação</span>
      </div>

      <div class="card">
        <h3>📄 Materiais Complementares</h3>
        <p>Partituras e atividades para estudar.</p>
        <span>Em desenvolvimento</span>
      </div>

      <div class="card">
        <h3>🎯 Exercícios do Método</h3>
        <p>Pratique os conteúdos de cada capítulo.</p>
        <span>Em desenvolvimento</span>
      </div>
    </div>

    <a class="btn" href="#/metodoViolino">
      ← Voltar à formação de violino
    </a>
  </section>
`;
const jornada = () => `<section class="pg"><h2>Jornada musical</h2>
${!S.admin ? `
<div class="card" style="margin:20px 0">
  <h3>🎵 Qual instrumento você toca?</h3>
  <p>Escolha seu instrumento para personalizar seus estudos.</p>
  <select id="instrumento-aluno" style="width:100%;padding:12px;margin:10px 0">
    <option value="">Selecione seu instrumento</option>
    <option value="violino">Violino</option>
    <option value="viola">Viola</option>
    <option value="violoncelo">Violoncelo</option>
    <option value="tuba">Tuba</option>
    <option value="trompete">Trompete</option>
    <option value="clarinete">Clarinete</option>
    <option value="flauta">Flauta transversal</option>
    <option value="orgao">Órgão</option>
  </select>
<h3>🎓 Como você deseja estudar?</h3>

<p>Escolha como prefere aprender as claves musicais.</p>

<select id="modo-estudo" style="width:100%;padding:12px;margin:10px 0">
  <option value="focado">🎻 Focado no meu instrumento</option>
  <option value="completo">🎼 Estudo completo — diferentes claves</option>
</select>
<button class="btn" type="button" id="confirmar-instrumento" data-act="salvar-instrumento">
</button>
</div>
` : S.admin
  ? `<p class="mute">🛠️ Modo administrador: você poderá testar todos os instrumentos.</p>`
  : `<p class="mute">🎼 Instrumento escolhido: ${esc(S.instrumento)}</p>`}
<div class="novo-curriculo" style="margin:24px 0">

  <h2 style="font-size:36px;margin-bottom:10px">
    Formação Musical — Nível I
  </h2>

  <p class="mute" style="margin-bottom:32px">
    Sua jornada de aprendizado musical em 50 aulas.
  </p>

  ${STAGES.map(etapa => `
    <section style="margin:38px 0">

      <h2 style="font-size:30px;margin-bottom:22px">
        ${esc(etapa.nome)}
      </h2>

      <div style="display:grid;gap:14px">

        ${CURRICULO_NIVEL_1
          .filter(aula => aula.etapa === etapa.id)
          .map(aula => {

            const pronta = AULAS_NIVEL_1.find(
              a => a.numero === aula.numero
            );
         const estilo = "";

            const conteudo = `
              <span style="font-weight:700;font-size:18px">
                ${String(aula.numero).padStart(2, "0")}
              </span>

              <span style="flex:1;font-size:17px">
                ${esc(aula.titulo)}
              </span>

              <small class="mute">
                ${pronta ? "📖 Abrir" : "🔒 Em preparação"}
              </small>
            `;

            if (!pronta) {
              return `
                <div class="lic bloq" style="${estilo}">
                  ${conteudo}
                </div>
              `;
            }

            return `
              <a
                class="lic disponivel"
                href="#/aulaNivel1/${pronta.numero}"
                style="${estilo}"
              >
                ${conteudo}
              </a>
            `;

          }).join("")}

      </div>
    </section>
  `).join("")}

</div>

</section>`;

let okq = new Set();
let indiceNotaLeitura = 0;
function desenharPentagrama() {
 const modo = S?.modo_estudo || "focado";
  const instrumento = S?.instrumento || "violino";

  const claves = {
    violino: "sol",
    viola: "do",
    violoncelo: "fa",
    tuba: "fa",
    trompete: "sol",
    clarinete: "sol",
    flauta: "sol",
    orgao: "sol"
  };

  const clavePrincipal = claves[instrumento] || "sol";
  const claveAtual = modo === "focado" ? clavePrincipal : "sol";
  const notasLeitura = [
  { y: 70, sol: "Si", fa: "Ré", do: "Dó" },
  { y: 90, sol: "Sol", fa: "Si", do: "Lá" },
  { y: 50, sol: "Ré", fa: "Fá", do: "Mi" },
  { y: 110, sol: "Mi", fa: "Sol", do: "Fá" },
  { y: 30, sol: "Fá", fa: "Lá", do: "Sol" }
];

const notaAtual = notasLeitura[
  indiceNotaLeitura % notasLeitura.length
];
 const resposta = notaAtual[claveAtual];

const outrasNotas = ["Dó", "Ré", "Mi", "Fá", "Sol", "Lá", "Si"]
  .filter(nota => nota !== resposta)
  .slice(0, 3);

const opcoesLeitura = [...outrasNotas];

opcoesLeitura.splice(indiceNotaLeitura % 4, 0, resposta);
  return `
<div id="exercicio-leitura" class="card" data-resposta="${notaAtual[claveAtual]}" style="margin:18px 0">
      <h3>🎼 Pratique sua leitura musical</h3>

      <svg viewBox="0 0 400 150"
           style="width:100%;max-width:500px"
           role="img"
           aria-label="Pentagrama com cinco linhas">

        <line x1="30" y1="30" x2="370" y2="30" stroke="currentColor" />
        <line x1="30" y1="50" x2="370" y2="50" stroke="currentColor" />
        <line x1="30" y1="70" x2="370" y2="70" stroke="currentColor" />
        <line x1="30" y1="90" x2="370" y2="90" stroke="currentColor" />
        <line x1="30" y1="110" x2="370" y2="110" stroke="currentColor" />
<text
  x="40"
  y="${claveAtual === 'fa' ? 73 : claveAtual === 'do' ? 91 : 107}"
  font-size="${claveAtual === 'fa' ? 65 : claveAtual === 'do' ? 70 : 95}"
  font-family="serif"
  fill="currentColor"
>${claveAtual === 'fa' ? '𝄢' : claveAtual === 'do' ? '𝄡' : '𝄞'}</text>
<ellipse
  cx="220"
  cy="${notaAtual.y}"
  rx="12"
  ry="8"
  transform="rotate(-20 220 ${notaAtual.y})"
  fill="currentColor"
/>

<line
  x1="${notaAtual.y <= 50 ? 209 : 231}"
  y1="${notaAtual.y <= 50 ? notaAtual.y + 2 : notaAtual.y - 2}"
  x2="${notaAtual.y <= 50 ? 209 : 231}"
  y2="${notaAtual.y <= 50 ? notaAtual.y + 47 : notaAtual.y - 47}"
  stroke="currentColor"
  stroke-width="2.5"
/>
      </svg>
   <p><b>🎵 Qual nota está desenhada no pentagrama?</b></p>
<div class="opcoes-leitura">
${opcoesLeitura.map(nota => `
    <button
      type="button"
      class="op"
      data-act="responder-leitura"
      data-nota="${nota}"
    >
      ${nota}
    </button>
  `).join("")}
</div>

<p id="resultado-leitura"></p>

 <button
  type="button"
  class="btn"
  id="proxima-nota-leitura"
  data-act="proxima-nota-leitura"
  disabled
>
  🎵 Próxima nota
</button>
    </div>
  `;
}
function aula(id) {
  const l = LESSONS.find(x => x.id == id);
  if (!l) return `<section class="pg"><h2>Aula não encontrada</h2><a class="btn" href="#/jornada">Voltar</a></section>`;
  if (!livre(l)) return `<section class="pg"><h2>Aula bloqueada</h2><p class="mute">Conclua a aula anterior para liberar esta.</p><a class="btn" href="#/jornada">Voltar à jornada</a></section>`;
  const e = STAGES.find(x => x.id === l.etapa);
  if (!l.corpo) return `<section class="pg"><p class="mute">Etapa ${e.id} · ${e.nome}</p><h2>${l.titulo}</h2>${guia("Esta aula está em preparação.")}<a class="btn" href="#/jornada">Voltar à jornada</a></section>`;
  const feita = S.feitas.includes(l.id);
const claveAluno = S.admin
  ? null
  : S.instrumento
    ? claveDoInstrumento(S.instrumento)
    : null;
  okq = new Set(feita ? l.quiz.map((_, i) => i) : []);
  return `<section class="pg"><p class="mute">Etapa ${e.id} · ${e.nome} · Aula ${l.id}</p><h2>${l.titulo}</h2>
<p><b>Objetivo:</b> ${l.objetivo}</p><div class="card" style="margin:18px 0">${l.corpo.map(p => `<p>${p}</p>`).join("")}</div>
${claveAluno ? `<div class="card" style="margin:18px 0">
  <p>🎼 <b>Sua clave principal:</b> ${esc(claveAluno)}</p>
</div>` : ""}
${l.id === 8 ? desenharPentagrama() : ""}
<h3>Quiz</h3>${l.quiz.map((q, i) => `<div class="q"><p>${q.q}</p>${q.o.map((o, j) => `<button class="op" data-act="resp" data-q="${i}" data-o="${j}">${o}</button>`).join("")}</div>`).join("")}
<div class="card"><b>Resumo:</b> ${l.resumo}</div><p style="margin-top:22px">
<button class="btn" id="concluir" data-act="concluir" ${feita || okq.size === l.quiz.length ? "" : "disabled"}>${feita ? "AULA CONCLUÍDA ✓" : "CONCLUIR AULA"}</button></p></section>`;
}
function aulaNivel1(id) {
  const l = AULAS_NIVEL_1.find(x => x.numero == id);

  if (!l) {
    return `
      <section class="pg">
        <h2>Aula em preparação</h2>
        <p class="mute">Esta aula ainda não possui conteúdo.</p>
        <a class="btn" href="#/jornada">Voltar à jornada</a>
      </section>
    `;
  }

  const e = STAGES.find(x => x.id === l.etapa);

  return `
    <section class="pg">
      <p class="mute">
        Nível I · Etapa ${l.etapa} · Aula ${l.numero}
      </p>

      <h2>${esc(l.titulo)}</h2>

      <p><b>🎯 Objetivo:</b> ${esc(l.objetivo)}</p>

      <div class="card" style="margin:18px 0">
        ${l.corpo.map(p => `
          <p>${esc(p)}</p>
        `).join("")}
      </div>

      <h3>📝 Quiz</h3>

     <div id="quiz-nivel1">
  ${(l.quiz || []).map((q, i) => `
    <div class="q">
      <p><b>Questão ${i + 1}:</b> ${esc(q.q)}</p>

      ${q.o.map((opcao, j) => `
        <label style="display:flex;align-items:center;gap:12px;margin:12px 0;cursor:pointer">
          <input
            type="radio"
            name="quiz-nivel1-${l.numero}-${i}"
            value="${j}"
            style="width:18px;height:18px;min-height:18px;flex:none;margin:0"
          >
          <span>${esc(opcao)}</span>
        </label>
      `).join("")}
    </div>
  `).join("")}
</div>

      <div class="card" style="margin:18px 0">
       <button
  type="button"
  class="btn"
  data-act="corrigir-quiz-nivel1"
>
  Corrigir respostas
</button>

<div
  id="resultado-quiz-nivel1"
  role="status"
  aria-live="polite"
  style="margin-top:16px"
></div>

      <p class="mute">
        Correção e conclusão da aula em desenvolvimento.
      </p>

      <a class="btn" href="#/jornada">
        ← Voltar à jornada
      </a>
    </section>
  `;
}
function corrigirQuizNivel1() {
  const numero = Number(location.hash.split("/")[2]);
  const aulaAtual = AULAS_NIVEL_1.find(
    aula => aula.numero == numero
  );

  if (!aulaAtual) return;

  const questoes = aulaAtual.quiz || [];
  const resultado = document.querySelector(
    "#resultado-quiz-nivel1"
  );

  if (!resultado || !questoes.length) return;

  let acertos = 0;

  for (let i = 0; i < questoes.length; i++) {
    const selecionada = document.querySelector(
      `input[name="quiz-nivel1-${aulaAtual.numero}-${i}"]:checked`
    );

    if (!selecionada) {
      resultado.textContent =
        "⚠️ Responda todas as questões antes de corrigir.";
      return;
    }

    if (Number(selecionada.value) === Number(questoes[i].c)) {
      acertos++;
    }
  }

  const total = questoes.length;
  const porcentagem = Math.round((acertos / total) * 100);

  resultado.textContent =
    `🎯 Você acertou ${acertos} de ${total} questões (${porcentagem}%).`;
}
function responder(b) {
  const l = LESSONS.find(x => x.id == location.hash.split("/")[2]), i = +b.dataset.q, ok = +b.dataset.o === l.quiz[i].c;
  b.classList.add(ok ? "ok" : "err");
  if (ok) { okq.add(i); b.parentElement.querySelectorAll(".op").forEach(x => x.disabled = true); }
  if (okq.size === l.quiz.length && !S.feitas.includes(l.id)) $("#concluir").disabled = false;
}
function concluir() {
  const l = LESSONS.find(x => x.id == location.hash.split("/")[2]);
  if (S.feitas.includes(l.id)) return;
  S.feitas.push(l.id); S.xp += 50; S.estrelas += 1; checar();
  toast("+50 XP · +1 estrela");
  const p = proxima(); location.hash = p && p.corpo ? "#/aula/" + p.id : "#/jornada";
}
const caderno = () => `
  <section class="pg">
    <h2>📓 Meu Caderno Musical</h2>

    <p class="mute">
      Seu espaço pessoal para registrar o que aprendeu
      durante as aulas do Teoria de Elite.
    </p>

    <div class="card">
      <h3>✏️ Nova Anotação</h3>

      <label for="tituloAnotacao">Título da anotação</label>
      <input
        id="tituloAnotacao"
        type="text"
        placeholder="Ex.: O que aprendi sobre pentagrama"
      >

      <label for="textoAnotacao">O que você aprendeu?</label>
      <textarea
        id="textoAnotacao"
        rows="8"
        placeholder="Escreva aqui suas anotações..."
        style="width:100%; margin-top:8px"
      ></textarea>
<button class="btn" type="button" data-act="salvar-anotacao">
  💾 Salvar Anotação
</button>
    </div>
<h3>📚 Minhas Anotações</h3>
<div id="listaAnotacoes">
  <p class="mute">Carregando suas anotações...</p>
</div>
   </section>
`;
const historia = () => `<section class="pg"><h2>História da Música</h2><p class="mute">Explore cada período. ${S ? S.hist.length : 0}/${PERIODOS.length} visitados.</p>
<div class="tl">${PERIODOS.map(p => `<details data-p="${p.id}"><summary><b>${p.nome}</b><span class="mute">${p.anos}</span></summary><div class="det"><p>${p.resumo}</p><ul>${p.marcos.map(m => `<li>${m}</li>`).join("")}</ul><p><b>Compositores:</b> ${p.comp}</p><p><b>Curiosidade:</b> ${p.cur}</p></div></details>`).join("")}</div></section>`;
const PARTITURAS_VIOLINO = [
  ["Johann Pachelbel", "Cânone em Ré maior", "01_Canone_em_Re_Maior_Pachelbel.pdf"],

  ["Antonio Vivaldi", "A Primavera — RV 269", "02_A_Primavera_RV269_Vivaldi.pdf"],
  ["Antonio Vivaldi", "O Verão — RV 315", "03_O_Verao_RV315_Vivaldi.pdf"],
  ["Antonio Vivaldi", "O Inverno — RV 297", "04_O_Inverno_RV297_Vivaldi.pdf"],

  ["Johann Sebastian Bach", "Concerto para Dois Violinos — BWV 1043", "05_Concerto_Dois_Violinos_BWV1043_Bach.pdf"],
  ["Johann Sebastian Bach", "Concerto em Lá menor — BWV 1041", "08_Concerto_Violino_La_Menor_BWV1041_Bach.pdf"],
  ["Johann Sebastian Bach", "Chacona — BWV 1004", "18_Chacona_BWV1004_Bach.pdf"],
  ["Johann Sebastian Bach", "Prelúdio — BWV 1006", "19_Preludio_BWV1006_Bach.pdf"],

  ["Wolfgang Amadeus Mozart", "Uma Pequena Serenata Noturna — K. 525", "06_Pequena_Serenata_Noturna_K525_Mozart.pdf"],
  ["Wolfgang Amadeus Mozart", "Concerto para Violino nº 3 — K. 216", "09_Concerto_Violino_3_K216_Mozart.pdf"],
  ["Wolfgang Amadeus Mozart", "Concerto para Violino nº 5 — K. 219", "10_Concerto_Violino_5_K219_Mozart.pdf"],

  ["Ludwig van Beethoven", "Sinfonia nº 5 — Op. 67", "07_Sinfonia_5_Op67_Beethoven.pdf"],
  ["Ludwig van Beethoven", "Romance nº 2 — Op. 50", "11_Romance_2_Op50_Beethoven.pdf"],
  ["Ludwig van Beethoven", "Sonata Primavera — Op. 24", "12_Sonata_Primavera_Op24_Beethoven.pdf"],

  ["Felix Mendelssohn", "Concerto em Mi menor — Op. 64", "13_Concerto_Mi_Menor_Op64_Mendelssohn.pdf"],
  ["Max Bruch", "Concerto para Violino nº 1 — Op. 26", "14_Concerto_Violino_1_Op26_Bruch.pdf"],
  ["Jules Massenet", "Meditação de Thaïs", "15_Meditacao_Thais_Massenet.pdf"],
  ["Vittorio Monti", "Csárdás", "16_Csardas_Monti.pdf"],
  ["Edward Elgar", "Salut d'Amour — Op. 12", "17_Salut_dAmour_Op12_Elgar.pdf"],

  ["Niccolò Paganini", "Capricho nº 24 — Op. 1", "20_Capricho_24_Op1_Paganini.pdf"],
  ["Niccolò Paganini", "La Campanella — Op. 7", "21_La_Campanella_Op7_Paganini.pdf"],

  ["Piotr Tchaikovsky", "Concerto para Violino — Op. 35", "22_Concerto_Violino_Op35_Tchaikovsky.pdf"],
  ["Pablo de Sarasate", "Aires Ciganos — Op. 20", "23_Aires_Ciganos_Op20_Sarasate.pdf"],
  ["Camille Saint-Saëns", "Introdução e Rondó Caprichoso — Op. 28", "24_Introducao_Rondo_Caprichoso_Op28_SaintSaens.pdf"],
  ["Giuseppe Tartini", "Sonata O Trilo do Diabo", "25_Sonata_Trilo_do_Diabo_Tartini.pdf"]
];
const materiais = () => `<section class="pg"><h2>Materiais</h2><label>Buscar<input id="busca" type="search" placeholder="Ex.: compasso"></label>
<div class="card" style="margin-top:20px; margin-bottom:24px">
  <h3>📓 Meu Caderno Musical</h3>
  <p class="mute">
    Registre o que aprendeu durante suas aulas e consulte suas anotações quando quiser.
  </p>
  <a class="btn" href="#/caderno">
    📓 Abrir Meu Caderno
  </a>
</div>
<h3 style="margin-top:24px">🎼 Biblioteca de Partituras</h3>

<p class="mute">
  Explore nossa coleção de obras clássicas para violino.
</p>

<div class="grid biblioteca-grid">

  ${[...new Set(PARTITURAS_VIOLINO.map(p => p[0]))]
    .map(compositor => {

      const obras = PARTITURAS_VIOLINO.filter(
        p => p[0] === compositor
      );

      return `
<details class="card pasta-partitura">
         <summary>
  <span class="nome-compositor">
    📁 ${esc(compositor)}
  </span>

  <small class="quantidade-obras">
    ${obras.length} ${obras.length === 1 ? "obra" : "obras"} disponíveis
  </small>
</summary>

          ${obras.map(obra => `
            <div style="margin:16px 0">
              <p>🎻 ${esc(obra[1])}</p>

              <a
                href="partituras/violino/${encodeURIComponent(obra[2])}"
                target="_blank"
                rel="noopener noreferrer"
              >
                📄 Visualizar partitura
              </a>
            </div>
          `).join("")}

        </details>
      `;
    }).join("")}

</div>
</section>`;

const banco = () => LESSONS.filter(l => l.quiz).flatMap(l => l.quiz.map(q => ({ ...q, a: l.id, t: l.titulo })));
const avaliacoes = () => {
  const b = banco(), h = S.simulados.slice(-3).reverse();
  return `<section class="pg"><h2>Simulado: Fundamentos</h2><p class="mute">${b.length} questões das aulas disponíveis. XP só na primeira tentativa.</p><div id="sim">
${b.map((q, i) => `<div class="q"><p>${i + 1}. ${q.q}</p>${q.o.map((o, j) => `<label class="op"><input type="radio" name="q${i}" value="${j}">${o}</label>`).join("")}</div>`).join("")}
<button class="btn" data-act="finalizar">FINALIZAR</button></div><div id="res"></div>
${h.length ? `<h3 style="margin-top:28px">Últimas tentativas</h3>${h.map(s => `<p class="mute">${s.a}/${s.n} acertos · ${s.p}%</p>`).join("")}` : ""}</section>`;
};
function finalizar() {
  const b = banco(), r = b.map((q, i) => { const x = document.querySelector(`input[name=q${i}]:checked`); return x ? +x.value === q.c : null; });
  if (r.includes(null)) return toast("Responda todas as questões.");
  const a = r.filter(Boolean).length, n = b.length, p = Math.round(a / n * 100), xp = S.simulados.length ? 0 : a * 5;
  S.simulados.push({ a, n, p }); S.xp += xp;
  if (DB.on && S.uid) DB.avaliacao(S.uid, { a, n, p }).catch(console.error);
  checar();
  const rev = [...new Map(b.filter((_, i) => !r[i]).map(q => [q.a, q.t]))];
  $("#sim").hidden = true;
  $("#res").innerHTML = `<div class="grid">${stat(a, "acertos")}${stat(n - a, "erros")}${stat(p + "%", "aproveitamento")}${stat("+" + xp, "XP")}</div>${barra(p)}
${rev.length ? `<h3>Revise</h3>${rev.map(([id, t]) => `<p><a href="#/aula/${id}" style="color:var(--gold)">${t}</a></p>`).join("")}` : guia("Sem erros. Desempenho excelente.")}<p style="margin-top:20px"><a class="btn sec" href="#/avaliacoes">REFAZER</a></p>`;
  scrollTo({ top: 0 });
}

const progresso = () => `<section class="pg"><h2>Progresso</h2>${barra(pct())}<p class="mute">${pct()}% da jornada · ${S.feitas.length} de ${LESSONS.length} aulas</p>
<div class="grid">${STAGES.map(e => { const ls = LESSONS.filter(l => l.etapa === e.id), f = ls.filter(l => S.feitas.includes(l.id)).length; return `<div class="card"><h3>${e.nome}</h3>${barra(ls.length ? f / ls.length * 100 : 0)}<span class="mute">${ls.length ? f + "/" + ls.length : "Em breve"}</span></div>`; }).join("")}</div>
<h3>Conquistas</h3><div class="grid">${conqCards()}</div><h3>Simulados realizados: ${S.simulados.length}</h3>
<p style="margin-top:24px"><a class="btn sec" href="#/entrada">EDITAR PERFIL</a></p></section>`;

const sobre = () => `
  <section class="pg">

    <h2>🎓 Sobre o Teoria de Elite</h2>
    <p>
      O conhecimento musical ao alcance de todos.
    </p>

    <div class="card">
      <h3>📖 Nossa História</h3>
      <p>
        O Teoria de Elite nasceu do desejo de tornar
        o aprendizado musical mais acessível,
        organizado e interessante.
      </p>
      <p>
        Nosso projeto começou com a criação de aulas
        digitais e atividades interativas e está
        crescendo para se tornar uma plataforma
        completa e independente de educação musical.
      </p>
    </div>

    <div class="grid">

      <div class="card">
        <h3>🎯 Nossa Missão</h3>
        <p>
          Oferecer ensino musical de qualidade,
          com explicações simples, exercícios
          e uma metodologia progressiva.
        </p>
      </div>

      <div class="card">
        <h3>🌎 Nossa Visão</h3>
        <p>
          Tornar o Teoria de Elite uma referência
          em educação musical acessível,
          alcançando alunos de todo o Brasil.
        </p>
      </div>

    </div>

    <div class="card">
      <h3>📚 Nossa Metodologia</h3>
      <p>
        Nossa formação musical geral está organizada
        em três níveis:
      </p>
      <p>🟢 Nível I — Básico</p>
      <p>🔵 Nível II — Intermediário</p>
      <p>🟣 Nível III — Avançado</p>
      <p>
        Cada nível terá novos conhecimentos,
        exercícios, avaliações e atividades práticas.
      </p>
      <p>
        Nosso objetivo é oferecer tanto uma formação
        acompanhada por professores quanto a
        possibilidade de estudar no próprio ritmo.
      </p>
    </div>

    <div class="card">
      <h3>🎻 Formação por Instrumento</h3>
      <p>
        Além da teoria musical geral, estamos
        preparando métodos específicos para
        diferentes instrumentos.
      </p>
      <p>
        O violino é nosso primeiro instrumento
        em desenvolvimento, com espaço para
        aulas práticas, materiais e avaliações.
      </p>
    </div>

    <div class="card">
      <h3>📘 Nossos Métodos Musicais</h3>
      <p>
        Já realizamos a primeira impressão do
        Método de Violino Teoria de Elite.
      </p>
      <p>
        Nosso plano é ampliar a produção de
        métodos físicos e futuramente oferecer
        sua distribuição para todo o Brasil.
      </p>
      <p>
        Também queremos conectar os livros
        aos conteúdos digitais da plataforma.
      </p>
    </div>

    <div class="card">
      <h3>📝 Exercícios e Avaliações</h3>
      <p>
        O Teoria de Elite já possui atividades
        e treinadores interativos.
      </p>
      <p>
        Planejamos ampliar o sistema com provas
        por nível, avaliações de aprendizagem
        e certificados próprios de conclusão.
      </p>
    </div>

    <div class="card">
      <h3>🎥 O Futuro do Teoria de Elite</h3>
      <p>
        Estamos planejando a produção de
        videoaulas com explicações e
        demonstrações musicais.
      </p>
      <p>
        As gravações começarão após a
        preparação do nosso estúdio.
      </p>
      <p>
        Outros projetos incluem novos
        instrumentos e possíveis recursos
        de inteligência artificial.
      </p>
    </div>

    <div class="card">
      <h3>👤 Fundador</h3>
      <p>
        O Teoria de Elite foi criado por
        <strong>Gabriel Gracioli Cacho</strong>.
      </p>
      <p>
        O projeto é desenvolvido com dedicação
        ao ensino musical e ao crescimento
        de uma metodologia própria.
      </p>
    </div>

    <p>
      O Teoria de Elite está em constante
      desenvolvimento. Alguns recursos já estão
      disponíveis, enquanto outros fazem parte
      dos nossos planos para o futuro.
    </p>

    <a class="btn" href="#/curso">
      🎓 Conhecer nossos cursos
    </a>

  </section>
`;
// IA auxiliar: para conectar uma IA real, defina window.TE_IA = async pergunta => resposta
async function responderIA(q) {
  if (window.TE_IA) return window.TE_IA(q);

  const normalizar = s => String(s).toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .trim();

  const t = normalizar(q);

  if (/^(oi+|ola+|opa|e ai|bom dia|boa tarde|boa noite)[!?.\s]*$/.test(t)) {
    return "Olá! 🎵 Seja bem-vindo ao Teoria de Elite! Sou seu assistente musical. Posso explicar aulas, tirar dúvidas e criar exercícios. Como posso ajudar?";
  }

  if (/obrigad|valeu|agradec/.test(t)) {
    return "Por nada! 🎶 Continue estudando. Estou aqui para ajudar!";
  }

  if (/quem e voce|seu nome|o que voce faz/.test(t)) {
    return "Sou o assistente virtual do Teoria de Elite! Ajudo você a estudar teoria musical, entender as aulas e praticar.";
  }

  if (/ajuda|nao entendi|tenho duvida/.test(t) && !/aula\s*\d+/.test(t)) {
    return "Claro! 🎵 Me diga qual assunto ou aula você não entendeu. Vou tentar explicar de uma maneira simples.";
  }

  const numero = t.match(/aula\s*0?(\d+)/);
  if (numero) {
    const l = LESSONS.find(x => x.id === Number(numero[1]));
    if (l && l.corpo) {
      return `📚 Aula ${l.id} - ${l.titulo}\n\n${l.corpo.join("\n\n")}\n\nResumo: ${l.resumo}`;
    }
    return l
      ? `A aula ${l.id} - ${l.titulo} ainda está em preparação.`
      : "Não encontrei essa aula no curso.";
  }

  if (/exerc|atividade|treinar|praticar/.test(t)) {
    const exercicios = [
      "🎵 Exercício 1: escreva as sete notas musicais em ordem.",
      "🎼 Exercício 2: quantas linhas e espaços existem no pentagrama?",
      "🥁 Exercício 3: conte 1, 2, 3, 4 e bata palmas nos tempos 1 e 3.",
      "🎶 Exercício 4: explique a diferença entre a Clave de Sol e a Clave de Fá."
    ];
    return exercicios.join("\n\n");
  }

  const g = GLOSS.find(x => t.includes(normalizar(x[0])));
  if (g) return `🎵 ${g[0]}: ${g[1]}`;

  const aula = LESSONS.filter(l => l.corpo).find(l =>
    t.includes(normalizar(l.titulo)) ||
    (normalizar(l.titulo).split(" ").filter(w => w.length > 4)
      .some(w => t.includes(w)))
  );

  if (aula) {
    return `🎼 ${aula.titulo}\n\n${aula.corpo.join("\n\n")}\n\nResumo: ${aula.resumo}`;
  }

  if (/o que e musica|defina musica/.test(t)) {
    return "🎵 Música é a arte de organizar sons e silêncios no tempo. Seus principais elementos são ritmo, melodia e harmonia.";
  }

  return "🎵 Posso ajudar com teoria musical, notas, claves, ritmo e os conteúdos das aulas. Tente perguntar, por exemplo: 'Explique a aula 7', 'O que é pentagrama?' ou 'Me passe exercícios'.";
}
const ia = () => `<section class="pg"><h2>Precisa de ajuda?</h2><p class="mute">Assistente de apoio. Ele complementa o curso, não o substitui.</p>
<div class="chat" id="chat"><div class="msg">Pergunte, por exemplo: "Explique o que é um compasso".</div></div>
<form class="row" id="fia" style="max-width:none"><input name="q" required placeholder="Sua pergunta" autocomplete="off"><button class="btn">ENVIAR</button></form></section>`;
const desafioOuvido = () => `
  <section class="pg">
    <h2>🎧 Desafio de Ouvido Musical</h2>
    <p>Ouça a nota musical e descubra qual é!</p>

    <button type="button" data-act="ouvir-nota">
      🔊 Ouvir nota
    </button>

    <h3>Qual nota você ouviu?</h3>

    <div class="opcoes-ouvido">
      ${["Dó", "Ré", "Mi", "Fá", "Sol", "Lá", "Si"]
        .map(n => `
          <button type="button" data-act="resposta-ouvido" data-nota="${n}">
            ${n}
          </button>
        `).join("")}
    </div>

    <p id="resultado-ouvido"></p>
    <p id="placar-ouvido">Acertos: 0 / 0</p>

    <button type="button" data-act="proxima-nota">
      🎵 Próxima nota
    </button>
  </section>
`;
// ---------- Rotas ----------
const ROTAS = { "": home, entrada, painel, jornada, formacaoGeral, formacaoInstrumental, metodoViolino, materialViolino, historia, materiais, caderno, avaliacoes, progresso, sobre, ia, aula, aulaNivel1, desafioOuvido, curso: menuCurso, treinadorRitmo };
const GRUPO = { "": "a", entrada: "a", painel: "a", jornada: "b", formacaoGeral: "b", formacaoInstrumental: "b", metodoViolino: "b", materialViolino: "b", aula: "b", historia: "c", materiais: "c", caderno: "c", avaliacoes: "b", progresso: "b", sobre: "a", ia: "c" };
const PUBLICAS = ["", "entrada", "sobre"];
function render() {
  const [r, arg] = location.hash.slice(2).split("/"), rota = ROTAS[r] ? r : "";
  if (!S && !PUBLICAS.includes(rota)) return location.hash = "#/entrada";
 if (S && S.is_blocked === true && rota !== "sobre") {
  location.hash = "#/sobre";
  return;
}
  if (S) tick();
  $("#nadmin").hidden = !(S && S.admin); $("#nsair").hidden = !(S && S.uid);
  document.body.dataset.g = GRUPO[rota];
  $("#app").innerHTML = ROTAS[rota](arg);
  if (rota === "caderno") {
  const lista = document.querySelector("#listaAnotacoes");

  DB.listarAnotacoes()
    .then(anotacoes => {
      if (!lista || !lista.isConnected) return;

      lista.replaceChildren();

      if (!anotacoes.length) {
        const aviso = document.createElement("p");
        aviso.textContent = "Você ainda não possui anotações salvas.";
        aviso.className = "mute";
        lista.appendChild(aviso);
        return;
      }

      anotacoes.forEach(anotacao => {
        const card = document.createElement("div");
        card.className = "card";
        card.style.marginTop = "12px";

        const titulo = document.createElement("h4");
        titulo.textContent = anotacao.titulo;

        const conteudo = document.createElement("p");
        conteudo.textContent = anotacao.conteudo;
        conteudo.style.whiteSpace = "pre-wrap";

  const botaoEditar = document.createElement("button");
botaoEditar.type = "button";
botaoEditar.className = "btn";
botaoEditar.textContent = "✏️ Editar";
botaoEditar.dataset.act = "editar-anotacao";
botaoEditar.dataset.id = anotacao.id;
botaoEditar.style.marginTop = "12px";

 const botaoExcluir = document.createElement("button");
botaoExcluir.type = "button";
botaoExcluir.className = "btn";
botaoExcluir.textContent = "🗑️ Excluir";
botaoExcluir.dataset.act = "excluir-anotacao";
botaoExcluir.dataset.id = anotacao.id;
botaoExcluir.style.marginTop = "12px";
botaoExcluir.style.marginLeft = "8px";       
card.append(titulo, conteudo, botaoEditar, botaoExcluir);
        lista.appendChild(card);
      });
    })
    .catch(erro => {
      console.error("Erro ao carregar anotações:", erro);

      if (lista && lista.isConnected) {
        lista.textContent = "Não foi possível carregar suas anotações.";
      }
    });
}
  if (rota === "caderno") {
  carregarAnotacoesCaderno();
}
  $("#nav").classList.remove("open"); $("#mb").setAttribute("aria-expanded", "false");
  document.querySelectorAll("nav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#/" + (rota === "aula" ? "jornada" : rota)));
  scrollTo({ top: 0 });
}

document.addEventListener("click", e => {
const botaoProximaNota = e.target.closest(
  '[data-act="proxima-nota-leitura"]'
);

if (botaoProximaNota) {
  indiceNotaLeitura++;

  const exercicio = document.querySelector("#exercicio-leitura");

  if (exercicio) {
    exercicio.outerHTML = desenharPentagrama();
  }

  return;
}
  const botaoLeitura = e.target.closest('[data-act="responder-leitura"]');

if (botaoLeitura) {
 const exercicio = document.querySelector("#exercicio-leitura");
const respostaCorreta = exercicio?.dataset.resposta;

  const respostaAluno = botaoLeitura.dataset.nota;
  const resultado = document.querySelector("#resultado-leitura");

  if (respostaAluno === respostaCorreta) {
    resultado.textContent = "✅ Parabéns! Você acertou!";
    resultado.style.color = "#75d88a";
const proximaNota = document.querySelector("#proxima-nota-leitura");
if (proximaNota) proximaNota.disabled = false;
    botaoLeitura.parentElement.querySelectorAll("button")
      .forEach(botao => botao.disabled = true);
  } else {
    resultado.textContent = "❌ Não foi dessa vez! Tente novamente.";
    resultado.style.color = "#ff8585";
  }

  return;
}
  const botaoOuvir = e.target.closest('[data-act="ouvir-nota"]');
const botaoInstrumento = e.target.closest('[data-act="salvar-instrumento"]');

  if (botaoInstrumento) {
    const seletor = document.querySelector("#instrumento-aluno");
    const instrumento = seletor?.value;
const modoEstudo = document.querySelector("#modo-estudo")?.value;
    if (!instrumento) {
      alert("Selecione seu instrumento primeiro.");
      return;
    }

    if (!S || !S.uid || S.admin) return;

    botaoInstrumento.disabled = true;

   DB.salvarInstrumento(S.uid, instrumento, modoEstudo)
      .then(() => {
        S.instrumento = instrumento;
      S.modo_estudo = modoEstudo;
        save();
        alert("Instrumento salvo com sucesso!");
        render();
      })
      .catch(erro => {
        console.error(erro);
        alert("Não foi possível salvar o instrumento. Tente novamente.");
        botaoInstrumento.disabled = false;
      });

    return;
  }
if (botaoOuvir) {
  if (!window.DesafioOuvido) {
    alert("O jogo ainda não foi carregado.");
    return;
  }

  window.DesafioOuvido.novaNota();
  window.DesafioOuvido.tocar();
  return;
}
 const botaoResposta = e.target.closest('[data-act="resposta-ouvido"]');

if (botaoResposta) {
  const jogo = window.DesafioOuvido;

  if (!jogo) {
    alert("O jogo não foi carregado.");
    return;
  }

  const resultado = jogo.responder(botaoResposta.dataset.nota);
  const mensagem = document.querySelector("#resultado-ouvido");
  const placar = document.querySelector("#placar-ouvido");

  if (!resultado) {
    mensagem.textContent = "🔊 Primeiro, clique em Ouvir nota!";
    return;
  }

  if (resultado.acertou) {
    mensagem.textContent = "✅ Parabéns! Você acertou!";
  } else {
    mensagem.textContent =
      "❌ Não foi dessa vez! A nota correta era " + resultado.resposta;
  }

  placar.textContent =
    "Acertos: " + resultado.acertos + " / " + resultado.tentativas;

  return;
}
const botaoProxima = e.target.closest('[data-act="proxima-nota"]');

if (botaoProxima) {
  window.DesafioOuvido.novaNota();
  window.DesafioOuvido.tocar();

  document.querySelector("#resultado-ouvido").textContent =
    "🎧 Ouça com atenção e escolha a nota!";

  return;
}
  const b = e.target.closest("[data-act]"); if (!b) return;
const acoes = {
  resp: responder,
  concluir,
  finalizar,
  "corrigir-quiz-nivel1": corrigirQuizNivel1
};

const acao = acoes[b.dataset.act];

if (acao) {
  acao(b);
}
});
document.addEventListener("submit", async e => {
  e.preventDefault();
  if (e.target.id === "perfil") {
    const f = Object.fromEntries(new FormData(e.target)), n = f.nome.trim();
    if (!n) return toast("Informe seu nome.");
    S = S ? { ...S, nome: n, idade: +f.idade, nivel: f.nivel } : { nome: n, idade: +f.idade, nivel: f.nivel, xp: 0, estrelas: 0, feitas: [], conquistas: [], simulados: [], hist: [], dia: "", streak: 0 };
    save(); location.hash = "#/painel";
  }
  if (e.target.id === "fia") {
    const i = e.target.q, q = i.value.trim(), c = $("#chat"); i.value = "";
    c.insertAdjacentHTML("beforeend", `<div class="msg eu">${esc(q)}</div>`);
    const r = await responderIA(q);
    c.insertAdjacentHTML("beforeend", `<div class="msg">${esc(r)}</div>`); c.scrollTop = c.scrollHeight;
  }
});
document.addEventListener("input", e => {
  if (e.target.id !== "busca") return;

  const termo = e.target.value.trim().toLocaleLowerCase("pt-BR");

  document
    .querySelectorAll(".biblioteca-grid .pasta-partitura")
    .forEach(pasta => {
      const conteudo = pasta.textContent.toLocaleLowerCase("pt-BR");

      pasta.hidden = !conteudo.includes(termo);
    });
});
document.addEventListener("toggle", e => {
  const d = e.target; if (!d.dataset || !d.dataset.p || !d.open || !S) return;
  if (!S.hist.includes(d.dataset.p)) { S.hist.push(d.dataset.p); checar(); }
}, true);
$("#mb").onclick = () => { const o = $("#nav").classList.toggle("open"); $("#mb").setAttribute("aria-expanded", o); };
addEventListener("hashchange", render);

// ---------- Conta (login/cadastro) e painel administrativo ----------
const dt = x => x ? new Date(x).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "sem registro";
const auth = () => `<section class="pg"><h2>Sua conta</h2>${guia("Entre para continuar de onde parou, em qualquer aparelho.")}
<div class="row" style="margin-bottom:18px"><button class="btn sec" data-x="tab" data-t="login">Entrar</button><button class="btn sec" data-x="tab" data-t="cad">Criar conta</button></div>
<form id="login"><label>E-mail<input name="email" type="email" required autocomplete="email"></label><label>Senha<input name="senha" type="password" required autocomplete="current-password"></label><button class="btn">ENTRAR</button></form>
<form id="cadastro" hidden><label>Nome<input name="nome" required maxlength="40" autocomplete="given-name"></label><label>E-mail<input name="email" type="email" required autocomplete="email"></label>
<label>Senha (mínimo 8 caracteres)<input name="senha" type="password" required minlength="8" autocomplete="new-password"></label><label>Idade<input name="idade" type="number" min="5" max="120" required></label>
<label>Nível de conhecimento musical<select name="nivel">${NIVEIS_CONHEC.map(n => `<option>${n}</option>`).join("")}</select></label><button class="btn">CRIAR CONTA</button></form></section>`;
ROTAS.entrada = () => DB.on && !S ? auth() : entrada();
GRUPO.admin = "c";
ROTAS.admin = () => { setTimeout(admin); return `<section class="pg"><p class="mute">Carregando…</p></section>`; };

const listaHTML = L => {
  const n = L.length, g = x => x.g || {}, soma = k => L.reduce((a, x) => a + (g(x)[k] || 0), 0), pm = n ? Math.round(soma("progresso_geral") / n) : 0,
    at = L.filter(x => Date.now() - new Date(x.ultimo_acesso) < 7 * 864e5).length,
    rec = [...L].sort((a, b) => new Date(g(b).ultima_atividade || 0) - new Date(g(a).ultima_atividade || 0)).slice(0, 6);
  return `<section class="pg"><h2>Painel administrativo</h2><div class="grid">${stat(n, "alunos")}${stat(at, "ativos (7 dias)")}${stat(pm + "%", "progresso médio")}${stat(soma("xp"), "XP total")}${stat(soma("aulas_concluidas"), "aulas concluídas")}</div>
<h3>Últimas atividades</h3>${rec.map(x => `<p class="mute">${esc(x.nome)} · ${dt(g(x).ultima_atividade)}</p>`).join("") || `<p class="mute">Nenhuma atividade ainda.</p>`}
<h3 style="margin-top:28px">Alunos</h3><input id="ba" type="search" placeholder="Buscar por nome ou e-mail">
<div class="grid" id="al" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">${L.map(x => `<a class="card" href="#/admin/aluno/${x.id}" data-t="${esc(x.nome + " " + x.email).toLowerCase()}"><h3>${esc(x.nome)}</h3><span class="mute">${esc(x.email)}</span>${barra(g(x).progresso_geral || 0)}
<span class="mute">${g(x).progresso_geral || 0}% · ${g(x).xp || 0} XP · ${g(x).aulas_concluidas || 0} aulas · ${NIVEIS[g(x).nivel || 0]}<br>Último acesso: ${dt(x.ultimo_acesso)}</span></a>`).join("")}</div></section>`;
};
const alunoHTML = d => {
  const { p, a, q, v } = d, g = { xp: 0, estrelas: 0, aulas_concluidas: 0, progresso_geral: 0, nivel: 0, ...d.g }, cn = Object.fromEntries(CONQ.map(c => [c.id, c.nome]));
  return `<section class="pg"><a class="mute" href="#/admin">← Alunos</a><h2>${esc(p.nome)}</h2>
<button type="button" id="bloquear-aluno" data-id="${esc(p.id)}" data-bloquear="${!p.is_blocked}">
  ${p.is_blocked ? "Desbloquear aluno" : "Bloquear aluno"}
</button>
<p class="mute">${esc(p.email)} · ${p.idade || "—"} anos · ${esc(p.nivel_musical || "—")}<br>Cadastro: ${dt(p.criado_em)} · Último acesso: ${dt(p.ultimo_acesso)}</p>${barra(g.progresso_geral)}
<div class="grid">${stat(g.xp, "XP")}${stat(g.estrelas, "estrelas")}${stat(g.aulas_concluidas + "/" + LESSONS.length, "aulas")}${stat(NIVEIS[g.nivel], "nível")}</div><p class="mute">Última atividade: ${dt(g.ultima_atividade)}</p>
<h3 style="margin-top:22px">Aulas concluídas</h3>${a.map(x => `<p class="mute">${esc((LESSONS.find(l => l.id === x.lesson_id) || {}).titulo || "Aula " + x.lesson_id)} · ${dt(x.concluida_em)} · +${x.xp_recebido} XP</p>`).join("") || `<p class="mute">Nenhuma ainda.</p>`}
<h3 style="margin-top:22px">Conquistas</h3>${q.map(x => `<p class="mute">${esc(cn[x.achievement_id] || x.achievement_id)} · ${dt(x.desbloqueada_em)}</p>`).join("") || `<p class="mute">Nenhuma ainda.</p>`}
<h3 style="margin-top:22px">Avaliações</h3>${v.map(x => `<p class="mute">${esc(x.avaliacao)} · ${x.acertos}/${x.total} · nota ${x.nota}% · ${dt(x.criada_em)}</p>`).join("") || `<p class="mute">Nenhuma ainda.</p>`}</section>`;
};
async function admin() {
  const el = $("#app"), p = location.hash.slice(2).split("/");
  if (!S || !S.admin) return el.innerHTML = `<section class="pg"><h2>Acesso negado</h2><p class="mute">Esta área é exclusiva para administradores.</p></section>`;
  try { el.innerHTML = p[1] === "aluno" && p[2] ? alunoHTML(await DB.admAluno(p[2])) : listaHTML(await DB.admLista()); }
  catch (e) { el.innerHTML = `<section class="pg"><h2>Erro ao carregar</h2><p class="mute">${esc(e.message)}</p></section>`; }
}
async function iniciar() {
  if (DB.on) {
    const u = await DB.user();
if (u) {
  try {
    S = await DB.carregar(u, legacy);
    save();
  } catch (e) {
    console.error(e);

    if (e.message?.includes("bloqueada")) {
      S = null;
      localStorage.clear();
      render();
      alert("Sua conta foi bloqueada pelo administrador.");
      return;
    }

    toast("Não foi possível carregar seus dados.");
  }
}
  render();
}
}
document.addEventListener("click", async e => {
const botaoExcluir = e.target.closest('[data-act="excluir-anotacao"]');

if (botaoExcluir) {
  e.preventDefault();

  const confirmar = confirm(
    "Tem certeza que deseja excluir esta anotação? Essa ação não pode ser desfeita."
  );

  if (!confirmar) return;

  botaoExcluir.disabled = true;

  try {
    await DB.excluirAnotacao(botaoExcluir.dataset.id);

    toast("Anotação excluída com sucesso!");
    render();

  } catch (erro) {
    console.error("Erro ao excluir anotação:", erro);
    toast("Erro ao excluir: " + erro.message);
    botaoExcluir.disabled = false;
  }

  return;
}
  const botaoEditar = e.target.closest('[data-act="editar-anotacao"]');

if (botaoEditar) {
  e.preventDefault();

  const card = botaoEditar.closest(".card");
  const tituloAtual = card.querySelector("h4").textContent;
  const conteudoAtual = card.querySelector("p").textContent;

  const novoTitulo = prompt("Editar título:", tituloAtual);
  if (novoTitulo === null) return;

  const novoConteudo = prompt("Editar anotação:", conteudoAtual);
  if (novoConteudo === null) return;

  if (!novoTitulo.trim() || !novoConteudo.trim()) {
    toast("Preencha o título e o conteúdo.");
    return;
  }

  botaoEditar.disabled = true;

  try {
    await DB.editarAnotacao(
      botaoEditar.dataset.id,
      novoTitulo.trim(),
      novoConteudo.trim()
    );

    toast("Anotação atualizada com sucesso!");
    render();
  } catch (erro) {
    console.error("Erro ao editar:", erro);
    toast("Erro ao editar: " + erro.message);
    botaoEditar.disabled = false;
  }

  return;
}
  const botaoAnotacao = e.target.closest('[data-act="salvar-anotacao"]');

  if (botaoAnotacao) {
    e.preventDefault();

    const titulo = document.querySelector("#tituloAnotacao")?.value.trim();
    const conteudo = document.querySelector("#textoAnotacao")?.value.trim();

    if (!titulo || !conteudo) {
      toast("Preencha o título e a anotação.");
      return;
    }

    botaoAnotacao.disabled = true;

    try {
      await DB.salvarAnotacao(titulo, conteudo);

      toast("Anotação salva com sucesso!");

      document.querySelector("#tituloAnotacao").value = "";
      document.querySelector("#textoAnotacao").value = "";

    } catch (erro) {
      console.error("Erro ao salvar anotação:", erro);
      toast("Erro ao salvar: " + erro.message);

    } finally {
      botaoAnotacao.disabled = false;
    }

    return;
  }
  const botaoBloqueio = e.target.closest("#bloquear-aluno");
if (botaoBloqueio) {
  e.preventDefault();

  if (!S?.admin) return toast("Acesso negado.");

  const id = botaoBloqueio.dataset.id;
  const bloquear = botaoBloqueio.dataset.bloquear !== "false";

  if (!confirm(bloquear ? "Deseja bloquear este aluno?" : "Deseja desbloquear este aluno?")) return;
  
  botaoBloqueio.disabled = true;

  try {
    await DB.admBloquear(id, bloquear);
    toast(bloquear ? "Aluno bloqueado!" : "Aluno desbloqueado!");
    await admin();
  } catch (erro) {
    toast("Erro: " + erro.message);
    botaoBloqueio.disabled = false;
  }
  return;
}
  const b = e.target.closest("[data-x]"); if (!b) return;
  if (b.dataset.x === "tab") { $("#login").hidden = b.dataset.t !== "login"; $("#cadastro").hidden = b.dataset.t !== "cad"; }
  if (b.dataset.x === "sair") { e.preventDefault(); DB.sair().then(() => { S = null; try { localStorage.removeItem(KEY); } catch (x) {} location.hash = "#/"; render(); }); }
});
document.addEventListener("submit", async e => {
  const id = e.target.id;
  if (id === "perfil" && DB.on && S && S.uid) return DB.perfil(S).catch(er => toast(er.message));
  if (id !== "login" && id !== "cadastro") return;
  const f = Object.fromEntries(new FormData(e.target)), btn = e.target.querySelector("button"); btn.disabled = true;
  try {
    if (id === "login") await DB.entrar(f.email, f.senha);
    else { const d = await DB.cadastrar(f); if (!d.session) { toast("Conta criada. Confirme seu e-mail e depois entre."); btn.disabled = false; return; } }
    await iniciar(); location.hash = "#/painel";
  } catch (er) { toast(/Invalid login/i.test(er.message) ? "E-mail ou senha incorretos." : er.message); }
  btn.disabled = false;
});
document.addEventListener("input", e => {
  if (e.target.id !== "ba") return;
  const v = e.target.value.toLowerCase(); document.querySelectorAll("#al .card").forEach(c => c.hidden = !c.dataset.t.includes(v));
});
  iniciar();
