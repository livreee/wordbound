/* 持久化区：年级/学期分别保存路线，同年级共享词语记录。 */
(() => {
 const KEY='wordbound-atlas-v1',C=WB.curriculum;
 const fresh=()=>({version:2,selection:{grade:'3',term:'all'},courses:{},crystals:0,cleared:[],records:{},round:0,settings:{mode:'mixed',sound:false}});
 const number=(v,max=1000000)=>Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0;
 const cleared=v=>[...new Set(Array.isArray(v)?v.filter(id=>WB.regions.some(r=>r.id===id)):[])];
 const key=s=>s.grade+':'+s.term;
 function load(){try{
 const v=JSON.parse(localStorage.getItem(KEY));if(!v||![1,2].includes(v.version))return fresh();
 const s=fresh();s.crystals=number(v.crystals);s.round=number(v.round);s.cleared=cleared(v.cleared);
 s.selection=v.version===1?{grade:'legacy',term:'all'}:C.normalize(v.selection?.grade,v.selection?.term);
 for(const [k,r] of Object.entries(v.courses||{})){if(/^(legacy|[1-6]):(all|1|2)$/.test(k)&&r)s.courses[k]={round:number(r.round),cleared:cleared(r.cleared)};}
 s.courses[key(s.selection)]={round:s.round,cleared:[...s.cleared]};
 for(const w of [...WB.vocabulary,...WB.legacyWords]){const r=v.records?.[w.id];if(r&&typeof r==='object')s.records[w.id]=Object.fromEntries(['attempts','correct','wrong','spell','choice','hinted'].map(k=>[k,number(r[k])]));}
 s.settings.mode=['mixed','spell','choice'].includes(v.settings?.mode)?v.settings.mode:'mixed';s.settings.sound=v.settings?.sound===true;return s;
 }catch{return fresh();}}
 WB.store={state:load(),available:true,
 save(){const s=this.state;s.courses[key(s.selection)]={round:s.round,cleared:[...s.cleared]};try{localStorage.setItem(KEY,JSON.stringify(s));this.available=true;}catch{this.available=false;}return this.available;},
 select(grade,term){this.save();const s=this.state;s.selection=C.activate(grade,term);const c=s.courses[key(s.selection)];s.round=c?.round||0;s.cleared=[...(c?.cleared||[])];this.save();},
 reset(){const selection=this.state.selection;this.state=fresh();this.state.selection=C.activate(selection.grade,selection.term);this.save();},
 record(id,type,correct,hinted){const r=this.state.records[id]||{attempts:0,correct:0,wrong:0,spell:0,choice:0,hinted:0};r.attempts++;r.correct+=Number(correct);r.wrong+=Number(!correct);r[type]+=Number(correct);r.hinted+=Number(hinted);this.state.records[id]=r;this.save();},
 stats(){const records=WB.words.map(w=>this.state.records[w.id]).filter(Boolean);return {seen:records.length,learned:records.filter(r=>r.correct>0).length,attempts:records.reduce((n,r)=>n+r.attempts,0),correct:records.reduce((n,r)=>n+r.correct,0),spell:records.reduce((n,r)=>n+r.spell,0),choice:records.reduce((n,r)=>n+r.choice,0),review:records.filter(r=>r.wrong>0).length};}
 };
 C.activate(WB.store.state.selection.grade,WB.store.state.selection.term);
})();
