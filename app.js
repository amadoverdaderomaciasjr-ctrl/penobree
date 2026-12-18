const BR=[{k:'b1',n:'Kan-anan sa Bay-bay'},{k:'b2',n:'Plaza BBQ'}];
const BN=k=>BR.find(b=>b.k===k).n;
const DEF=[
 {id:1,n:'Pork BBQ stick',p:30,c:'BBQ',t:1},{id:2,n:'Chicken BBQ stick',p:40,c:'BBQ',t:1},{id:3,n:'Liempo stick',p:60,c:'BBQ',t:1},{id:4,n:'Isaw stick',p:15,c:'BBQ',t:1},
 {id:5,n:'Tapsilog',p:120,c:'Tapsilog'},{id:6,n:'Longsilog',p:110,c:'Tapsilog'},{id:7,n:'Tocilog',p:105,c:'Tapsilog'},{id:8,n:'Bangsilog',p:120,c:'Tapsilog'},
 {id:9,n:'Iced tea',p:40,c:'Drinks'},{id:10,n:'Calamansi juice',p:50,c:'Drinks'},{id:11,n:'Extra garlic rice',p:25,c:'Drinks'}];
const USERS=[
 {id:'a1',name:'Admin 1',role:'admin',pin:'1111'},{id:'a2',name:'Admin 2',role:'admin',pin:'2222'},
 {id:'u1',name:'Staff Kan-anan sa Bay-bay',role:'staff',br:'b1',pin:'3333'},{id:'u2',name:'Staff Plaza BBQ',role:'staff',br:'b2',pin:'4444'}];
const CATS=['All','BBQ','Tapsilog','Drinks'],FLOW=['New','Preparing','Ready','Served'],METHODS=['Cash','GCash','Card'];
const SC={New:['#fdecc8','#8a5a00'],Preparing:['#fde0d6','#a3300f'],Ready:['#e3f3e8','#1f8a4c'],Served:['#eeeae4','#6b5f55']};
function fresh(){return {v:3,menu:DEF.map(x=>({...x})),users:USERS.map(x=>({...x})),be:{b1:15000,b2:10000},tables:{b1:12,b2:10},stock:{},exp:{},orders:[],seq:3821,sseq:0}}

/* ---------- SUPABASE: PUT YOUR TWO VALUES HERE ---------- */
const SB_URL='https://uyesecpctqkisivjwdhv.supabase.co';
const SB_KEY='sb_publishable_mowFSJd9tiIYRoLqkjgdIg_n4pxXXVi';
/* -------------------------------------------------------- */
const db=supabase.createClient(SB_URL,SB_KEY);
let S=fresh(),snap={},pool=[],refilling=false,chain=Promise.resolve();
const js=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((r,y)=>(r[y]=x[y],r),{}):x);
function docsOf(s){
 const o={cfg:{menu:s.menu,users:s.users,be:s.be,tables:s.tables}};
 s.orders.forEach(x=>o['o:'+x.id]=x);
 Object.keys(s.exp).forEach(k=>o['e:'+k]=s.exp[k]);
 Object.keys(s.stock).forEach(k=>o['s:'+k]=s.stock[k]);
 return o;
}
function save(){
 const cur=docsOf(S),up=[],del=[];
 for(const k in cur){const j=js(cur[k]);if(snap[k]!==j){snap[k]=j;up.push({key:k,data:cur[k]})}}
 for(const k in snap)if(!(k in cur)){del.push(k);delete snap[k]}
 if(!up.length&&!del.length)return;
 chain=chain.then(async()=>{
  try{
   for(let i=0;i<up.length;i+=500){const {error}=await db.from('docs').upsert(up.slice(i,i+500));if(error)throw error}
   for(let i=0;i<del.length;i+=200){const {error}=await db.from('docs').delete().in('key',del.slice(i,i+200));if(error)throw error}
  }catch(e){snap={};alert('Could not save to the server: '+(e.message||'check your connection'))}
 });
}
function applyDoc(key,data){
 const t=key[0],k=key.slice(2);
 if(data==null)delete snap[key];else snap[key]=js(data);
 if(key==='cfg'){if(data)Object.assign(S,data)}
 else if(t==='o'){S.orders=S.orders.filter(x=>x.id!==+k);if(data)S.orders.push(data);S.orders.sort((a,b)=>a.id-b.id)}
 else if(t==='e'){if(data)S.exp[k]=data;else delete S.exp[k]}
 else if(t==='s'){if(data)S.stock[k]=data;else delete S.stock[k]}
}
async function pull(){
 let rows=[],from=0;
 for(;;){
  const {data,error}=await db.from('docs').select('key,data').order('key').range(from,from+999);
  if(error)throw error;
  rows=rows.concat(data);if(data.length<1000)break;from+=1000;
 }
 if(!rows.some(r=>r.key==='cfg')){S=fresh();snap={};save();return}
 S={v:3,menu:[],users:[],be:{},tables:{},stock:{},exp:{},orders:[],seq:0,sseq:0};
 snap={};rows.forEach(r=>applyDoc(r.key,r.data));
}
function live(){
 db.channel('docs').on('postgres_changes',{event:'*',schema:'public',table:'docs'},p=>{
  const del=p.eventType==='DELETE',key=del?p.old.key:p.new.key,data=del?null:p.new.data;
  if(!del&&snap[key]===js(data))return;
  if(del&&!(key in snap))return;
  applyDoc(key,data);
  if(!/INPUT|SELECT/.test(document.activeElement.tagName))render();
 }).subscribe();
}
async function refill(){
 if(pool.length>=10||refilling)return;refilling=true;
 const {data,error}=await db.rpc('next_ids',{n:30});refilling=false;
 if(!error&&data)pool.push(...data.map(Number));
}
function takeId(){const x=pool.shift();refill();return x||Date.now()}
/* ---------- END SUPABASE ---------- */

