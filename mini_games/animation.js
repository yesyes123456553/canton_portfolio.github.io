const $ = id => document.getElementById(id);
const shuffle = a => { for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };

/* MENU */
function show(id){
  clearInterval(timer); endMusic();
  $('menu').hidden = !!id;
  $('back').hidden = !id;
  document.querySelectorAll('.game').forEach(g => g.classList.toggle('show', g.id===id));
  if(id==='snake') setup();
  if(id==='mem') newMem();
  if(id==='tic') newTtt();
}
document.querySelectorAll('.play').forEach(p => p.onclick = () => show(p.dataset.game));
$('back').onclick = () => show(null);

/* SNAKE */
const ctx = $('board').getContext('2d'), N = 16, S = 20;
const DIRS = {up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
let snake, dir, next, food, score, timer;
function setup(){
  snake=[[8,8],[7,8]]; dir=next=DIRS.right; score=0;
  $('score').textContent='Score: 0'; placeFood(); draw();
}
function placeFood(){
  do{ food=[Math.floor(Math.random()*N),Math.floor(Math.random()*N)]; }
  while(snake.some(p=>p[0]===food[0]&&p[1]===food[1]));
}
function draw(){
  ctx.clearRect(0,0,320,320);
  ctx.fillStyle='#ff4d8d'; ctx.fillRect(food[0]*S+2,food[1]*S+2,S-4,S-4);
  ctx.fillStyle='#22e5ff'; snake.forEach(p=>ctx.fillRect(p[0]*S+1,p[1]*S+1,S-2,S-2));
}
function step(){
  dir=next;
  const head=[snake[0][0]+dir[0],snake[0][1]+dir[1]];
  const eat=head[0]===food[0]&&head[1]===food[1];
  const body=eat?snake:snake.slice(0,-1);
  if(head[0]<0||head[1]<0||head[0]>=N||head[1]>=N||body.some(p=>p[0]===head[0]&&p[1]===head[1])){
    clearInterval(timer); $('score').textContent='Game Over! Score: '+score;
    endGame('Game Over! Score: '+score, true); return;
  }
  snake=[head,...body];
  if(eat){ $('score').textContent='Score: '+(++score); placeFood(); }
  draw();
}
function turn(name){
  const d=DIRS[name];
  if(d[0]!==-dir[0]||d[1]!==-dir[1]) next=d;
}
$('startSnake').onclick=e=>{ e.target.blur(); clearInterval(timer); endMusic(); setup(); timer=setInterval(step,130); startMusic(); };
document.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>turn(b.dataset.dir));
document.addEventListener('keydown',e=>{
  if(e.key.startsWith('Arrow') && $('snake').classList.contains('show')){
    e.preventDefault(); turn(e.key.slice(5).toLowerCase());
  }
});

// swipe sa phone
let swipeStart=null;
$('board').addEventListener('pointerdown',e=>{ swipeStart=[e.clientX,e.clientY]; });
$('board').addEventListener('pointerup',e=>{
  if(!swipeStart) return;
  const x=e.clientX-swipeStart[0], y=e.clientY-swipeStart[1];
  swipeStart=null;
  if(Math.max(Math.abs(x),Math.abs(y))<20) return;
  turn(Math.abs(x)>Math.abs(y) ? (x>0?'right':'left') : (y>0?'down':'up'));
});

/* MEMORY MATCH */
let open, moves, matched, round=0;
const MEM_SECONDS=60; // limit sa oras, usba kung gusto
let timeLeft, memTimer=null;
const memStatus=()=>{ $('moves').textContent='⏱ '+timeLeft+'s | Moves: '+moves; };
function startCountdown(){
  if(memTimer) return;
  memTimer=setInterval(()=>{
    timeLeft--; memStatus();
    if(timeLeft<=0) endGame("⏰ Game Over! Time's up!", true); // endGame mohunong sa timer
  },1000);
}
function newMem(){
  round++; open=[]; moves=0; matched=0; timeLeft=MEM_SECONDS; memStatus();
  const icons=['🍎','🐶','⭐','🎨','🚀','🌸','🎵','⚽'];
  $('memory').innerHTML='';
  shuffle([...icons,...icons]).forEach(icon=>{
    const b=document.createElement('button');
    b.textContent='?';
    b.onclick=()=>{
      if(timeLeft<=0||open.length===2||b.textContent!=='?') return;
      b.textContent=icon; open.push(b); startMusic(); startCountdown();
      if(open.length<2) return;
      ++moves; memStatus();
      if(open[0].textContent===open[1].textContent){
        open=[];
        if(++matched===8){
          $('moves').textContent='You win in '+moves+' moves!';
          endGame('You win in '+moves+' moves!');
        }
      } else {
        const r=round;
        setTimeout(()=>{ if(r!==round) return; open.forEach(x=>x.textContent='?'); open=[]; },700);
      }
    };
    $('memory').appendChild(b);
  });
}
$('resetMem').onclick=newMem;

