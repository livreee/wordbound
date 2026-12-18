/* 学段区：教材范围、学期筛选与当前词库。 */
(() => {
 const grades=[['1','一年级 · 启蒙'],['2','二年级 · 启蒙'],['3','三年级 · PEP经典版'],['4','四年级 · PEP经典版'],['5','五年级 · PEP经典版'],['6','六年级 · PEP经典版']];
 WB.curriculum={grades,
 normalize(grade='3',term='all'){grade=String(grade);if(!['1','2','3','4','5','6','legacy'].includes(grade))grade='3';if(['1','2','legacy'].includes(grade)||!['1','2','all'].includes(term))term='all';return {grade,term};},
 words(grade,term='all'){const s=this.normalize(grade,term);return s.grade==='legacy'?WB.legacyWords:WB.vocabulary.filter(w=>w.grade===s.grade&&(s.term==='all'||w.terms.includes(s.term)));},
 activate(grade,term){this.selection=this.normalize(grade,term);WB.words=this.words(this.selection.grade,this.selection.term);return this.selection;},
 label(){const {grade,term}=this.selection;return (grades.find(g=>g[0]===grade)?.[1]||'旧版探索词库')+(Number(grade)>=3?' · '+({all:'全年',1:'上册',2:'下册'}[term]):'');},
 pool(region){return WB.words.filter(w=>w.regionId?w.regionId===region.id:w.theme===region.theme);}
 };
})();
