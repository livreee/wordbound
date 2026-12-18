/* 题目与判分区：四题一组，按轮次遍历所选词库。 */
(() => {
 const shuffle=list=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 WB.quiz={
 normalize:text=>String(text).trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' '),
 check(word,input){return [word.en,...(word.aliases||[])].some(v=>this.normalize(input)===this.normalize(v));},
 create(region,mode,round){const pool=WB.curriculum.pool(region);return Array.from({length:Math.min(4,pool.length)},(_,i)=>{
 const word=pool[(round*4+i)%pool.length],options=[word],seen=new Set([word.zh]),english=new Set([this.normalize(word.en)]);
 for(const other of shuffle(WB.words)){if(options.length===4)break;if(seen.has(other.zh)||english.has(this.normalize(other.en)))continue;seen.add(other.zh);english.add(this.normalize(other.en));options.push(other);}
 return {word,type:mode==='mixed'?(i%2===0?'spell':'choice'):mode,options:shuffle(options)};});},
 hint(word){let first=true;return word.en.replace(/[a-z]/gi,c=>{if(first){first=false;return c;}return '_';})+' · '+(word.en.match(/[a-z]/gi)||[]).length+' 个字母';}
 };
})();