/* TIC-TAC-TOE */
const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
let cells, over;
const winner = m => LINES.some(l=>l.every(i=>cells[i]===m));
function place(i,m){
  cells[i]=m; $('ttt').children[i].textContent=m;
  if(winner(m)){
    over=true; $('status').textContent=m==='X'?'YOU WIN!':'COMPUTER WINS!';
    endGame(m==='X'?'YOU WIN!':'Game Over!', m==='O');
  }
  else if(cells.every(Boolean)){
    over=true; $('status').textContent="IT'S A DRAW!"; endGame("IT'S A DRAW!");
  }
}
function computer(){
  const free=cells.map((c,i)=>c?null:i).filter(i=>i!==null);
  const finds = m => free.find(i=>{ cells[i]=m; const w=winner(m); cells[i]=''; return w; });
  place(finds('O') ?? finds('X') ?? (free.includes(4)?4:shuffle(free)[0]), 'O');
}
function newTtt(){
  cells=Array(9).fill(''); over=false; $('status').textContent='Your turn (X)';
  $('ttt').innerHTML='';
  cells.forEach((_,i)=>{
    const b=document.createElement('button');
    b.onclick=()=>{ if(over||cells[i]) return; startMusic(); place(i,'X'); if(!over) computer(); };
    $('ttt').appendChild(b);
  });
}
$('resetTtt').onclick=newTtt;

setup(); newMem(); newTtt();

/* BACKGROUND MUSIC (gama sa browser, walay MP3 nga kinahanglan) */
// MIDI notes, usa ka numero matag beat; 0 = pahulay
const MELODY=[72,76,79,76,81,79,76,0, 77,81,79,77,76,74,72,0,
              74,77,81,77,79,76,72,76, 74,79,77,74,72,76,72,0];
const BASS=[48,48,53,48,50,48,55,48]; // usa matag 4 ka beat
const BEAT=0.26;
let audio, master, musicTimer, beat=0, nextTime=0, musicOn=true;

function note(midi,time,length,type,volume){
  const osc=audio.createOscillator(), gain=audio.createGain();
  osc.type=type; osc.frequency.value=440*2**((midi-69)/12);
  gain.gain.setValueAtTime(0,time);
  gain.gain.linearRampToValueAtTime(volume,time+0.02);
  gain.gain.exponentialRampToValueAtTime(0.001,time+length);
  osc.connect(gain).connect(master);
  osc.start(time); osc.stop(time+length);
}
function schedule(){
  while(nextTime<audio.currentTime+0.2){
    const i=beat%MELODY.length;
    if(MELODY[i]) note(MELODY[i],nextTime,BEAT*1.4,'triangle',0.5);
    if(i%2===0) note(BASS[Math.floor(i/4)]+(i%4?7:0),nextTime,BEAT*1.6,'sine',0.6);
    nextTime+=BEAT; beat++;
  }
}
function playTune(){
  if(!audio){
    audio=new (window.AudioContext||window.webkitAudioContext)();
    master=audio.createGain(); master.gain.value=0.25; // kusog sa music
    master.connect(audio.destination);
  }
  audio.resume();
  if(musicTimer) return;
  nextTime=audio.currentTime+0.05;
  musicTimer=setInterval(schedule,50);
}
function stopTune(){
  clearInterval(musicTimer); musicTimer=null;
  if(audio) audio.suspend();
}
// Kung naay music.mp3 sa folder, mao ang background music; kung wala, ang nursery tune
const song=new Audio('music.mp3');
song.loop=true; song.volume=0.4; // kusog sa kanta (0 hangtod 1)
let wantMusic=false, noSong=false;
function playMusic(){
  wantMusic=true;
  if(noSong) return playTune();
  song.play().catch(err=>{
    if(err.name==='AbortError') return; // gi-pause dayon
    noSong=true; if(wantMusic) playTune();
  });
}
function stopMusic(){ wantMusic=false; song.pause(); stopTune(); }

