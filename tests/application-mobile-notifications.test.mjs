import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const code=readFileSync(new URL('../public/app-sw.js',import.meta.url),'utf8');
function worker(){
 const handlers={},shown=[],opened=[],focused=[];
 const self={location:{origin:'https://www.intimeconviction.fr'},addEventListener:(name,fn)=>handlers[name]=fn,registration:{showNotification:async(...args)=>shown.push(args)},clients:{matchAll:async()=>[{url:'https://www.intimeconviction.fr/app/',focus:async()=>focused.push('app')}],openWindow:async url=>opened.push(url)}};
 vm.runInNewContext(code,{self,URL});
 async function dispatch(name,event){let pending;handlers[name]({...event,waitUntil:p=>pending=p});await pending;}
 return {shown,opened,focused,dispatch};
}
test('notification de verdict : destination locale et texte limité',async()=>{
 const w=worker();await w.dispatch('push',{data:{json:()=>({type:'verdict',title:'Verdict vérifié',body:'x'.repeat(250),url:'/app/',id:'publication-1'})}});
 assert.equal(w.shown.length,1);assert.equal(w.shown[0][1].body.length,220);assert.equal(w.shown[0][1].tag,'publication-1');
});
test('refuse type inconnu, destination externe et JSON invalide',async()=>{
 const w=worker();for(const payload of [{type:'publicite',title:'test',url:'/app/'},{type:'verdict',title:'test',url:'https://example.com'},{type:'verdict',title:' ',url:'/app/'}])await w.dispatch('push',{data:{json:()=>payload}});
 await w.dispatch('push',{data:{json:()=>{throw Error('JSON')}}});assert.equal(w.shown.length,0);
});
test('clic : utilise une fenêtre locale existante',async()=>{
 const w=worker();await w.dispatch('notificationclick',{notification:{close(){},data:{url:'/app/'}}});assert.equal(w.focused.length,1);assert.equal(w.opened.length,0);
});
test('clic : refuse les destinations externes',async()=>{
 const w=worker();await w.dispatch('notificationclick',{notification:{close(){},data:{url:'https://example.com'}}});assert.equal(w.opened.length,0);
});
