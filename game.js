
const DIFFICULTIES = {
  easy: {
    label: 'Facile',
    desc: '😊 <b>Facile</b> — L\'IA joue aléatoirement. Vous pouvez gagner !',
    randomRate: 1.0, depth: 0
  },
  medium: {
    label: 'Moyen',
    desc: '🤔 <b>Moyen</b> — L\'IA utilise Minimax 50% du temps, aléatoire sinon.',
    randomRate: 0.5, depth: 9
  },
  hard: {
    label: 'Difficile',
    desc: '😤 <b>Difficile</b> — L\'IA joue presque toujours de manière optimale (10% aléatoire).',
    randomRate: 0.1, depth: 9
  },
  impossible: {
    label: 'Impossible',
    desc: '💀 <b>Impossible</b> — IA 100% optimale via Minimax + Alpha-Beta. Vous ne pouvez pas gagner !',
    randomRate: 0.0, depth: 9
  }
};

let board = Array(9).fill(null);
let gameOver = false, currentPlayer = 'X', mode = 'hvai';
let humanSymbol = 'X', aiSymbol = 'O', starter = 'X';
let scores = { X:0, O:0, D:0 };
let hintCell = -1, aivsaiInterval = null, difficulty = 'hard';

function checkWinner(b) {
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  for (const [a,bb,c] of lines)
    if (b[a] && b[a]===b[bb] && b[a]===b[c]) return { winner:b[a], line:[a,bb,c] };
  if (b.every(c=>c)) return { winner:'D', line:[] };
  return null;
}

function minimax(b, depth, isMax, alpha, beta, maxD, aS, hS) {
  const res = checkWinner(b);
  if (res) {
    if (res.winner===aS) return 10-depth;
    if (res.winner===hS) return depth-10;
    return 0;
  }
  if (depth>=maxD) return 0;
  const empty = b.map((v,i)=>v?-1:i).filter(i=>i>=0);
  if (isMax) {
    let best=-Infinity;
    for (const i of empty) {
      b[i]=aS; best=Math.max(best,minimax(b,depth+1,false,alpha,beta,maxD,aS,hS)); b[i]=null;
      alpha=Math.max(alpha,best); if(beta<=alpha) break;
    }
    return best;
  } else {
    let best=Infinity;
    for (const i of empty) {
      b[i]=hS; best=Math.min(best,minimax(b,depth+1,true,alpha,beta,maxD,aS,hS)); b[i]=null;
      beta=Math.min(beta,best); if(beta<=alpha) break;
    }
    return best;
  }
}

function bestMoveForSym(b, sym, otherSym, maxD) {
  let best=-Infinity, move=-1; const sm={};
  b.forEach((v,i)=>{
    if (!v) {
      b[i]=sym;
      const s=minimax(b,0,false,-Infinity,Infinity,maxD,sym,otherSym);
      b[i]=null; sm[i]=s;
      if (s>best) { best=s; move=i; }
    }
  });
  return { move, scoresMap:sm };
}

function getAiMove(b, aS, hS) {
  const cfg = DIFFICULTIES[difficulty];
  const empty = b.map((v,i)=>v?-1:i).filter(i=>i>=0);
  if (!empty.length) return { move:-1, scoresMap:{} };
  if (Math.random() < cfg.randomRate) {
    return { move: empty[Math.floor(Math.random()*empty.length)], scoresMap:{} };
  }
  return bestMoveForSym(b, aS, hS, cfg.depth);
}

function render(winLine=[]) {
  const grid = document.getElementById('grid');
  grid.innerHTML = '';
  board.forEach((val,i) => {
    const cell = document.createElement('div');
    cell.className = 'cell';
    if (val) { cell.classList.add(val.toLowerCase(),'taken'); cell.textContent=val; }
    if (winLine.includes(i)) cell.classList.add('win-cell');
    if (i===hintCell && !val && !gameOver) cell.classList.add('hint-cell');
    if (gameOver) cell.classList.add('game-over');
    cell.addEventListener('click',()=>handleClick(i));
    grid.appendChild(cell);
  });
}