// Mo-tugtog lang ang music samtang naay gidula
let playing=false, session=0;
function startMusic(){
  if(playing) return;
  playing=true; session++;
  if(musicOn) playMusic();
}
function endMusic(){ clearInterval(memTimer); memTimer=null; playing=false; session++; stopMusic(); }
function endGame(message, lost){
  endMusic();
  if(lost && navigator.vibrate) navigator.vibrate([200,100,200]);
  const s=session; // ayaw na i-alert kung nibalhin o nag-restart na
  setTimeout(()=>{ if(s===session) showPopup(message,lost); },150);
}
$('music').onclick=()=>{
  musicOn=!musicOn;
  $('music').textContent=musicOn?'🔊 Music: On':'🔇 Music: Off';
  if(!musicOn) stopMusic(); else if(playing) playMusic();
};
$('resetMem').onclick=()=>{ endMusic(); newMem(); };
$('resetTtt').onclick=()=>{ endMusic(); newTtt(); };

/* POPUP ug KATAWA */
const voiceOk='speechSynthesis' in window;
let voiceReady=false;
// ubang phone: kinahanglan i-abli ang tingog samtang nag-click ang user
document.addEventListener('click',()=>{
  if(voiceReady || !voiceOk) return;
  voiceReady=true;
  speechSynthesis.speak(new SpeechSynthesisUtterance(' '));
},true);
function say(text,pitch,rate){
  const u=new SpeechSynthesisUtterance(text);
  u.lang='en-US'; u.pitch=pitch; u.rate=rate; u.volume=1;
  speechSynthesis.speak(u);
}
const endSound=new Audio(); // usa ra ka player, so dili gyud mag-dungan ang lose ug draw
function playEnd(file){
  endSound.pause();
  endSound.src=file; // magsugod balik sa sinugdanan
  return endSound.play();
}
function stopSounds(){ // hunongon ang katawa/yey inig sira sa popup
  endSound.pause();
  if(voiceOk) speechSynthesis.cancel();
}
function laugh(){
  // kung naay sound-lose.mp3 sa folder, mao ang patugtogon; kung wala, mosulti ang browser
  playEnd('sound-lose.mp3').catch(err=>{
    if(err.name!=='AbortError' && voiceOk){
      speechSynthesis.cancel();
      say('HAHAHA, you lose!',1.1,1);
    }
  });
}
function speakWin(){
  if(!voiceOk) return;
  speechSynthesis.cancel();
  say('Yaaaay!',1.8,0.9);
  say('You win!',1.5,1);
}
function cheer(){
  // Play the bundled celebration clip, then fall back to browser speech.
  playEnd('yey.mp4').catch(err=>{
    if(err.name!=='AbortError') speakWin();
  });
}
function showPopup(message,lost){
  const won=!lost && (message.includes('YOU WIN!') || message.includes('win in'));
  const draw=!lost && message.toUpperCase().includes('DRAW');
  $('again').textContent=draw?'Can We Try Again?':'Play Again';
  $('popupEmoji').textContent=lost?'🤣':won?'🥳':draw?'🥺':'';
  $('popupText').textContent=message;
  $('popupSub').textContent=lost?'':won?'':draw?'':'';
  $('popup').classList.toggle('lost',!!lost);
  $('popup').showModal();
  if(lost) laugh();
  if(won) cheer();
  if(draw) playEnd('sound-draw.mp4').catch(()=>{});
}
$('again').onclick=()=>{
  const id=document.querySelector('.game.show').id;
  $('popup').close(); stopSounds();
  $({snake:'startSnake',mem:'resetMem',tic:'resetTtt'}[id]).click();
};
$('toMenu').onclick=()=>{ $('popup').close(); stopSounds(); show(null); };

$('popup').addEventListener('cancel',stopSounds); // pag-pindot og Esc