const $ = id => document.getElementById(id)
const shapes = {
  p:'M13 38 Q13 32 19 28 L21 22 A8 8 0 1 1 29 22 L31 28 Q37 32 37 38 Z',
  r:'M13 38 L17 20 L11 15 V6 H18 V11 H22 V6 H28 V11 H32 V6 H39 V15 L33 20 L37 38 Z M17 20 H33',
  n:'M11 38 Q12 31 24 22 L22 18 L12 26 L6 21 L16 10 L16 4 L23 8 Q40 8 39 38 Z M21 14 h1 M30 15 Q35 24 32 31',
  b:'M12 38 Q25 32 15 25 Q7 16 25 6 Q43 16 35 25 Q25 32 38 38 Z M30 10 L23 21 M18 28 H32',
  q:'M14 38 L7 14 L18 23 L25 9 L32 23 L43 14 L36 38 Z M14 32 H36 M7 11 a2 2 0 1 0 .01 0 M25 5 a2 2 0 1 0 .01 0 M43 11 a2 2 0 1 0 .01 0',
  k:'M25 3 V14 M20 7 H30 M13 38 L12 29 Q1 11 17 15 L25 20 L33 15 Q49 11 38 29 L37 38 Z M12 30 Q25 26 38 30 M25 20 V27'
}
function piece(p) {
  const white = p.color === 'w'
  return '<svg aria-hidden="true" viewBox="0 0 50 50" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.4" stroke="#131c20" fill="'+(white?'#fffdf5':'#172229')+'"><path d="'+shapes[p.type]+'"/><path d="M10 38 H40 L43 44 H7 Z"/>'+
    (white?'':'<path fill="none" stroke="#dae1db" stroke-width="1.5" d="M13 39 H37 '+({r:'M17 19 H33',n:'M20 14 h1 M30 15 Q35 24 32 31',b:'M30 12 L24 21',q:'M16 32 H34',k:'M14 30 Q25 26 36 30',p:'M21 24 H29'})[p.type]+'"/>')+'</svg>'
}
let params, active
const names={p:'pawn',q:'queen',r:'rook',n:'knight',k:'king',b:'bishop'}
const color=c=>c==='w'?'White':'Black'
let voice=true
try{voice=localStorage.getItem('grok-chess-voice')!=='off'}catch{}
function speechText(m){
  const square=s=>s[0].toUpperCase()+' '+s[1]
  return 'Board update. Move '+m.before.split(' ')[5]+'. '+color(m.color)+' '+names[m.piece]+
    ' from '+square(m.from)+(m.captured?' captures on ':' to ')+square(m.to)+
    (m.promotion?', promoting to '+names[m.promotion]:'')+
    (m.flags.includes('e')?', en passant':'')+
    (m.flags.includes('k')?', castles kingside':m.flags.includes('q')?', castles queenside':'')+
    '. '+$('status').textContent+'.'
}
function announce(){
  if(!last?.before)return
  const message=speechText(last)
  const fail=()=>{$('voiceNote').textContent='Speech unavailable. Tell your agent the move. '+message}
  try{
    const speech=new SpeechSynthesisUtterance(message)
    speech.lang='en-US'
    speech.rate=0.94
    speech.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))fail()}
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(speech)
    $('voiceNote').textContent=''
  }catch{fail()}
}
$('sound').onclick=()=>{
  voice=!voice
  if(!voice){
    window.speechSynthesis?.cancel()
  }
  try{localStorage.setItem('grok-chess-voice',voice?'on':'off')}catch{}
  showVoice()
}
function showVoice(){
  $('sound').textContent=voice?'Voice on':'Voice off'
  $('sound').setAttribute('aria-pressed',String(voice))
  $('repeat').hidden=!last?.before
}
$('repeat').onclick=announce
// Keep the animation independent of speech synthesis and autoplay permissions.
let previousMate, frame, effects, waiting
const prefersStill=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
let autoMotion=!prefersStill
try{autoMotion=localStorage.getItem('voice-chess-motion')==='on' || !prefersStill}catch{}
if(prefersStill && $('replayMate')){
  const option=document.createElement('button')
  function label(){
    option.textContent=autoMotion?'Auto animation on':'Auto animation off'
    option.setAttribute('aria-pressed',String(autoMotion))
  }
  label()
  option.onclick=()=>{
    autoMotion=!autoMotion
    try{localStorage.setItem('voice-chess-motion',autoMotion?'on':'off')}catch{}
    label()
    if(autoMotion && previousMate)playMate()
  }
  $('sound').parentNode.append(option)
}
function effectNote(text){
  if($('effectNote'))$('effectNote').textContent=text
}
function stopEffect(){
  cancelAnimationFrame(frame)
  if(waiting)document.removeEventListener('visibilitychange',waiting)
  waiting=null
  if(effects)effects.close().catch(()=>{})
  effects=null
}
function kingSound(manual){
  const Audio=window.AudioContext || window.webkitAudioContext
  if(!Audio){effectNote('Sound effects are unavailable in this browser.');return}
  const ctx=effects=new Audio()
  const blocked=()=>{
    if(effects!==ctx)return
    effectNote(manual?'Audio blocked. Allow sound for this site and tap Replay.':'Tap Replay checkmate with sound to hear the effect.')
    ctx.close().catch(()=>{})
    effects=null
  }
  // Request playback inside the click handler, before the first animation frame.
  ctx.resume().catch(blocked)
  setTimeout(()=>{if(ctx.state!=='running')blocked()},850)
  const rate=ctx.sampleRate
  const buffer=ctx.createBuffer(1,Math.ceil(rate*2.3),rate)
  const samples=buffer.getChannelData(0)
  // Falling whistle, followed by a wooden thump and uneven diminishing knocks.
  for(let i=0;i<rate*.62;i++){
    const t=i/rate
    samples[Math.floor(.5*rate)+i]=.18*Math.sin(Math.PI*t/.62)*Math.sin(2*Math.PI*(890*t-510*t*t))
  }
  for(const [delay,level] of [[1.12,1],[1.30,.76],[1.48,.59],[1.65,.46],[1.80,.32],[1.94,.22]]){
    for(let i=0;i<rate*.24;i++){
      const t=i/rate
      const wood=.45*Math.sin(1560*t)+.25*Math.sin(3370*t)+.14*Math.sin(5940*t)
      samples[Math.floor(delay*rate)+i]+=level*(wood*Math.exp(-22*t)+.15*(2*Math.random()-1)*Math.exp(-180*t))
    }
  }
  const source=ctx.createBufferSource()
  source.buffer=buffer
  source.connect(ctx.destination)
  source.onended=()=>{if(effects===ctx){effects=null;ctx.close().catch(()=>{})}}
  source.start()
}
function playMate(manual=false){
  const king=$('board').querySelector('.mated svg')
  if(!king)return
  stopEffect()
  effectNote('')
  if(document.hidden && !manual){
    waiting=()=>{if(!document.hidden)playMate()}
    document.addEventListener('visibilitychange',waiting)
    return
  }
  const reduced=!manual && !autoMotion
  if(!reduced){
    king.style.transform='rotate(0deg)'
    const frames=[
      [0,0,0,0,1],[330,0,0,0,1],[510,0,2,-18,1.07],
      [820,0,-10,70,1.25],[1120,0,0,198,1],[1210,-12,0,154,1],
      [1300,12,0,203,1],[1390,-10,0,159,1],[1480,10,0,198,1],
      [1560,-8,0,165,1],[1650,7,0,193,1],[1730,-6,0,170,1],
      [1800,5,0,188,1],[1870,-4,0,174,1],[1940,3,0,184,1],[2100,0,0,180,1]
    ]
    let start, index=1
    function tick(now){
      if(!king.isConnected)return
      if(start===undefined)start=now
      const elapsed=now-start
      while(index<frames.length && elapsed>=frames[index][0])index++
      if(index===frames.length){king.style.transform='rotate(180deg)';return}
      const a=frames[index-1],b=frames[index]
      const fraction=(elapsed-a[0])/(b[0]-a[0])
      const value=k=>a[k]+(b[k]-a[k])*fraction
      king.style.transform='translate('+value(1)+'%,'+value(2)+'%) rotate('+value(3)+'deg) scale('+value(4)+')'
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
  }
  if(manual || voice){
    try{kingSound(manual)}catch{effectNote('Sound unavailable. Try Replay checkmate with sound.')}
  }else effectNote('Automatic sound is off. Tap Replay to hear the effect.')
  if(reduced && voice)effectNote('Reduced motion is on. Tap Replay for this game or enable Auto animation for future games.')
}
if($('replayMate'))$('replayMate').onclick=()=>playMate(true)
let chess, last, selected, ended, human
const uci = /^[a-h][1-8][a-h][1-8][qrbn]?$/
function init() {
  params=new URLSearchParams(location.search)
  active=params.has('moves') || params.has('fen')
  last=selected=null
  $('voiceNote').textContent=''
  const fen = params.get('fen')?.replaceAll('_',' ')
  if (fen !== undefined && fen.split(' ').length !== 6) throw Error('Use all six FEN fields.')
  chess = new exports.Chess(fen)
  const moves = params.get('moves')
  if (moves) for (const [index,m] of moves.split(',').entries()) {
    try {
      if (!uci.test(m) || chess.isGameOver()) throw Error()
      last = chess.move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]})
      if(last.lan !== m) throw Error()
    } catch { throw Error('Invalid move '+(index+1)+' ('+m.slice(0,8)+'). Check the link.') }
  }
  const recent = params.get('last')
  if (!last && uci.test(recent)) last={from:recent.slice(0,2),to:recent.slice(2,4)}
  const white = chess.turn()==='w'
  ended = chess.isGameOver()
  const choices=params.getAll('human')
  human=choices.length===1 && ['white','black'].includes(choices[0]) ? choices[0] : null
  const assigned=!!human
  $('intro').hidden = assigned
  $('game').hidden = !assigned
  $('board').setAttribute('aria-label',assigned ? 'Chessboard' : 'Chessboard preview. Choose your color to play.')
  $('roles').hidden = !assigned
  $('roles').replaceChildren()
  if(assigned){
    for(const side of [human,human==='white'?'black':'white']){
      const label=document.createElement('span')
      label.className=side
      label.textContent=(side===human?'You play ':'AI plays ')+color(side[0])
      $('roles').append(label)
    }
  }
  if($('choices')){
    $('turn').textContent=''
    if(!assigned){
      $('choiceHint').textContent=active
        ? 'Colors not set. Choose your side to keep this position and move history.'
        : 'White moves first. Choose your side before moving a piece.'
      for(const side of ['white','black']){
        const next=new URLSearchParams(params)
        next.set('human',side)
        if(!active)next.set('moves','')
        if(!next.has('view') && side==='black')next.set('view','black')
        $(side==='white'?'playWhite':'playBlack').href='?'+next.toString().replaceAll('%2C',',')
      }
    }
  }
  $('legal').textContent=ended?'Game over':chess.moves({verbose:true}).map(m=>m.lan).join(' ')
  showVoice()
  $('number').textContent = active || assigned ? 'Move '+chess.moveNumber() : 'New game'
  const owner=assigned && human[0]===chess.turn()?'Your turn':'AI’s turn'
  $('status').textContent = !assigned ? 'Choose your color' : chess.isCheckmate() ? (white?'Black':'White')+' wins · checkmate' :
    chess.isStalemate() ? 'Stalemate' : chess.isDraw() ? 'Draw' :
    (white?'White':'Black')+' to move · '+owner+(chess.inCheck()?' · Check':'')
  document.title=assigned ? 'Voice Chess · You play '+color(human[0])+' · AI plays '+(human==='white'?'Black':'White')+' · '+$('status').textContent : 'Voice Chess · Choose your color'
  $('last').textContent = last ? 'Last move   '+last.from+' → '+last.to+(last.promotion?' = '+names[last.promotion]:'') : assigned && human[0]===chess.turn() ? 'Tell your AI agent your move or tap two squares.' : ''
  $('position').textContent = chess.fen()
  $('log').textContent = chess.history({verbose:true}).slice(-12).map(m=>
    (m.color==='w'?m.before.split(' ')[5]+'. ':'')+m.san).join(' ')
  $('undo').hidden = !moves
  draw()
  const mate=chess.isCheckmate()?chess.fen():null
  if($('gameEnd'))$('gameEnd').hidden=!ended
  if($('replayMate'))$('replayMate').hidden=!mate
  if(mate && mate!==previousMate)playMate()
  if(!mate){stopEffect();effectNote('')}
  previousMate=mate
}
function draw(){
  const black = params.get('view')==='black'
  const legal = selected ? chess.moves({square:selected,verbose:true}) : []
  $('board').replaceChildren()
  for(let i=0;i<64;i++){
    const j=black?63-i:i
    const square='abcdefgh'[j%8]+(8-Math.floor(j/8))
    const p=chess.get(square)
    const cell=document.createElement('button')
    cell.disabled=!human || ended
    cell.classList.toggle('dark',!!((i%8+Math.floor(i/8))%2))
    cell.classList.toggle('recent',square===last?.from || square===last?.to)
    cell.classList.toggle('chosen',selected===square)
    cell.classList.toggle('hint',legal.some(m=>m.to===square))
    cell.setAttribute('aria-label',square+(p?' '+(p.color==='w'?'white ':'black ')+({p:'pawn',q:'queen',r:'rook',n:'knight',k:'king',b:'bishop'})[p.type]:''))
    cell.innerHTML=(p?piece(p):'')+(i%8?'':'<i>'+square[1]+'</i>')+(i<56?'':'<b>'+square[0]+'</b>')
    if(ended && p?.type==='k' && p.color===chess.turn() && chess.isCheckmate()){
      cell.classList.add('mated')
      cell.querySelector('svg').style.transform='rotate(180deg)'
      cell.setAttribute('aria-label',square+' '+color(p.color)+' king, checkmated')
    }
    cell.onclick=()=>{
      if(!human || ended)return
      const move=legal.find(m=>m.to===square)
      if(move){
        let suffix=''
        if(move.promotion){
          suffix=prompt('Promote to q, r, b or n','q')?.toLowerCase()
          if(!/^[qrbn]$/.test(suffix))return
        }
        params.set('moves',[params.get('moves'),selected+square+suffix].filter(Boolean).join(','))
        go()
        if(voice)announce()
      } else {
        selected=selected!==square && p?.color===chess.turn()?square:null
        draw()
      }
    }
    $('board').append(cell)
  }
}
function go(){
  // Keep the speaking page alive and preserve browser back/forward history.
  history.pushState(null,'','?'+params.toString().replaceAll('%2C',','))
  init()
}
window.addEventListener('popstate',init)
// Use the current page for selection so an older cached game page cannot replace it.
if($('choices')){
  for(const id of ['playWhite','playBlack']){
    $(id).onclick=event=>{
      if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return
      event.preventDefault()
      params=new URLSearchParams($(id).search)
      go()
      $('agent-instructions').open=false
      document.querySelector('aside').scrollTop=0
      window.scrollTo(0,0)
    }
  }
}
$('flip').onclick=()=>{params.set('view',params.get('view')==='black'?'white':'black');go()}
$('undo').onclick=()=>{params.set('moves',params.get('moves').split(',').slice(0,-1).join(','));go()}
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href);$('copy').textContent='Copied'}
  catch{prompt('Copy this link',location.href)}
}
try{init()}catch(e){$('warning').textContent=e.message;$('board').hidden=true}
if('serviceWorker' in navigator && location.protocol!=='file:'){
  navigator.serviceWorker.register('./post.js').then(()=>navigator.serviceWorker.ready).then(reg=>{
    if(reg.active.scriptURL===new URL('./post.js',location.href).href){
      $('post').disabled=false
      $('post').textContent='Try POST'
    }
  }).catch(()=>{})
}
