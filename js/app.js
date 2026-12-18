/* 流程区：探索 → 遇怪 → 答题 → 反馈 → 奖励；后续新功能从此接入。 */
(() => {
  const $=id=>document.getElementById(id),ui=WB.ui,store=WB.store;
  const app=WB.app={health:100,started:false,battle:null,panel:'welcome',resultBattle:null,world:null};
  function save(){store.save();ui.hud(app.health);}
  function sound(correct=true){if(!store.state.settings.sound)return;try{app.audio=app.audio||new(window.AudioContext||window.webkitAudioContext)();app.audio.resume();const o=app.audio.createOscillator(),g=app.audio.createGain();o.type='sine';o.frequency.setValueAtTime(correct?520:210,app.audio.currentTime);o.frequency.exponentialRampToValueAtTime(correct?780:150,app.audio.currentTime+.2);g.gain.setValueAtTime(.07,app.audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,app.audio.currentTime+.35);o.connect(g);g.connect(app.audio.destination);o.start();o.stop(app.audio.currentTime+.36);}catch{}}
  function showBattle(){app.panel='battle';app.world.setPaused(true);ui.battle(app.battle,app.health);}
  function close(){if(app.resultBattle){app.panel='result';ui.result(app.resultBattle,app.health<=0);return;}if(app.battle){showBattle();return;}if(!app.started){app.panel='welcome';ui.welcome();return;}app.panel=null;ui.hide();app.world.setPaused(false);nav('home');}
  function nav(id){document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.panel===id));}
  function open(panel){if(app.panel==='battle'){const input=$('spelling');if(input)app.battle.input=input.value;}if(panel==='home'){close();return;}app.world.setPaused(true);app.panel=panel;nav(panel);if(panel==='map')ui.map(app.world,!!app.battle);else if(panel==='journal')ui.journal();else if(panel==='progress')ui.progress();else if(panel==='settings')ui.settings();else if(panel==='help')ui.help();}
  function encounter(region){app.battle={region,questions:WB.quiz.create(region,store.state.settings.mode,store.state.round),index:0,feedback:null,input:'',hinted:false,retry:false,firstCorrect:0,reward:0};showBattle();}
  function answer(input){const b=app.battle;if(!b||b.feedback||app.panel!=='battle')return;const q=b.questions[b.index];if(!String(input).trim()){ui.toast('先写下你的英文单词，再提交。');$('spelling')?.focus();return;}if(q.type==='spell'&&!/^[a-zA-Z\s.'’‘-]+$/.test(input)){ui.toast('请用英文字母输入，词组可含空格、撇号或连字符。');$('spelling')?.focus();return;}b.input=input;const correct=q.type==='choice'?input===q.word.id:WB.quiz.check(q.word,input);const learned=store.state.records[q.word.id]?.correct>0;store.record(q.word.id,q.type,correct,b.hinted);let reward=0;if(correct){if(!b.retry&&!b.hinted)b.firstCorrect++;reward=learned?2:b.retry||b.hinted?5:10;store.state.crystals+=reward;b.reward+=reward;}else{app.health=Math.max(0,app.health-20);}b.feedback={correct,reward};save();sound(correct);if(app.health<=0){app.resultBattle=b;app.battle=null;app.panel='result';ui.result(b,true);}else showBattle();}
  function next(){const b=app.battle;if(!b?.feedback?.correct)return;if(b.index<3){b.index++;b.feedback=null;b.input='';b.hinted=false;b.retry=false;showBattle();}else{if(!store.state.cleared.includes(b.region.id)){store.state.cleared.push(b.region.id);store.state.crystals+=30;app.world.clearMonster(b.region.id);}save();app.resultBattle=b;app.battle=null;app.panel='result';ui.result(b);}}
  function rest(){if(app.battle){ui.toast('完成挑战或退出挑战后，即可休整。');return;}app.health=100;app.world.rest();app.resultBattle=null;save();close();ui.toast('已回到营地，生命值恢复。新的旅途随时开始。');}
  function seek(id){if(app.battle)return;close();if(!app.world.seek(id))open('progress');else ui.toast('已发现微光足迹，正在前往守护兽。');}
  const actions={
    start(){app.started=true;close();WB.showWorldIntro();ui.toast('欢迎来到微光丛林。按 E 或点击寻迹，遇见第一只守护兽。');},
    close(){if(app.panel==='battle'){app.panel='leave';ui.leaveConfirm();}else close();},
    hint(){const b=app.battle;if(!b||b.feedback)return;b.input=$('spelling')?.value||'';b.hinted=true;showBattle();},
    next,
    retry(){if(!app.battle||app.battle.feedback?.correct)return;app.battle.feedback=null;app.battle.retry=true;app.battle.input='';showBattle();},
    continue(){app.resultBattle=null;close();},
    recover:rest,rest,
    'result-journal'(){app.resultBattle=null;if(app.health<=0){app.health=100;app.world.rest();save();}open('journal');},
    'new-round'(){if(store.state.cleared.length!==3||app.battle)return;store.state.cleared=[];store.state.round++;app.resultBattle=null;app.health=100;app.world.reset();save();close();ui.toast('下一轮探索开启。本轮将遇见另一组词语。');},
    'resume-battle'(){if(app.battle)showBattle();},
    'leave-battle'(){app.battle=null;rest();},
    sound(){store.state.settings.sound=!store.state.settings.sound;save();sound();if(app.panel==='settings')ui.settings();},
    'reset-confirm'(){if(app.battle){ui.toast('请先结束当前挑战，再重置存档。');return;}$('reset-slot').innerHTML='<div class="confirm-box"><p>重置将清空此游戏的晶石、单词记录和探索进度。确认重新开始？</p><button class="secondary" data-action="cancel-reset">保留进度</button><button class="primary" data-action="reset">确认重置</button></div>';},
    'cancel-reset'(){$('reset-slot').innerHTML='';},
    reset(){store.reset();app.battle=null;app.resultBattle=null;app.health=100;app.world.reset();save();ui.settings();ui.toast('存档已重置，新的图鉴等待你书写。');}
  };
  document.addEventListener('click',e=>{const button=e.target.closest('button');if(!button||button.disabled)return;if(button.dataset.panel)open(button.dataset.panel);else if(button.dataset.action)actions[button.dataset.action]?.();else if(button.dataset.answer)answer(button.dataset.answer);else if(button.hasAttribute('data-page'))ui.journal(ui.filter,Number(button.dataset.page),ui.journalQuery);else if(button.dataset.filter){app.panel='journal';ui.journal(button.dataset.filter);}else if(button.dataset.seek)seek(button.dataset.seek);});
  document.addEventListener('submit',e=>{if(e.target.id==='journal-search'){e.preventDefault();ui.journal(ui.filter,0,$('word-query').value.trim());return;}if(e.target.id==='spell-form'){e.preventDefault();answer($('spelling').value);}});
  document.addEventListener('change',e=>{if(['grade','term'].includes(e.target.id)){if(app.battle||app.resultBattle){ui.toast('结束本场挑战后可切换年级。');return;}const focusId=e.target.id;store.select($('grade').value,focusId==='grade'?'all':$('term').value);app.health=100;app.world.reset();ui.hud(app.health);if(app.panel==='welcome')ui.welcome();else ui.settings();$(focusId)?.focus();return;}if(e.target.id==='mode'){store.state.settings.mode=e.target.value;save();ui.toast('已保存，将在下一场挑战中使用。');}});
  document.addEventListener('keydown',e=>{
    if(e.key==='Tab'&&$('overlay').innerHTML){const list=[...$('overlay').querySelectorAll('button:not(:disabled),input:not(:disabled),select,[tabindex="0"]')];if(!list.length)return;const first=list[0],last=list[list.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}return;}
    if(e.key==='Escape'){e.preventDefault();if(app.panel==='welcome')return;if(app.panel==='battle')actions.close();else if(app.panel)close();else open('settings');return;}
    if(e.target.matches('input,select,textarea')||e.repeat)return;
    if(app.panel||!app.started)return;
    const shortcut={KeyM:'map',KeyG:'journal',KeyR:'progress',KeyH:'help'};if(shortcut[e.code]){e.preventDefault();open(shortcut[e.code]);}else if(e.code==='KeyE'){e.preventDefault();seek();}
  });
  $('sound').addEventListener('click',actions.sound);$('rest').addEventListener('click',rest);$('find-monster').addEventListener('click',()=>seek());$('interact').addEventListener('click',()=>seek());
  $('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{ui.toast('当前浏览器无法切换全屏，可使用浏览器的全屏菜单。');}});
  document.querySelectorAll('[data-move]').forEach(b=>{const key={up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD'}[b.dataset.move];b.addEventListener('pointerdown',e=>{if(app.world.paused)return;e.preventDefault();b.setPointerCapture(e.pointerId);app.world.target=null;app.world.keys[key]=true;});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>delete app.world.keys[key]);});
  try{app.world=new WB.World($('world'),encounter);ui.hud(app.health);ui.welcome();}catch(error){console.error(error);$('boot-error').hidden=false;}
  setInterval(()=>{
    if(!app.world||app.panel)return;
    const m=app.world.nearest(),button=$('interact');
    button.querySelector('span').textContent=m?(app.world.target?'追寻中':'追寻'):'下一轮';
    $('seek-distance').textContent=m?Math.round(app.world.distance(m.region))+' m':'→';
    button.title=m?`${m.region.name} · 点击或按 E 自动前往，WASD 可接管移动`:'查看手记，开启下一轮探索';
    button.setAttribute('aria-label',m?`追寻${m.region.name}，距离 ${Math.round(app.world.distance(m.region))} 米`:'查看手记，开启下一轮探索');
  },350);
})();