function setStatus(msg,type='') {
  const s=document.getElementById('status'); s.textContent=msg;
  s.className='status-bar'+(type?' '+type:'');
}
function setThinking(active) {
  const t=document.getElementById('thinking'); t.textContent=active?'IA EN TRAIN DE RÉFLÉCHIR…':'';
  t.className='thinking'+(active?' active':'');
}
function updateScoreCards() {
  document.getElementById('score-x').textContent=scores.X;
  document.getElementById('score-o').textContent=scores.O;
  document.getElementById('score-d').textContent=scores.D;
  document.getElementById('sc-x').classList.toggle('active-turn',currentPlayer==='X'&&!gameOver);
  document.getElementById('sc-o').classList.toggle('active-turn',currentPlayer==='O'&&!gameOver);
}
function updateNames() {
  if (mode==='hvai') {
    document.getElementById('name-x').textContent=humanSymbol==='X'?'HUMAN':'AI';
    document.getElementById('name-o').textContent=humanSymbol==='O'?'HUMAN':'AI';
  } else if (mode==='hvh') {
    document.getElementById('name-x').textContent='HUMAN 1';
    document.getElementById('name-o').textContent='HUMAN 2';
  } else {
    document.getElementById('name-x').textContent='AI-X';
    document.getElementById('name-o').textContent='AI-O';
  }
}

function handleClick(i) {
  if (gameOver||board[i]) return;
  if (mode==='hvai'&&currentPlayer!==humanSymbol) return;
  if (mode==='aivai') return;
  playMove(i,currentPlayer);
}

function playMove(i,sym) {
  board[i]=sym; hintCell=-1;
  document.getElementById('hint-info').classList.remove('visible');
  render();
  const cell=document.getElementById('grid').children[i];
  if (cell) { cell.classList.add('pop'); setTimeout(()=>cell.classList.remove('pop'),300); }
  const result=checkWinner(board);
  if (result) { endGame(result); return; }
  currentPlayer=currentPlayer==='X'?'O':'X';
  updateScoreCards();
  if (mode==='hvai') {
    if (currentPlayer===aiSymbol) {
      setStatus(`IA réfléchit… [${DIFFICULTIES[difficulty].label}]`);
      setThinking(true);
      setTimeout(doAiMove, difficulty==='easy'?180:350);
    } else {
      setStatus(`À votre tour — jouez ${humanSymbol}`);
    }
  } else if (mode==='hvh') {
    setStatus(`Tour du joueur ${currentPlayer}`);
  }
}

function doAiMove() {
  if (gameOver) return;
  const { move } = getAiMove(board, aiSymbol, humanSymbol);
  setThinking(false);
  if (move===-1) return;
  board[move]=aiSymbol;
  const cell=document.getElementById('grid').children[move];
  if (cell) { cell.classList.add('pop'); setTimeout(()=>cell.classList.remove('pop'),300); }
  render();
  const result=checkWinner(board);
  if (result) { endGame(result); return; }
  currentPlayer=humanSymbol; updateScoreCards();
  setStatus(`À votre tour — jouez ${humanSymbol}`);
}

function doAiVsAiMove() {
  if (gameOver) return;
  const sym=currentPlayer, other=sym==='X'?'O':'X';
  const { move }=getAiMove(board,sym,other);
  if (move===-1) return;
  board[move]=sym;
  const cell=document.getElementById('grid').children[move];
  if (cell) { cell.classList.add('pop'); setTimeout(()=>cell.classList.remove('pop'),300); }
  render();
  const result=checkWinner(board);
  if (result) { endGame(result); clearInterval(aivsaiInterval); return; }
  currentPlayer=other; updateScoreCards();
  setStatus(`IA-${currentPlayer} joue… [${DIFFICULTIES[difficulty].label}]`);
}

function endGame(result) {
  gameOver=true;
  document.getElementById('hint-btn').disabled=true;
  if (result.winner==='D') {
    scores.D++;
    setStatus('Match nul ! Bien joué.','draw'); render([]);
  } else {
    if (result.winner==='X') scores.X++; else scores.O++;
    const label=mode==='hvai'
      ?(result.winner===humanSymbol?'🎉 Vous gagnez !':'🤖 IA gagne ! ['+DIFFICULTIES[difficulty].label+']')
      :mode==='hvh'?`Joueur ${result.winner} gagne !`:`IA-${result.winner} gagne !`;
    setStatus(label,'win'); render(result.line);
  }
  updateScoreCards();
}

