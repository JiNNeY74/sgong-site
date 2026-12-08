import {animalIds, displayOrder, resultFor, routineTipIds} from './scoring.mjs';
const get = id => document.getElementById(id);
const set = (id, value) => { get(id).textContent = value; };
const locale = document.documentElement.dataset.locale;
const asset = path => new URL(path, import.meta.url);
const fail = {ko:'테스트를 불러오지 못했어요. 페이지를 새로고침해 주세요.',en:'Couldn’t load the quiz. Please reload the page.',ja:'読み込めませんでした。ページを再読み込みしてください。','zh-tw':'無法載入測驗，請重新整理頁面。'};
const response = await fetch(asset('content.json')).catch(() => null);
let t;
try { if (response?.ok) t = (await response.json())[locale]; } catch { /* fail closed */ }
if (!t) {
  set('load-state', fail[locale] ?? fail.en);
} else {
 const {questions} = t;
 const turn = el => {
  el.classList.remove('turn');
  requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('turn')));
 };
 const message=(value, replacements)=>value.replace(/\{(\w+)\}/g,(match,key)=>replacements[key]??match);
 const show = section => {for(const id of ['intro','quiz','result']) get(id).hidden=id!==section;};
 let index=0, answers=Array(questions.length).fill(null), file=null, token=0;
 function question(){
  show('quiz');
  set('step',message(t.step,{current:index+1,total:questions.length}));
  get('progress').value=index+1;
  get('progress').setAttribute('aria-valuetext',get('step').textContent);
  [...get('segments').children].forEach((segment,i)=>segment.dataset.state=i<index?'done':i===index?'current':'todo');
  const [title,...labels]=questions[index];
  set('question',title); set('choose','');
  const choices=get('choices'); choices.replaceChildren();
  for(const id of displayOrder(index)){
   const label=document.createElement('label'), radio=document.createElement('input');
   radio.type='radio';radio.name='choice';radio.value=id;radio.checked=answers[index]===id;
   radio.addEventListener('change',()=>{answers[index]=id;set('choose','');});
   const caption=document.createElement('span');
   caption.textContent=labels[index===9?routineTipIds.indexOf(id):id==='a'?0:1];
   const mark=document.createElement('span');
   mark.className='choice-mark';mark.setAttribute('aria-hidden','true');mark.textContent='✓';
   label.append(radio,caption,mark);choices.append(label);
  }
  get('back').hidden=index===0;set('next',index===questions.length-1?t.show:t.next);get('question').focus();turn(get('form'));
 }
 async function prepareShare(url, revision){
  if(typeof navigator.share!=='function'||typeof navigator.canShare!=='function') return;
  try{
   const response=await fetch(url);
   if(!response.ok)throw Error('Card unavailable');
   const blob=await response.blob();
   if(blob.type!=='image/png')throw Error('Unexpected image');
   const candidate=new File([blob],'focus-zoo-'+locale+'.png',{type:'image/png'});
   if(revision!==token)return;
   if(navigator.canShare({files:[candidate]}))file=candidate;
  } catch { /* Show download guidance when the user asks to share. */ }
 }
 function result(){
  const {id,tip}=resultFor(answers), resultIndex=animalIds.indexOf(id);
  const [name,summary,focus,rest]=t.animals[resultIndex], [detail,cheer]=t.resultDetails[resultIndex];
  set('result-detail',detail);set('cheer',cheer);
  set('animal',name);set('summary',summary);set('focus',focus);set('rest',rest);
  const tipText=t.tips[routineTipIds.indexOf(tip)];
  set('tip',tipText);get('tip').hidden=!tipText;
  const art=get('art');art.src=asset('art/'+id+'.webp');art.alt=message(t.alt,{name});
  const card=asset('cards/'+locale+'/'+id+'.png');
  const save=get('save');save.href=card;save.download='focus-zoo-'+locale+'.png';
  file=null;set('share-state','');void prepareShare(card,++token);
  show('result');get('animal').focus();turn(get('result'));
 }
 const start=get('start');start.disabled=false;start.addEventListener('click',question);
 get('back').addEventListener('click',()=>{if(index>0){index--;question();}});
 get('form').addEventListener('submit',event=>{
  event.preventDefault();
  if(!answers[index]){set('choose',t.choose);get('choices').querySelector('input')?.focus();return;}
  if(index===questions.length-1)result();else{index++;question();}
 });
 get('share').addEventListener('click',async()=>{
  if(!file){set('share-state',t.shareFallback);return;}
  try{await navigator.share({files:[file]});}
  catch(e){if(e?.name!=='AbortError')set('share-state',t.shareFail);}
 });
 get('again').addEventListener('click',()=>{
  index=0;answers=Array(questions.length).fill(null);token++;file=null;
  for(const id of ['animal','summary','focus','rest','tip','share-state','result-detail','cheer'])set(id,'');
  get('art').removeAttribute('src');get('art').alt='';get('save').removeAttribute('href');
  get('choices').replaceChildren();show('intro');start.focus();
 });
}