const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const php=n=>(n<0?'-':'')+'₱'+Math.abs(Math.round(n)).toLocaleString();
const sum=(a,f)=>a.reduce((t,x)=>t+f(x),0);
const dk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>dk(new Date());
const nw=new Date();
let fails=0,lockUntil=0;
let U={user:sessionStorage.getItem('penobree.user'),lg:'a1',tab:'dash',view:'all',br:'b1',cat:'All',cart:{},acart:{},msg:{},otype:'Dine-in',table:null,open:null,add:null,editq:null,pay:null,method:'Cash',my:nw.getFullYear(),mm:nw.getMonth(),sel:today()};
const CU=()=>S.users.find(u=>u.id===U.user)||null;
const isAdmin=()=>{const u=CU();return !!u&&u.role==='admin'};
const vBr=()=>U.view==='all'?['b1','b2']:[U.view];
const ordersOn=(d,b)=>S.orders.filter(o=>o.d===d&&o.br===b);
function otot(o){return sum(o.items,i=>i.p*i.q)}
const salesOn=(d,b)=>sum(ordersOn(d,b).filter(o=>o.paid),otot);
const unpaidOn=(d,b)=>ordersOn(d,b).filter(o=>!o.paid);
const expOn=(d,b)=>sum(S.exp[d+'|'+b]||[],e=>e.amt);
const sold=(d,b,id)=>sum(ordersOn(d,b),o=>sum(o.items.filter(i=>i.id===id),i=>i.q));
const start=(d,b,id)=>{const s=S.stock[d+'|'+b];return s&&s[id]!=null?s[id]:null};
const left=(d,b,id)=>{const s=start(d,b,id);return s==null?null:s-sold(d,b,id)};
const item=id=>S.menu.find(m=>m.id===id);
const cartTotal=c=>sum(Object.keys(c),id=>item(+id).p*c[id]);
const canReduce=o=>isAdmin()||o.s==='New'||o.s==='Preparing';
function tableMap(b){const m={};ordersOn(today(),b).forEach(o=>{const x=/^Table (\d+)$/.exec(o.w);if(x&&!o.paid)m[+x[1]]=o});return m}
function autoTable(b){const m=tableMap(b);for(let i=1;i<=S.tables[b];i++)if(!m[i])return i;return null}
const pills=(arr,cur,act)=>'<div class="pills">'+arr.map(a=>'<button class="pill'+(a[0]===cur?' on':'')+'" data-a="'+act+'" data-v="'+a[0]+'">'+esc(a[1])+'</button>').join('')+'</div>';
const kpi=(l,v,c)=>'<div class="kpi"><small>'+l+'</small><b'+(c?' style="color:'+c+'"':'')+'>'+v+'</b></div>';
const viewPills=()=>pills([['all','All branches']].concat(BR.map(b=>[b.k,b.n])),U.view,'view');
const brPills=()=>isAdmin()?pills(BR.map(b=>[b.k,b.n]),U.br,'br'):'<div class="mut" style="margin-bottom:8px">Branch: <b style="color:#241a15">'+esc(BN(U.br))+'</b></div>';