function showHint() {
  if (gameOver||mode!=='hvai'||currentPlayer!==humanSymbol) return;
  // Best move for human = minimize AI's minimax score
  let bestScore=Infinity, bestMove=-1; const hs={};
  board.forEach((v,i)=>{
    if (!v) {
      board[i]=humanSymbol;
      const s=minimax(board,0,true,-Infinity,Infinity,9,aiSymbol,humanSymbol);
      board[i]=null; hs[i]=s;
      if (s<bestScore) { bestScore=s; bestMove=i; }
    }
  });
  hintCell=bestMove;
  const row=Math.floor(bestMove/3)+1, col=(bestMove%3)+1;
  const outcome=bestScore<=-1?'→ victoire possible !':bestScore===0?'→ mène au match nul':'→ limite les dégâts';
  const allScores=Object.entries(hs).sort(([a],[b])=>+a-+b)
    .map(([i,s])=>`[case ${+i+1}]=${s>=0?'+':''}${s}`).join('  ');
  document.getElementById('hint-info').innerHTML=
    `💡 Meilleur coup : ligne ${row}, col ${col} (case ${bestMove+1}) ${outcome}\n${allScores}`;
  document.getElementById('hint-info').classList.add('visible');
  render();
}

function setDifficulty(d) {
  difficulty=d;
  ['easy','medium','hard','impossible'].forEach(id=>{
    document.getElementById('diff-'+id).classList.toggle('active',id===d);
  });
  document.getElementById('diff-desc').innerHTML=DIFFICULTIES[d].desc;
}

function newGame() {
  clearInterval(aivsaiInterval);
  board=Array(9).fill(null); gameOver=false; hintCell=-1; currentPlayer=starter;
  document.getElementById('hint-btn').disabled=false;
  document.getElementById('hint-info').classList.remove('visible');
  setThinking(false); updateNames(); updateScoreCards(); render();
  if (mode==='hvai') {
    if (currentPlayer===aiSymbol) {
      setStatus(`IA ouvre… [${DIFFICULTIES[difficulty].label}]`); setThinking(true);
      setTimeout(doAiMove,600);
    } else { setStatus(`À votre tour — jouez ${humanSymbol}`); }
  } else if (mode==='hvh') {
    setStatus(`Tour du joueur ${currentPlayer}`);
  } else {
    setStatus(`IA-X commence… [${DIFFICULTIES[difficulty].label}]`);
    aivsaiInterval=setInterval(doAiVsAiMove,850);
  }
}

function resetScores() { scores={X:0,O:0,D:0}; updateScoreCards(); newGame(); }

function setMode(m) {
  clearInterval(aivsaiInterval); mode=m;
  ['hvai','hvh','aivai'].forEach(id=>document.getElementById('mode-'+id).classList.toggle('active',id===m));
  document.getElementById('hint-btn').disabled=m!=='hvai';
  if (m==='hvai') {
    humanSymbol=starter==='X'?'X':'O'; aiSymbol=humanSymbol==='X'?'O':'X';
    document.getElementById('start-x').textContent=humanSymbol==='X'?'X (Human)':'X (AI)';
    document.getElementById('start-o').textContent=humanSymbol==='O'?'O (Human)':'O (AI)';
  } else {
    document.getElementById('start-x').textContent='X commence';
    document.getElementById('start-o').textContent='O commence';
  }
  newGame();
}

function setStarter(sym) {
  starter=sym;
  document.getElementById('start-x').classList.toggle('active',sym==='X');
  document.getElementById('start-o').classList.toggle('active',sym==='O');
  if (mode==='hvai') {
    humanSymbol=sym; aiSymbol=sym==='X'?'O':'X';
    document.getElementById('start-x').textContent=sym==='X'?'X (Human)':'X (AI)';
    document.getElementById('start-o').textContent=sym==='O'?'O (Human)':'O (AI)';
  }
  newGame();
}

setDifficulty('hard');
newGame();
