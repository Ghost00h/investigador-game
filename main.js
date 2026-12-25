const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const setupScreen=$("#setup-screen"), displayGame=$("#display-game"), input=$("#input");
const listPlayers=$("#list-players"), playerCount=$("#player-count"), playGame=$("#play-game");
const inputError=$("#input-erro"), bankStatus=$("#bank-status");
const icons={objetos:"📦",esportes:"⚽",paises:"🌎",comidas:"🍔",filmes:"🎬",musicas:"🎵",empregos:"💼",marcas:"🏷️",personagens:"🦸"};
const labels={objetos:"Objetos",esportes:"Esportes",paises:"Países",comidas:"Comidas",filmes:"Filmes",musicas:"Músicas",empregos:"Profissões",marcas:"Marcas",personagens:"Personagens"};
let banco={}, players=[], temaSelecionado="objetos", temaDaPartida="", objetoSorteado=null, impostor=-1, jogadorAtual=0, votoSelecionado=null;

function esc(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function animarEntrada(){if(window.gsap && !matchMedia("(prefers-reduced-motion: reduce)").matches){gsap.fromTo(".game-card",{y:24,opacity:0,scale:.98},{y:0,opacity:1,scale:1,duration:.48,ease:"back.out(1.35)"});gsap.fromTo(".game-card .game-button",{y:12,opacity:0},{y:0,opacity:1,stagger:.07,duration:.3,delay:.12,ease:"power2.out"});}}
function renderPlayers(){
  listPlayers.innerHTML=players.map((name,i)=>`<li class="player-item"><span class="player-number">${i+1}</span><span class="player-name">${esc(name)}</span><button class="remove-player" data-index="${i}" aria-label="Remover ${esc(name)}">×</button></li>`).join("");
  $("#empty-state").classList.toggle("hidden",players.length>0);
  playerCount.textContent=`${players.length} / 20`;
  playGame.disabled=players.length<4 || !Object.keys(banco).length;
  if(window.gsap) gsap.fromTo(".player-item",{opacity:0,y:8},{opacity:1,y:0,stagger:.025,duration:.22});
}
function trocarTela(markup){
  displayGame.innerHTML=markup; setupScreen.classList.add("hidden"); displayGame.classList.remove("hidden");
  window.scrollTo({top:0,behavior:"smooth"}); animarEntrada();
}
function voltarMenu(){displayGame.classList.add("hidden");setupScreen.classList.remove("hidden");renderPlayers();window.scrollTo({top:0,behavior:"smooth"});}
async function carregarBanco(){
  try{
    const response=await fetch("./palavras.json");
    if(!response.ok) throw new Error(`HTTP ${response.status}`);
    const json=await response.json(); banco=json.temas || {};
    const total=Object.values(banco).reduce((sum,arr)=>sum+arr.length,0);
    bankStatus.textContent=`${total} PALAVRAS • ${Object.keys(banco).length} TEMAS`;
    bankStatus.style.color="#369c7d"; renderPlayers();
  }catch(error){
    bankStatus.textContent="ERRO AO LER palavras.json";bankStatus.style.color="#d45e50";
    inputError.textContent="Não foi possível carregar palavras.json. Abra o projeto por um servidor local (Live Server).";
    console.error(error);
  }
}
$("#theme-grid").addEventListener("click",e=>{
  const button=e.target.closest(".theme-option");if(!button)return;
  temaSelecionado=button.dataset.theme;
  $$(".theme-option").forEach(el=>el.classList.toggle("selected",el===button));
  $("#selected-theme").textContent=temaSelecionado==="aleatorio"?"🎲 Surpresa":`${icons[temaSelecionado]} ${labels[temaSelecionado]}`;
  if(window.gsap) gsap.fromTo(button,{scale:.94},{scale:1,duration:.25,ease:"back.out(2)"});
});
$("#player-form").addEventListener("submit",e=>{
  e.preventDefault();const name=input.value.trim();
  if(name.length<2){inputError.textContent="Digite um nome com pelo menos 2 caracteres.";return;}
  if(players.some(p=>p.toLocaleLowerCase("pt-BR")===name.toLocaleLowerCase("pt-BR"))){inputError.textContent="Esse agente já está na equipe.";input.select();return;}
  if(players.length>=20){inputError.textContent="Limite de 20 agentes atingido.";return;}
  players.push(name);input.value="";inputError.textContent="";renderPlayers();input.focus();
});
listPlayers.addEventListener("click",e=>{
  const btn=e.target.closest(".remove-player");if(!btn)return;
  const item=btn.closest(".player-item"), index=Number(btn.dataset.index);
  if(window.gsap) gsap.to(item,{x:25,opacity:0,height:0,margin:0,padding:0,duration:.18,onComplete:()=>{players.splice(index,1);renderPlayers();}});
  else{players.splice(index,1);renderPlayers();}
});
function prepararPartida(){
  const keys=Object.keys(banco);
  const theme=temaSelecionado==="aleatorio"?keys[Math.floor(Math.random()*keys.length)]:temaSelecionado;
  const words=banco[theme]; if(!words?.length) throw new Error("Este tema não possui palavras.");
  temaDaPartida=theme;objetoSorteado=words[Math.floor(Math.random()*words.length)];
  impostor=Math.floor(Math.random()*players.length);jogadorAtual=0;votoSelecionado=null;
}
playGame.addEventListener("click",()=>{
  if(players.length<4)return;
  try{prepararPartida();mostrarJogador();}catch(e){inputError.textContent=e.message;}
});
function mostrarJogador(){
  const name=players[jogadorAtual],progress=(jogadorAtual/players.length)*100;
  trocarTela(`<article class="game-card"><div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div><span class="player-badge">AGENTE ${jogadorAtual+1} DE ${players.length}</span><h2 class="player-big-name">${esc(name)}</h2><p class="game-subtitle">Passe o dispositivo para <b>${esc(name)}</b>. Quando estiver sozinho, revele sua informação secreta.</p><button class="game-button" id="revelar-info">👁️ REVELAR MINHA INFORMAÇÃO</button><p class="game-subtitle">🔒 Não deixe ninguém espiar!</p></article>`);
  $("#revelar-info").addEventListener("click",mostrarInformacao);
}
function mostrarInformacao(){
  const isImpostor=jogadorAtual===impostor,name=players[jogadorAtual];
  trocarTela(`<article class="game-card"><div class="progress-track"><div class="progress-fill" style="width:${((jogadorAtual+1)/players.length)*100}%"></div></div><span class="player-badge">${esc(name)}</span><h2 class="role-title ${isImpostor?"impostor":"innocent"}">${isImpostor?"🚨 VOCÊ É O IMPOSTOR":"⭐ VOCÊ É INOCENTE"}</h2><p class="game-subtitle">${isImpostor?"Você não recebeu a palavra. Use a dica para descobrir o assunto sem se entregar.":"Memorize a palavra e não conte para ninguém."}</p><div class="secret-box"><span class="secret-label">${isImpostor?"SUA PISTA SECRETA":"SUA PALAVRA"}</span><strong class="secret-value">${esc(isImpostor?objetoSorteado.dica:objetoSorteado.nome)}</strong></div><button class="game-button" id="next-player">🔒 ESCONDER E PASSAR</button></article>`);
  $("#next-player").addEventListener("click",()=>{jogadorAtual++;jogadorAtual<players.length?mostrarJogador():finalizarDistribuicao();});
}
function finalizarDistribuicao(){
  trocarTela(`<article class="game-card"><div class="result-icon">🎭</div><span class="player-badge">EQUIPE INFORMADA</span><h2 class="role-title innocent">Todos prontos?</h2><p class="game-subtitle">Cada agente recebeu sua informação. Agora conversem, investiguem e descubram quem está blefando.</p><button class="game-button" id="start-round">🚀 COMEÇAR INVESTIGAÇÃO</button></article>`);
  $("#start-round").addEventListener("click",iniciarRodada);
}
function iniciarRodada(){
  trocarTela(`<article class="game-card"><div class="result-icon">🕵️</div><span class="player-badge">CASO EM ANDAMENTO • ${esc(labels[temaDaPartida])}</span><h2 class="role-title">Hora da investigação!</h2><p class="game-subtitle">Façam perguntas, deem pistas sem revelar a palavra e observem quem parece estar improvisando.</p><button class="game-button" id="vote">🗳️ ABRIR VOTAÇÃO</button><button class="game-button secondary-button" id="players">👥 VER AGENTES</button><button class="game-button secondary-button" id="reveal">🚨 REVELAR IMPOSTOR</button></article>`);
  $("#vote").addEventListener("click",mostrarVotacao);$("#players").addEventListener("click",mostrarLista);$("#reveal").addEventListener("click",()=>mostrarResultado());
}
function mostrarVotacao(){
  votoSelecionado=null;
  trocarTela(`<article class="game-card"><span class="player-badge">DECISÃO DA EQUIPE</span><h2 class="role-title">🗳️ Quem está blefando?</h2><p class="game-subtitle">Selecione o agente suspeito e confirme seu palpite.</p><div class="vote-grid">${players.map((p,i)=>`<button class="vote-button" data-index="${i}">${i+1}. ${esc(p)}</button>`).join("")}</div><button class="game-button" id="confirm-vote" disabled>🔎 CONFIRMAR SUSPEITO</button><button class="game-button secondary-button" id="back-round">← VOLTAR</button></article>`);
  $(".vote-grid").addEventListener("click",e=>{const b=e.target.closest(".vote-button");if(!b)return;votoSelecionado=Number(b.dataset.index);$$(".vote-button").forEach(x=>x.classList.toggle("selected",x===b));$("#confirm-vote").disabled=false;});
  $("#confirm-vote").addEventListener("click",()=>{if(votoSelecionado!==null)mostrarResultado(votoSelecionado);});$("#back-round").addEventListener("click",iniciarRodada);
}
function mostrarLista(){
  trocarTela(`<article class="game-card"><span class="player-badge">ARQUIVO DE AGENTES</span><h2 class="role-title">👥 Equipe da missão</h2><ul class="final-list">${players.map((p,i)=>`<li>${i+1}. ${esc(p)}</li>`).join("")}</ul><button class="game-button" id="vote-list">🗳️ VOTAR</button><button class="game-button secondary-button" id="back-list">← VOLTAR</button></article>`);
  $("#vote-list").addEventListener("click",mostrarVotacao);$("#back-list").addEventListener("click",iniciarRodada);
}
function mostrarResultado(vote=null){
  const correct=vote!==null&&vote===impostor;
  const evaluation=vote===null?"A identidade foi revelada.":correct?`🎯 Acertaram! ${esc(players[vote])} era o impostor.`:`❌ ${esc(players[vote])} não era o impostor. O verdadeiro agente infiltrado era ${esc(players[impostor])}.`;
  trocarTela(`<article class="game-card"><div class="result-icon">🚨</div><span class="player-badge">RELATÓRIO FINAL</span><h2 class="role-title impostor">O IMPOSTOR ERA...</h2><div class="impostor-reveal"><span class="secret-label">IDENTIDADE REVELADA</span><strong>${esc(players[impostor])}</strong></div><div class="secret-box"><span class="secret-label">A PALAVRA SECRETA</span><strong class="secret-value">${esc(objetoSorteado.nome)}</strong></div><p class="game-subtitle">${evaluation}<br>Categoria: <b>${esc(labels[temaDaPartida])}</b>.</p><button class="game-button" id="new-round">🔄 NOVA RODADA</button><button class="game-button secondary-button" id="menu">🏠 VOLTAR AO MENU</button></article>`);
  $("#new-round").addEventListener("click",()=>{prepararPartida();mostrarJogador();});$("#menu").addEventListener("click",voltarMenu);
}
renderPlayers();carregarBanco();
