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
    stopEffect()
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
// A wooden impact followed by progressively quieter rattles.
let effects, previousMate
function stopEffect(){
  if(effects)effects.close().catch(()=>{})
  effects=null
}
function kingSound(){
  stopEffect()
  const Audio=window.AudioContext || window.webkitAudioContext
  if(!Audio)return
  const ctx=effects=new Audio()
  // A position opened by URL may require a tap before audio is allowed.
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  const buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  const samples=buffer.getChannelData(0)
  for(const [delay,volume] of [[.40,1],[.52,.58],[.63,.4],[.73,.27],[.82,.15]]){
    for(let i=0;i<ctx.sampleRate*.16;i++){
      const t=i/ctx.sampleRate
      const knock=.36*Math.sin(1470*t)+.2*Math.sin(2680*t)+.11*Math.sin(4950*t)
      const click=.27*(2*Math.random()-1)*Math.exp(-260*t)
      samples[Math.floor(delay*ctx.sampleRate)+i]+=volume*(knock*Math.exp(-36*t)+click)
    }
  }
  const source=ctx.createBufferSource()
  source.buffer=buffer
  source.connect(ctx.destination)
  source.onended=()=>{if(effects===ctx)stopEffect()}
  source.start()
  setTimeout(()=>{if(effects===ctx)stopEffect()},1800)
}
function playMate(){
  const king=$('board').querySelector('.mated svg')
  if(!king)return
  if(king.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    king.getAnimations().forEach(a=>a.cancel())
    king.animate([
      [0,0,0,0],[.10,0,0,-12],[.26,0,-9,86],[.40,0,0,192],
      [.46,-8,0,167],[.52,8,0,191],[.575,-6,0,171],[.63,6,0,187],
      [.68,-4,0,174],[.73,4,0,185],[.78,-2,0,177],[.82,2,0,182],[1,0,0,180]
    ].map(([offset,x,y,angle])=>({offset,transform:'translate('+x+'%,'+y+'%) rotate('+angle+'deg)'})),1000)
  }
  if(voice){
    try{kingSound()}catch{stopEffect()}
  }
}
if($('replayMate'))$('replayMate').onclick=playMate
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
  if($('replayMate'))$('replayMate').hidden=!mate
  if(mate && mate!==previousMate)playMate()
  if(!mate)stopEffect()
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