function login(){
 const locked=Date.now()<lockUntil;
 return '<div class="card"><h2>Sign in</h2><div class="hint">First time? Starting PINs: Admin 1 = 1111, Admin 2 = 2222, Staff Kan-anan sa Bay-bay = 3333, Staff Plaza BBQ = 4444. Admins should change them in Settings.</div>'+
 '<select id="acct" style="width:100%;margin-bottom:7px">'+S.users.map(u=>'<option value="'+u.id+'"'+(U.lg===u.id?' selected':'')+'>'+esc(u.name)+'</option>').join('')+'</select>'+
 '<input id="pin" type="password" inputmode="numeric" autocomplete="off" placeholder="PIN" style="width:100%;margin-bottom:3px">'+
 '<div class="err">'+esc(U.msg.lg||(locked?'Too many tries. Wait 30 seconds.':''))+'</div><button class="btn" data-a="login" style="width:100%">Sign in</button></div>';
}
function dash(){
 const d=today(),bs=vBr();
 const sales=sum(bs,b=>salesOn(d,b)),exp=sum(bs,b=>expOn(d,b)),be=sum(bs,b=>S.be[b]),cnt=sum(bs,b=>ordersOn(d,b).length),net=sales-exp;
 const un=bs.reduce((a,b)=>a.concat(unpaidOn(d,b)),[]),unt=sum(un,otot);
 const pct=be>0?Math.round(sales/be*100):0;
 const agg={};bs.forEach(b=>ordersOn(d,b).filter(o=>o.paid).forEach(o=>o.items.forEach(i=>{agg[i.id]=agg[i.id]||{n:i.n,q:0,r:0};agg[i.id].q+=i.q;agg[i.id].r+=i.q*i.p})));
 const top=Object.values(agg).sort((a,b)=>b.r-a.r).slice(0,5),mx=top.length?top[0].r:1;
 const all=sum(BR,b=>salesOn(d,b.k))||1;
 const pm={};bs.forEach(b=>ordersOn(d,b).filter(o=>o.paid).forEach(o=>{pm[o.method]=(pm[o.method]||0)+otot(o)}));
 const defaults=S.users.some(u=>USERS.find(x=>x.id===u.id&&x.pin===u.pin));
 return (defaults?'<div class="hint">Default PINs are still in use. Change them in Settings, under Accounts.</div>':'')+viewPills()+'<div class="g2">'+kpi('Sales today (paid)',php(sales))+kpi('Expenses today',php(exp))+kpi('Net today',php(net),net<0?'var(--loss)':'var(--win)')+kpi('Orders',cnt)+'</div>'+
 '<div class="card" style="background:#fdecc8;border-color:#f0cf8a"><div class="row"><b style="color:#8a5a00">Unpaid open orders</b><b style="color:#8a5a00">'+un.length+' · '+php(unt)+'</b></div></div>'+
 '<div class="card"><div class="row"><b>Break-even progress</b><span class="mut">'+(be>0?pct+'% of '+php(be):'Not set')+'</span></div><div class="bar"><i style="width:'+Math.min(100,pct)+'%;background:'+(sales>=be&&be>0?'var(--win)':'var(--flame)')+'"></i></div><div class="mut" style="margin-top:5px">'+(be<=0?'Set your break-even in the Daily tab.':sales>=be?'Past break-even by '+php(sales-be)+'. Extra sales are profit.':php(be-sales)+' more in sales to break even.')+'</div></div>'+
 '<div class="card"><h2>Branches</h2>'+BR.map(b=>{const s=salesOn(d,b.k);return '<div class="line"><div class="row"><span>'+esc(b.n)+'</span><span class="mut">'+php(s)+' · net '+php(s-expOn(d,b.k))+'</span></div><div class="bar"><i style="width:'+Math.round(s/all*100)+'%;background:'+(b.k==='b1'?'var(--ember)':'var(--flame)')+'"></i></div></div>'}).join('')+'</div>'+
 '<div class="card"><h2>Payments today</h2>'+(Object.keys(pm).length?Object.keys(pm).map(k=>'<div class="row line"><span>'+esc(k)+'</span><b>'+php(pm[k])+'</b></div>').join(''):'<div class="mut">No payments yet today.</div>')+'</div>'+
 '<div class="card"><h2>Top items today</h2>'+(top.length?top.map(t=>'<div class="line"><div class="row"><span>'+esc(t.n)+'</span><span class="mut">'+t.q+' sold · '+php(t.r)+'</span></div><div class="bar"><i style="width:'+Math.round(t.r/mx*100)+'%;background:var(--ember)"></i></div></div>').join(''):'<div class="mut">No paid sales yet today.</div>')+'</div>';
}
function menuTiles(act,br){
 const d=today();
 return '<div class="menu">'+S.menu.filter(m=>U.cat==='All'||m.c===U.cat).map(m=>{const l=m.t?left(d,br,m.id):null;const t=m.t?(l==null?' · enter count':l<=0?' · sold out':' · '+l+' left'):'';return '<button class="tile" data-a="'+act+'" data-v="'+m.id+'"><b>'+esc(m.n)+'</b><span>'+php(m.p)+t+'</span></button>'}).join('')+'</div>';
}
function cartLines(c,dec,inc){
 const ids=Object.keys(c);
 return ids.length?ids.map(id=>{const m=item(+id);return '<div class="row line"><span style="flex:1">'+esc(m.n)+'</span><button class="btn alt qty" data-a="'+dec+'" data-v="'+id+'">-</button><span>'+c[id]+'</span><button class="btn alt qty" data-a="'+inc+'" data-v="'+id+'">+</button><span style="min-width:60px;text-align:right">'+php(m.p*c[id])+'</span></div>'}).join(''):'<div class="mut line">No items yet. Tap a menu item.</div>';
}
function ordCard(o){
 const adm=isAdmin(),nx=FLOW[FLOW.indexOf(o.s)+1],c=SC[o.s],op=U.open===o.id,tot=otot(o);
 const n=sum(o.items,i=>i.q);
 const head='<button class="och" data-a="open" data-v="'+o.id+'" aria-expanded="'+op+'"><div class="row"><b>#'+o.id+' · '+esc(o.w)+'</b><span style="display:flex;gap:5px;align-items:center">'+(o.paid?'<span class="tag" style="background:#e3f3e8;color:#1f8a4c">Paid</span>':'<span class="tag" style="background:'+c[0]+';color:'+c[1]+'">'+o.s+'</span>')+'<i class="ti ti-chevron-'+(op?'up':'down')+'" aria-hidden="true"></i></span></div><div class="mut">'+n+' item'+(n===1?'':'s')+(adm?' · '+php(tot):'')+(o.paid?' · '+esc(o.method):'')+'</div></button>';
 if(!op)return '<div class="oc">'+head+'</div>';
 let b='';
 if(U.pay===o.id){
  b='<div class="pay"><div class="mut">Amount due</div><div style="font-size:28px;font-weight:700">'+php(tot)+'</div>'+pills(METHODS.map(m=>[m,m]),U.method,'method')+
  (U.method==='Cash'?'<input id="cash" type="number" inputmode="decimal" min="0" placeholder="Cash received ₱" style="width:100%;margin-bottom:3px"><div id="chg" class="mut" style="min-height:18px"></div>':'<div class="mut" style="margin-bottom:6px">Confirm once the customer has paid by '+U.method+'.</div>')+
  '<div class="err">'+esc(U.msg.pay||'')+'</div><div class="row"><button class="btn alt" data-a="paycancel" style="flex:1">Back</button><button class="btn" data-a="payconfirm" style="flex:2"><i class="ti ti-check"></i> Confirm payment</button></div></div>';
 } else if(U.add===o.id){
  b='<div style="background:#fdf0e6;border-radius:10px;padding:10px"><b>Add more items</b><div style="height:6px"></div>'+pills(CATS.map(x=>[x,x]),U.cat,'cat')+menuTiles('aadd',o.br)+'<b>Items to add</b>'+cartLines(U.acart,'adec','aadd')+
  '<div class="row" style="margin-top:6px;font-size:16px"><b>Extra to collect</b><b>'+php(cartTotal(U.acart))+'</b></div><div class="err">'+esc(U.msg.apos||'')+'</div><div class="row"><button class="btn alt" data-a="addcancel" style="flex:1">Cancel</button><button class="btn" data-a="addconfirm" style="flex:2"><i class="ti ti-check"></i> Add to order</button></div></div>';
 } else if(U.editq===o.id){
  b=o.items.map((i,ix)=>'<div class="row line"><span style="flex:1">'+esc(i.n)+(i.late?' <span class="mut">(added)</span>':'')+'</span><button class="btn alt qty" data-a="odec" data-v="'+o.id+'.'+ix+'" aria-label="Fewer">-</button><span>'+i.q+'</span><button class="btn alt qty" data-a="oinc" data-v="'+o.id+'.'+ix+'" aria-label="More">+</button><button class="btn alt qty" data-a="orm" data-v="'+o.id+'.'+ix+'" aria-label="Remove item"><i class="ti ti-x"></i></button></div>').join('')+(!canReduce(o)?'<div class="mut" style="margin-top:4px">This order is '+o.s.toLowerCase()+'. Only an admin can reduce or remove items.</div>':'')+'<div class="err">'+esc(U.msg.oerr||'')+'</div><button class="btn sm" data-a="editdone">Done editing</button>';
 } else {
  b=o.items.map(i=>'<div class="row line"><span>'+i.q+' x '+esc(i.n)+(i.late?' <span class="mut">(added)</span>':'')+'</span><span>'+php(i.p*i.q)+'</span></div>').join('')+'<div class="row" style="margin:8px 0;font-size:17px"><b>Total</b><b>'+php(tot)+'</b></div>';
  if(o.paid){b+='<div class="mut">Paid by '+esc(o.method)+(o.method==='Cash'?' · received '+php(o.cash)+' · change '+php(o.cash-tot):'')+'</div>'+(adm?'<div style="margin-top:6px"><button class="btn alt sm" data-a="reopen" data-v="'+o.id+'">Reopen order</button></div>':'')}
  else b+='<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px"><button class="btn alt sm" data-a="addto" data-v="'+o.id+'"><i class="ti ti-plus"></i> Add items</button><button class="btn alt sm" data-a="edit" data-v="'+o.id+'"><i class="ti ti-edit"></i> Edit</button>'+(nx?'<button class="btn alt sm" data-a="status" data-v="'+o.id+'">Mark as '+nx.toLowerCase()+'</button>':'')+(o.s==='New'?'<button class="btn alt sm" data-a="cancel" data-v="'+o.id+'">Cancel order</button>':'')+'</div><button class="btn dark" data-a="pay" data-v="'+o.id+'" style="width:100%"><i class="ti ti-cash"></i> Check out · '+php(tot)+'</button>';
 }
 return '<div class="oc open">'+head+'<div class="ocb">'+b+'</div></div>';
}
function tableGrid(b){
 const tm=tableMap(b),n=S.tables[b];let h='';
 for(let i=1;i<=n;i++){const busy=tm[i],sel=U.table===i&&!busy;
  h+='<button class="tb'+(busy?' busy':sel?' sel':'')+'" data-a="tbl" data-v="'+i+'" aria-label="Table '+i+(busy?', busy':sel?', selected':', free')+'">'+i+'<small>'+(busy?'busy':sel?'selected':'free')+'</small></button>'}
 return '<div class="mut" style="margin-bottom:5px">'+(U.table?'Table <b style="color:#241a15">'+U.table+'</b> is selected automatically. Tap another free table to change it. Tap a busy table to open its order.':'No free table. Tap a busy table to open its order, or choose Takeaway.')+'</div><div class="tbs">'+h+'</div>';
}
function pos(){
 const d=today(),b=U.br,all=ordersOn(d,b).slice().reverse();
 const openL=all.filter(o=>!o.paid),paidL=all.filter(o=>o.paid).slice(0,10);
 const tm0=tableMap(b);if(U.table==null||tm0[U.table])U.table=autoTable(b);
 return brPills()+'<div class="card"><h2>New order</h2><select id="otype" style="width:100%;margin-bottom:8px">'+['Dine-in','Takeaway','Delivery'].map(t=>'<option'+(U.otype===t?' selected':'')+'>'+t+'</option>').join('')+'</select>'+(U.otype==='Dine-in'?tableGrid(b):'')+
 pills(CATS.map(c=>[c,c]),U.cat,'cat')+menuTiles('add',b)+
 '<b>Cart</b>'+cartLines(U.cart,'dec','add')+
 '<div class="row" style="margin-top:8px;font-size:17px"><b>Total to collect</b><b>'+php(cartTotal(U.cart))+'</b></div><div class="err">'+esc(U.msg.pos||'')+'</div>'+
 '<div class="row"><button class="btn alt" data-a="clear" style="flex:1">Clear</button><button class="btn" data-a="place" style="flex:2"><i class="ti ti-check"></i> Place order'+(U.otype==='Dine-in'&&U.table?' · Table '+U.table:'')+'</button></div></div>'+
 '<div class="card"><h2>Open orders · '+esc(BN(b))+' ('+openL.length+')</h2><div class="'+(U.msg.ordok?'ok':'err')+'">'+esc(U.msg.ord||'')+'</div>'+(openL.length?openL.map(ordCard).join(''):'<div class="mut">No open orders.</div>')+'</div>'+
 '<div class="card"><h2>Paid today</h2>'+(paidL.length?paidL.map(ordCard).join(''):'<div class="mut">No paid orders yet.</div>')+'</div>';
}
function daily(){
 const d=today(),b=U.br,adm=isAdmin(),tr=S.menu.filter(m=>m.t),ex=S.exp[d+'|'+b]||[];
 const stockCard='<div class="card"><h2>Today\'s BBQ stick count</h2><div class="mut" style="margin-bottom:6px">'+new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'</div>'+tr.map(m=>{const s=start(d,b,m.id),l=left(d,b,m.id);return '<div class="row line"><span style="flex:1">'+esc(m.n)+'</span><input id="st'+m.id+'" type="number" inputmode="numeric" min="0" step="1" value="'+(s==null?'':s)+'" placeholder="0" style="width:84px"><span class="mut" style="min-width:64px;text-align:right;color:'+(l!=null&&l<=10?'var(--loss)':'')+'">'+(l==null?'':l<=0?'Sold out':l+' left')+'</span></div>'}).join('')+'<div class="'+(U.msg.stok?'ok':'err')+'">'+esc(U.msg.st||'')+'</div><button class="btn" data-a="stock" style="width:100%">Save today\'s count</button></div>';
 if(!adm)return brPills()+stockCard;
 return brPills()+'<div class="card"><h2>Break-even</h2><div class="mut">Daily sales needed to cover costs at '+esc(BN(b))+'</div><div class="row" style="margin-top:6px"><input id="be" type="number" inputmode="numeric" min="0" value="'+S.be[b]+'" style="flex:1"><button class="btn" data-a="be">Save</button></div><div class="'+(U.msg.beok?'ok':'err')+'">'+esc(U.msg.be||'')+'</div></div>'+stockCard+
 '<div class="card"><h2>Daily expenses</h2><div class="row" style="margin-bottom:6px"><select id="ecat" style="flex:1">'+['Ingredients','Charcoal or gas','Staff pay','Rent','Utilities','Other'].map(c=>'<option>'+c+'</option>').join('')+'</select><input id="eamt" type="number" inputmode="decimal" min="0" placeholder="Amount ₱" style="flex:1"></div><div class="row"><input id="enote" placeholder="Note" style="flex:1"><button class="btn" data-a="exp">Add</button></div><div class="err">'+esc(U.msg.ex||'')+'</div>'+
 (ex.length?ex.map(e=>'<div class="row line"><div><div>'+esc(e.cat)+'</div><div class="mut">'+esc(e.note||'')+'</div></div><div class="row"><b>'+php(e.amt)+'</b><button class="btn alt qty" data-a="delexp" data-v="'+e.id+'" aria-label="Delete expense"><i class="ti ti-x"></i></button></div></div>').join(''):'<div class="mut">No expenses entered today.</div>')+'<div class="row" style="margin-top:6px"><b>Total expenses</b><b>'+php(expOn(d,b))+'</b></div></div>';
}
function cal(){
 const y=U.my,m=U.mm,bs=vBr(),t=today(),n=new Date(y,m+1,0).getDate(),off=new Date(y,m,1).getDay();
 const D={};let tot=0,w=0,l=0,hi=0,lo=0;
 for(let d=1;d<=n;d++){const key=dk(new Date(y,m,d)),s=sum(bs,b=>salesOn(key,b)),e=sum(bs,b=>expOn(key,b)),be=sum(bs,b=>S.be[b]);
  const x=D[d]={key,s,e,be,has:s>0||e>0,fut:key>t,td:key===t};
  if(x.has&&!x.fut){tot+=s;if(!x.td){if(s>=be)w++;else l++;if(!hi||s>D[hi].s)hi=d;if(!lo||s<D[lo].s)lo=d}}}
 let h='';for(let i=0;i<off;i++)h+='<div></div>';
 for(let d=1;d<=n;d++){const x=D[d],c=(!x.has||x.fut)?'none':x.td?'':x.s>=x.be?'win':'loss';
  const mk=d===hi?'<i class="ti ti-trending-up"></i>':d===lo?'<i class="ti ti-trending-down"></i>':'';
  h+='<button class="day '+c+(x.key===U.sel?' sel':'')+'" data-a="sel" data-v="'+x.key+'"><span class="row"><span>'+d+'</span>'+mk+'</span><b>'+(x.has&&!x.fut?'₱'+(x.s/1000).toFixed(1)+'k':'')+'</b></button>'}
 const sx=Object.values(D).find(x=>x.key===U.sel),nm=d=>new Date(y,m,d).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'});
 let det='<div class="mut">Tap a day to see its details.</div>';
 if(sx&&sx.has&&!sx.fut){const st=sx.td?'In progress':sx.s>=sx.be?'Win':'Loss',col=sx.td?'var(--mut)':sx.s>=sx.be?'var(--win)':'var(--loss)';
  det='<div class="row"><b>'+new Date(sx.key+'T00:00').toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})+'</b><b style="color:'+col+'">'+st+'</b></div>'+[['Sales (paid)',sx.s],['Break-even',sx.be],['Expenses',sx.e],['Net (sales minus expenses)',sx.s-sx.e]].map(r=>'<div class="row"><span class="mut">'+r[0]+'</span><span>'+php(r[1])+'</span></div>').join('')+(sx.td?'':'<div style="color:'+col+';margin-top:5px">'+(sx.s>=sx.be?php(sx.s-sx.be)+' above break-even':php(sx.be-sx.s)+' short of break-even')+'</div>')}
 const isNow=y===nw.getFullYear()&&m===nw.getMonth();
 return viewPills()+'<div class="row" style="margin-bottom:6px"><button class="btn alt qty" data-a="mprev" aria-label="Previous month"><i class="ti ti-chevron-left"></i></button><h2 style="margin:0">'+new Date(y,m,1).toLocaleDateString(undefined,{month:'long',year:'numeric'})+'</h2><button class="btn alt qty" data-a="mnext" aria-label="Next month" style="visibility:'+(isNow?'hidden':'visible')+'"><i class="ti ti-chevron-right"></i></button></div>'+
 '<div class="cal" style="margin-bottom:3px">'+['S','M','T','W','T','F','S'].map(x=>'<div class="dow">'+x+'</div>').join('')+'</div><div class="cal" style="margin-bottom:8px">'+h+'</div>'+
 '<div class="mut" style="margin-bottom:10px">Green = reached break-even · Red = below · arrows mark the highest and lowest days</div>'+
 '<div class="g2">'+kpi('Month sales',php(tot))+kpi('Win / loss days',w+' / '+l)+kpi('Highest day',hi?nm(hi)+' · '+php(D[hi].s):'No data')+kpi('Lowest day',lo?nm(lo)+' · '+php(D[lo].s):'No data')+'</div><div class="card">'+det+'</div>';
}
function settings(){
 return '<div class="card"><h2>Tables</h2><div class="mut" style="margin-bottom:6px">How many tables each branch has.</div>'+BR.map(b=>'<div class="row line"><span style="flex:1">'+esc(b.n)+'</span><input id="tc'+b.k+'" type="number" inputmode="numeric" min="1" max="60" value="'+S.tables[b.k]+'" style="width:80px"></div>').join('')+'<div class="'+(U.msg.tcok?'ok':'err')+'">'+esc(U.msg.tc||'')+'</div><button class="btn" data-a="tables" style="width:100%">Save tables</button></div>'+
 '<div class="card"><h2>Accounts</h2><div class="mut" style="margin-bottom:6px">Admins see everything. Staff only take orders and count sticks for their branch.</div>'+
 S.users.map(u=>'<div class="line"><div class="mut">'+(u.role==='admin'?'Admin':'Staff · '+esc(BN(u.br)))+'</div><div class="row"><input id="un'+u.id+'" value="'+esc(u.name)+'" style="flex:1"><input id="up'+u.id+'" type="password" inputmode="numeric" placeholder="New PIN" style="width:92px" autocomplete="off"></div></div>').join('')+
 '<div class="'+(U.msg.acok?'ok':'err')+'">'+esc(U.msg.ac||'Leave the PIN blank to keep the current one. PINs are 4 to 6 digits.')+'</div><button class="btn" data-a="accts" style="width:100%">Save accounts</button></div>'+
 '<div class="card"><h2>Menu prices (₱)</h2>'+S.menu.map(m=>'<div class="row line"><span style="flex:1">'+esc(m.n)+'</span><input id="pr'+m.id+'" type="number" inputmode="decimal" min="0" value="'+m.p+'" style="width:90px"></div>').join('')+'<div class="'+(U.msg.prok?'ok':'err')+'">'+esc(U.msg.pr||'')+'</div><button class="btn" data-a="prices" style="width:100%">Save prices</button></div>'+
 '<div class="card"><h2>Data</h2><div class="mut" style="margin-bottom:8px">Everything is saved online and shared by all devices. Sample data fills the last 35 days so you can try the calendar. Remove it before real use.</div><div style="display:flex;flex-direction:column;gap:8px"><button class="btn alt" data-a="sample">Load sample data</button><button class="btn alt" data-a="clrsample">Remove sample data</button><button class="btn alt" data-a="reset" style="color:var(--loss)">Erase all data</button></div></div>';
}
const TABS=[['dash','Dashboard','ti-layout-dashboard',dash,1],['pos','Orders','ti-receipt',pos,0],['daily','Daily','ti-clipboard-list',daily,0],['cal','Calendar','ti-calendar',cal,1],['set','Settings','ti-settings',settings,1]];
function render(){
 const u=CU();
 if(!u){$('hu').innerHTML='';$('nav').style.display='none';$('app').innerHTML=login();return}
 $('hu').innerHTML=esc(u.name)+'<br><button data-a="logout">Log out</button>';
 const allowed=TABS.filter(t=>isAdmin()||!t[4]);
 if(!allowed.some(t=>t[0]===U.tab))U.tab=allowed[0][0];
 $('nav').style.display='flex';
 $('nav').innerHTML=allowed.map(t=>'<button class="'+(U.tab===t[0]?'on':'')+'" data-a="tab" data-v="'+t[0]+'"><i class="ti '+t[2]+'"></i>'+t[1]+'</button>').join('');
 $('app').innerHTML=TABS.find(t=>t[0]===U.tab)[3]();
}
function tryAdd(c,id,br,key){
 const m=item(id),d=today(),q=(c[id]||0)+1;
 if(m.t){const l=left(d,br,id);if(l==null){U.msg[key]='Enter today\'s '+m.n+' count in the Daily tab first.';return}if(q>l){U.msg[key]=l<=0?m.n+' is sold out.':'Only '+l+' '+m.n+' left.';return}}
 c[id]=q;U.msg[key]='';
}
function sample(){
 const t=new Date(),pm=['Cash','Cash','GCash','Card'];
 for(let i=1;i<=35;i++){const dt=new Date(t.getFullYear(),t.getMonth(),t.getDate()-i),key=dk(dt),dow=dt.getDay(),f=(dow===5||dow===6||dow===0)?1.3:1;
  BR.forEach(b=>{const target=(b.k==='b1'?13500:9000)*f*(0.72+0.55*Math.random());let acc=0;
   while(acc<target){const items=[],c=1+Math.floor(Math.random()*4);for(let j=0;j<c;j++){const mi=S.menu[Math.floor(Math.random()*S.menu.length)];items.push({id:mi.id,n:mi.n,p:mi.p,q:mi.t?2+Math.floor(Math.random()*5):1+Math.floor(Math.random()*2)})}
    const tt=sum(items,x=>x.p*x.q);acc+=tt;S.orders.push({id:-(++S.sseq),d:key,br:b.k,w:'Dine-in',items,s:'Served',paid:true,method:pm[Math.floor(Math.random()*4)],cash:tt,sample:1})}
   S.exp[key+'|'+b.k]=[{id:-(++S.sseq),cat:'Ingredients',amt:Math.round(acc*0.32/10)*10,note:'Sample',sample:1}]})}
}
const ADMIN_ONLY=['view','be','exp','delexp','prices','accts','tables','reopen','sample','clrsample','reset','mprev','mnext','sel'];
function act(a,v){
 const d=today(),b=U.br;U.msg={};
 if(a==='login'){
  if(Date.now()<lockUntil){render();return}
  const u=S.users.find(x=>x.id===$('acct').value),pin=$('pin').value.trim();
  U.lg=$('acct').value;
  if(u&&pin===u.pin){fails=0;U.user=u.id;sessionStorage.setItem('penobree.user',u.id);U.tab=u.role==='admin'?'dash':'pos';if(u.role==='staff')U.br=u.br;U.table=null}
  else{fails++;U.msg.lg='Wrong PIN. Try again.';if(fails>=5){lockUntil=Date.now()+30000;fails=0;U.msg.lg='Too many tries. Wait 30 seconds.'}}
  render();return}
 if(!CU()){render();return}
 if(a==='logout'){U.user=null;sessionStorage.removeItem('penobree.user');U.cart={};U.acart={};U.add=U.editq=U.pay=null;render();return}
 if(!isAdmin()&&ADMIN_ONLY.includes(a))return;
 if(!isAdmin()&&a==='tab'&&!['pos','daily'].includes(v))return;
 const own=id=>S.orders.find(x=>x.id===id&&(isAdmin()||x.br===CU().br));
 const locked=o=>{if(o&&o.paid){U.msg.ord='Order #'+o.id+' is paid and locked. An admin can reopen it.';return true}return false};
 const sub=()=>{U.add=U.editq=U.pay=null;U.acart={}};
 if(a==='tab'){U.tab=v;sub();U.cart={};U.table=null}
 else if(a==='view')U.view=v;
 else if(a==='br'){U.br=v;U.cart={};sub();U.open=null;U.table=null}
 else if(a==='cat')U.cat=v;
 else if(a==='tbl'){const n=+v,o=tableMap(b)[n];if(o){U.open=o.id;sub();U.msg.pos='Table '+n+' is busy. Its order #'+o.id+' is open below.'}else U.table=n}
 else if(a==='add')tryAdd(U.cart,+v,b,'pos');
 else if(a==='dec'){U.cart[v]--;if(U.cart[v]<=0)delete U.cart[v]}
 else if(a==='clear')U.cart={};
 else if(a==='place'){
  const ids=Object.keys(U.cart);
  if(!ids.length)U.msg.pos='Add at least one item first.';
  else if(U.otype==='Dine-in'&&!U.table)U.msg.pos='No free table. Tap a busy table to open its order, or choose Takeaway.';
  else{const items=ids.map(id=>({id:+id,n:item(+id).n,p:item(+id).p,q:U.cart[id]}));
   const o={id:takeId(),d,br:b,w:U.otype==='Dine-in'?'Table '+U.table:U.otype,items,s:'New'};S.orders.push(o);
   U.cart={};U.table=null;sub();U.open=o.id;U.msg.ord='Order #'+o.id+' placed.';U.msg.ordok=1}}
 else if(a==='open'){const id=+v;U.open=U.open===id?null:id;sub()}
 else if(a==='addto'){const o=own(+v);if(o&&!locked(o)){U.add=o.id;U.editq=U.pay=null;U.acart={}}}
 else if(a==='aadd'){const o=own(U.add);if(o)tryAdd(U.acart,+v,o.br,'apos')}
 else if(a==='adec'){U.acart[v]--;if(U.acart[v]<=0)delete U.acart[v]}
 else if(a==='addcancel'){U.add=null;U.acart={}}
 else if(a==='addconfirm'){
  const o=own(U.add),ids=Object.keys(U.acart);
  if(!o||locked(o))sub();
  else if(!ids.length)U.msg.apos='Add at least one item first.';
  else{ids.forEach(id=>{const m=item(+id),ex=o.items.find(i=>i.id===+id&&i.late);if(ex)ex.q+=U.acart[id];else o.items.push({id:+id,n:m.n,p:m.p,q:U.acart[id],late:true})});
   U.msg.ord='Items added to #'+o.id+'.';U.msg.ordok=1;U.add=null;U.acart={}}}
 else if(a==='edit'){const o=own(+v);if(o&&!locked(o)){U.editq=o.id;U.add=U.pay=null}}
 else if(a==='editdone')U.editq=null;
 else if(a==='oinc'||a==='odec'||a==='orm'){
  const [oid,ix]=v.split('.').map(Number),o=own(oid),it=o&&o.items[ix];
  if(it&&!locked(o)){
   if(a==='oinc'){const m=item(it.id);if(m.t){const l=left(d,o.br,it.id);if(l!=null&&l<=0){U.msg.oerr='No more '+m.n+' left.';render();return}}it.q++}
   else if(!canReduce(o))U.msg.oerr='Only an admin can reduce or remove items on a '+o.s.toLowerCase()+' order.';
   else if(a==='odec'){if(it.q>1)it.q--;else U.msg.oerr='Use the x button to remove an item.'}
   else{if(o.items.length>1)o.items.splice(ix,1);else U.msg.oerr='An order needs at least one item. Cancel the order instead.'}}}
 else if(a==='status'){const o=own(+v);if(o&&!locked(o))o.s=FLOW[FLOW.indexOf(o.s)+1]}
 else if(a==='cancel'){const o=own(+v);if(o&&!locked(o)&&o.s==='New'){S.orders=S.orders.filter(x=>x!==o);U.open=null;sub();U.table=null}}
 else if(a==='pay'){const o=own(+v);if(o&&!locked(o)){U.pay=o.id;U.add=U.editq=null;U.method='Cash'}}
 else if(a==='method')U.method=v;
 else if(a==='paycancel')U.pay=null;
 else if(a==='payconfirm'){
  const o=own(U.pay);
  if(o&&!o.paid){const tot=otot(o);
   if(U.method==='Cash'){const x=$('cash').value.trim();if(x===''||isNaN(+x)||+x<tot){U.msg.pay='Cash received must be at least '+php(tot)+'.';render();return}o.cash=+x}else o.cash=tot;
   o.paid=true;o.method=U.method;U.pay=null;U.table=null;
   U.msg.ord='Order #'+o.id+' paid by '+o.method+(o.method==='Cash'?' · change '+php(o.cash-tot):'')+'.'+(/^Table/.test(o.w)?' '+o.w+' is free.':'');U.msg.ordok=1}}
 else if(a==='reopen'){const o=S.orders.find(x=>x.id===+v);if(o){o.paid=false;delete o.method;delete o.cash;U.table=null}}
 else if(a==='be'){const x=$('be').value.trim();if(x===''||isNaN(+x)||+x<0)U.msg.be='Enter a break-even amount of 0 or more.';else{S.be[b]=+x;U.msg.be='Saved for '+BN(b)+'.';U.msg.beok=1}}
 else if(a==='stock'){const vals={};let bad=false;S.menu.filter(m=>m.t).forEach(m=>{const x=$('st'+m.id).value.trim();if(!/^\d+$/.test(x))bad=true;vals[m.id]=+x});
  if(bad)U.msg.st='Enter a whole number of sticks for every item (0 or more).';else{S.stock[d+'|'+b]=vals;U.msg.st='Count saved for '+BN(b)+'.';U.msg.stok=1}}
 else if(a==='exp'){const x=$('eamt').value.trim();if(x===''||isNaN(+x)||+x<=0)U.msg.ex='Enter an amount greater than 0.';else{const k=d+'|'+b;(S.exp[k]=S.exp[k]||[]).push({id:takeId(),cat:$('ecat').value,amt:+x,note:$('enote').value.trim()})}}
 else if(a==='delexp'){const k=d+'|'+b;S.exp[k]=(S.exp[k]||[]).filter(e=>e.id!==+v);if(!S.exp[k].length)delete S.exp[k]}
 else if(a==='mprev'){U.mm--;if(U.mm<0){U.mm=11;U.my--}}
 else if(a==='mnext'){U.mm++;if(U.mm>11){U.mm=0;U.my++}}
 else if(a==='sel')U.sel=v;
 else if(a==='tables'){const vals={};let bad=false;BR.forEach(x=>{const n=$('tc'+x.k).value.trim();if(!/^\d+$/.test(n)||+n<1||+n>60)bad=true;vals[x.k]=+n});
  if(bad)U.msg.tc='Enter a whole number of tables from 1 to 60 for each branch.';else{S.tables=vals;U.table=null;U.msg.tc='Tables saved.';U.msg.tcok=1}}
 else if(a==='accts'){let bad='';const upd=[];
  S.users.forEach(u=>{const nme=$('un'+u.id).value.trim(),pn=$('up'+u.id).value.trim();
   if(!nme)bad='Every account needs a name.';else if(pn&&!/^\d{4,6}$/.test(pn))bad='PINs must be 4 to 6 digits.';else upd.push([u,nme,pn])});
  if(!bad){const pins=S.users.map(u=>{const x=upd.find(r=>r[0]===u);return x&&x[2]?x[2]:u.pin});
   if(new Set(pins).size<pins.length)bad='Each account needs a different PIN.'}
  if(bad)U.msg.ac=bad;else{upd.forEach(r=>{r[0].name=r[1];if(r[2])r[0].pin=r[2]});U.msg.ac='Accounts saved.';U.msg.acok=1}}
 else if(a==='prices'){let bad=false;S.menu.forEach(m=>{const x=$('pr'+m.id).value.trim();if(x===''||isNaN(+x)||+x<0)bad=true});
  if(bad)U.msg.pr='Enter a price of 0 or more for every item.';else{S.menu.forEach(m=>{m.p=+$('pr'+m.id).value});U.msg.pr='Prices saved. They apply to new orders only.';U.msg.prok=1}}
 else if(a==='sample')sample();
 else if(a==='clrsample'){S.orders=S.orders.filter(o=>!o.sample);Object.keys(S.exp).forEach(k=>{S.exp[k]=S.exp[k].filter(e=>!e.sample);if(!S.exp[k].length)delete S.exp[k]})}
 else if(a==='reset'){if(confirm('Erase all orders, expenses, counts, and accounts for ALL devices?')){S=fresh();U.user=null;sessionStorage.removeItem('penobree.user')}}
 save();render();
}
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(t)act(t.dataset.a,t.dataset.v)});
document.addEventListener('change',e=>{if(e.target.id==='otype'){U.otype=e.target.value;render()}if(e.target.id==='acct')U.lg=e.target.value});
document.addEventListener('input',e=>{if(e.target.id==='cash'){const o=S.orders.find(x=>x.id===U.pay),c=$('chg');if(!o||!c)return;const v=+e.target.value,t=otot(o);c.textContent=e.target.value===''?'':v>=t?'Change: '+php(v-t):'Short by '+php(t-v)}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='pin')act('login')});

async function boot(){
 try{await pull()}catch(e){$('app').innerHTML='<div class="card">Cannot reach the server: '+esc(e.message||e)+'<br><br>Check the Supabase URL and key in app.js, and that the SQL setup was run.</div>';return}
 const u=CU();
 if(u){U.tab=u.role==='admin'?'dash':'pos';if(u.role==='staff')U.br=u.br}else U.user=null;
 live();await refill();render();
}
boot();
