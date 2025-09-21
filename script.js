
const $ = sel => document.querySelector(sel);
const els = {
  umur: $("#umur"), jk: $("#jk"), tinggi: $("#tinggi"), berat: $("#berat"), aktivitas: $("#aktivitas"),
  btnHitung: $("#btnHitung"), btnResetData: $("#btnResetData"),
  hasilIMT: $("#hasilIMT"), imtOut: $("#imtOut"), statusOut: $("#statusOut"), tdeeOut: $("#tdeeOut"), catatanOut: $("#catatanOut"),
  grafikSection: $("#grafikSection"), legend: $("#legend"),
  canvas: $("#growthCanvas"), ctx: $("#growthCanvas").getContext("2d"),
  foodSel: $("#food"), gram: $("#gram"), btnAdd: $("#btnAdd"),
  foodBody: $("#foodBody"), tGram: $("#tGram"), tKcal: $("#tKcal"), tPro: $("#tPro"), tFat: $("#tFat"), tCho: $("#tCho"), tC: $("#tC"), tCa: $("#tCa"), tFe: $("#tFe"),
  kaloriNow: $("#kaloriNow"), proteinNow: $("#proteinNow"), fatNow: $("#fatNow"), choNow: $("#choNow"),
  kaloriNeed: $("#kaloriNeed"), proteinNeed: $("#proteinNeed"), fatNeed: $("#fatNeed"), choNeed: $("#choNeed"),
  pKcal: $("#pKcal"), pPro: $("#pPro"), pFat: $("#pFat"), pCho: $("#pCho"),
  btnExport: $("#btnExport"), btnResetFood: $("#btnResetFood")
};


function bmi(kg, cm){ const m = cm/100; if(m<=0) throw new Error("Tinggi tidak valid"); return kg/(m*m); }
function statusDewasa(b){
  if (b < 18.5) return "Kurus";
  if (b < 25) return "Normal";
  if (b < 30) return "Gemuk";
  return "Obesitas";
}
function mifflin(kg, cm, age, sex){
  // Mifflin-St Jeor BMR
  return 10*kg + 6.25*cm - 5*age + (sex==="L" ? 5 : -161);
}
function tdee(kg, cm, age, sex, act){ return Math.round(mifflin(kg, cm, age, sex) * act); }

const ANCHORS = {
  5:  [13.5, 17.0, 19.0],  
  10: [14.5, 19.0, 22.0],
  15: [17.0, 22.0, 25.0],
  18: [18.0, 24.0, 28.0]
};
function interp(x,x0,y0,x1,y1){ if(x1===x0) return y0; return y0 + (x-x0)*(y1-y0)/(x1-x0); }
function ambangAnak(age){
  const a = Math.max(5, Math.min(18, age));
  const keys = Object.keys(ANCHORS).map(Number).sort((a,b)=>a-b);
  const lo = Math.max(...keys.filter(k=>k<=a));
  const hi = Math.min(...keys.filter(k=>k>=a));
  if (lo===hi){ const [t,n,o] = ANCHORS[lo]; return {thin:t, normal:n, over:o}; }
  const [t0,n0,o0]=ANCHORS[lo], [t1,n1,o1]=ANCHORS[hi];
  return { thin:interp(a,lo,t0,hi,t1), normal:interp(a,lo,n0,hi,n1), over:interp(a,lo,o0,hi,o1) };
}
function statusAnak(b, age){
  const {thin, normal, over} = ambangAnak(age);
  if (b < thin) return "Kurus";
  if (b <= normal) return "Normal";
  if (b <= over) return "Gemuk";
  return "Obesitas";
}


const AGE_MIN=5, AGE_MAX=18, BMI_MIN=10, BMI_MAX=33;
const Z_KURUS="rgba(90,166,255,.28)", Z_NORMAL="rgba(53,199,89,.28)", Z_GEMUK="rgba(255,204,0,.28)", Z_OBES="rgba(255,69,58,.28)";
const AXIS="rgba(255,255,255,.78)", GRID="rgba(255,255,255,.15)", CURVE="rgba(255,255,255,.9)";
const PAD={left:56,right:18,top:18,bottom:40};
function xToPx(a){ const w=els.canvas.width-PAD.left-PAD.right; return PAD.left + (a-AGE_MIN)/(AGE_MAX-AGE_MIN)*w; }
function yToPx(b){ const h=els.canvas.height-PAD.top-PAD.bottom; return PAD.top + (1-(b-BMI_MIN)/(BMI_MAX-BMI_MIN))*h; }
function clearChart(){ els.ctx.clearRect(0,0,els.canvas.width,els.canvas.height); els.ctx.fillStyle="rgba(255,255,255,.03)"; els.ctx.fillRect(0,0,els.canvas.width,els.canvas.height); }
function axes(){
  const ctx=els.ctx; ctx.strokeStyle=GRID; ctx.lineWidth=1; ctx.setLineDash([4,6]); ctx.beginPath();
  for(let b=Math.ceil(BMI_MIN/2)*2; b<=BMI_MAX; b+=2){ const y=yToPx(b); ctx.moveTo(PAD.left,y); ctx.lineTo(els.canvas.width-PAD.right,y); }
  ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle=AXIS; ctx.lineWidth=1.6; ctx.beginPath();
  ctx.moveTo(PAD.left,yToPx(BMI_MIN)); ctx.lineTo(els.canvas.width-PAD.right,yToPx(BMI_MIN));
  ctx.moveTo(PAD.left,yToPx(BMI_MIN)); ctx.lineTo(PAD.left,PAD.top);
  ctx.stroke();
  ctx.fillStyle=AXIS; ctx.font="12px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto"; ctx.textAlign="center";
  for(let a=AGE_MIN;a<=AGE_MAX;a++){ const x=xToPx(a); ctx.beginPath(); ctx.moveTo(x,yToPx(BMI_MIN)); ctx.lineTo(x,yToPx(BMI_MIN)+6); ctx.strokeStyle=AXIS; ctx.lineWidth=1; ctx.stroke(); ctx.fillText(String(a),x,yToPx(BMI_MIN)+20); }
  ctx.textAlign="right"; ctx.textBaseline="middle";
  for(let b=Math.ceil(BMI_MIN/2)*2; b<=BMI_MAX; b+=2){ const y=yToPx(b); ctx.beginPath(); ctx.moveTo(PAD.left-6,y); ctx.lineTo(PAD.left,y); ctx.stroke(); ctx.fillText(String(b),PAD.left-10,y); }
  ctx.textAlign="center"; ctx.textBaseline="alphabetic";
  ctx.fillText("Usia (tahun)", (PAD.left+(els.canvas.width-PAD.right))/2, els.canvas.height-10);
  ctx.save(); ctx.translate(16, (PAD.top+(els.canvas.height-PAD.bottom))/2); ctx.rotate(-Math.PI/2); ctx.textAlign="center"; ctx.textBaseline="top"; ctx.fillText("BMI (kg/m²)",0,0); ctx.restore();
}
function sample(step=0.1){
  const xs=[], thin=[], normal=[], over=[];
  for(let a=AGE_MIN; a<=AGE_MAX+1e-6; a+=step){
    const amb=ambangAnak(a); xs.push(a); thin.push(amb.thin); normal.push(amb.normal); over.push(amb.over);
  } return {xs,thin,normal,over};
}
function fillBand(xs, lo, hi, color){
  const ctx=els.ctx; ctx.beginPath();
  for(let i=0;i<xs.length;i++){ const x=xToPx(xs[i]), y=yToPx(hi[i]); if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); }
  for(let i=xs.length-1;i>=0;i--){ const x=xToPx(xs[i]), y=yToPx(lo[i]); ctx.lineTo(x,y); }
  ctx.closePath(); ctx.fillStyle=color; ctx.fill();
}
function drawCurve(xs, arr, dash=false){
  const ctx=els.ctx; ctx.beginPath();
  for(let i=0;i<xs.length;i++){ const x=xToPx(xs[i]), y=yToPx(arr[i]); if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); }
  ctx.lineWidth=1.8; ctx.strokeStyle=CURVE; if(dash) ctx.setLineDash([6,4]); ctx.stroke(); ctx.setLineDash([]);
}
function point(age,b){
  const ctx=els.ctx, x=xToPx(age), y=yToPx(b);
  ctx.beginPath(); ctx.arc(x,y,6,0,Math.PI*2); ctx.fillStyle="#fff"; ctx.fill(); ctx.lineWidth=2; ctx.strokeStyle="#000"; ctx.stroke();
  const label=`Usia ${age.toFixed(1)} th, BMI ${b.toFixed(1)}`;
  const pad=6; ctx.font="12px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto";
  const w=ctx.measureText(label).width; const bx=Math.min(x+10, els.canvas.width-PAD.right-w-pad*2); const by=Math.max(y-26, PAD.top+6);
  ctx.fillStyle="rgba(0,0,0,.35)"; ctx.fillRect(bx+2,by+2,w+pad*2,22);
  ctx.fillStyle="rgba(255,255,255,.1)"; ctx.fillRect(bx,by,w+pad*2,22);
  ctx.strokeStyle="rgba(255,255,255,.25)"; ctx.lineWidth=1; ctx.strokeRect(bx,by,w+pad*2,22);
  ctx.fillStyle="#fff"; ctx.textAlign="left"; ctx.textBaseline="middle"; ctx.fillText(label,bx+pad,by+11);
}
function legend(){
  els.legend.innerHTML="";
  const items=[["Kurus",Z_KURUS],["Normal",Z_NORMAL],["Gemuk",Z_GEMUK],["Obesitas",Z_OBES]];
  for(const [name,color] of items){
    const chip=document.createElement("div"); chip.className="chip";
    const sw=document.createElement("div"); sw.className="sw"; sw.style.background=color;
    const sp=document.createElement("span"); sp.textContent=name;
    chip.appendChild(sw); chip.appendChild(sp); els.legend.appendChild(chip);
  }
}
function renderGrowth(age,b){
  clearChart(); axes();
  const {xs,thin,normal,over}=sample(.1);
  fillBand(xs, xs.map(()=>BMI_MIN), thin, Z_KURUS);
  fillBand(xs, thin, normal, Z_NORMAL);
  fillBand(xs, normal, over, Z_GEMUK);
  fillBand(xs, over, xs.map(()=>BMI_MAX), Z_OBES);
  drawCurve(xs,thin,true); drawCurve(xs,normal,true); drawCurve(xs,over,true);
  point(age,b); legend();
}


const FOOD_DB = {
  "Nasi putih":        { kcal: 180, pro: 3.0,  fat: 0.3,  cho: 39.8, c: 0.0,  ca: 10,  fe: 0.2 }, 
  "Nasi goreng":       { kcal: 168, pro: 6.3,  fat: 6.2,  cho: 21.1, c: 0.7,  ca: 15,  fe: 0.5 }, 
  "Ayam goreng":       { kcal: 260, pro: 21.9, fat: 14.6, cho: 10.8, c: 0.0,  ca: 15,  fe: 1.0 }, 
  "Dada ayam rebus":   { kcal: 195, pro: 29.6, fat: 7.7,  cho: 0.0,  c: 0.0,  ca: 12,  fe: 1.0 },
  "Telur ayam":        { kcal: 155, pro: 13.0, fat: 11.0, cho: 1.1,  c: 0.0,  ca: 50,  fe: 1.2 },
  "Tempe":             { kcal: 193, pro: 20.8, fat: 11.0, cho: 9.0,  c: 0.0,  ca: 155, fe: 2.7 },
  "Tahu":              { kcal: 76,  pro: 8.0,  fat: 4.8,  cho: 1.9,  c: 0.0,  ca: 223, fe: 1.6 },
  "Ikan kembung":      { kcal: 167, pro: 19.0, fat: 10.0, cho: 0.0,  c: 0.0,  ca: 12,  fe: 1.0 },
  "Daging sapi":       { kcal: 250, pro: 26.0, fat: 17.0, cho: 0.0,  c: 0.0,  ca: 18,  fe: 2.6 },
  "Roti tawar":        { kcal: 250, pro: 9.0,  fat: 3.2,  cho: 49.0, c: 0.0,  ca: 100, fe: 3.6 },
  "Mie instan matang": { kcal: 190, pro: 4.5,  fat: 7.0,  cho: 28.0, c: 0.0,  ca: 10,  fe: 1.2 },
  "Pisang":            { kcal: 89,  pro: 1.1,  fat: 0.3,  cho: 23.0, c: 8.7,  ca: 5,   fe: 0.3 },
  "Apel":              { kcal: 52,  pro: 0.3,  fat: 0.2,  cho: 14.0, c: 4.6,  ca: 6,   fe: 0.1 },
  "Jeruk":             { kcal: 47,  pro: 0.9,  fat: 0.1,  cho: 12.0, c: 53.0, ca: 40,  fe: 0.1 },
  "Brokoli":           { kcal: 34,  pro: 2.8,  fat: 0.4,  cho: 7.0,  c: 89.0, ca: 47,  fe: 0.7 },
  "Bayam":             { kcal: 23,  pro: 2.9,  fat: 0.4,  cho: 3.6,  c: 28.0, ca: 99,  fe: 2.7 },
  "Wortel":            { kcal: 41,  pro: 0.9,  fat: 0.2,  cho: 10.0, c: 5.9,  ca: 33,  fe: 0.3 },
  "Susu cair":         { kcal: 61,  pro: 3.2,  fat: 3.3,  cho: 4.8,  c: 0.0,  ca: 120, fe: 0.0 },
  "Yogurt plain":      { kcal: 59,  pro: 10.0, fat: 0.4,  cho: 3.6,  c: 1.5,  ca: 110, fe: 0.1 },
  "Minyak goreng":     { kcal: 884, pro: 0.0,  fat: 100.0,cho: 0.0,  c: 0.0,  ca: 0,   fe: 0.0 },
  "Rendang":           { kcal: 230, pro: 15.0, fat: 17.0, cho: 3.0,  c: 2.0,  ca: 20,  fe: 2.0 },
  "Soto ayam":         { kcal: 90,  pro: 7.0,  fat: 5.0,  cho: 5.0,  c: 2.0,  ca: 20,  fe: 0.7 }
};

function populateFood(){
  const s = els.foodSel;
  s.innerHTML="";
  Object.keys(FOOD_DB).sort().forEach(n=>{
    const opt=document.createElement("option");
    opt.value=n; opt.textContent=n; s.appendChild(opt);
  });
}
populateFood();


const KEY_PROFILE="gizi_profile_v1", KEY_FOOD="gizi_food_v1";
function saveProfile(){ const p={u:+els.umur.value||0, s:els.jk.value||"", t:+els.tinggi.value||0, b:+els.berat.value||0, a:+els.aktivitas.value||1.55}; localStorage.setItem(KEY_PROFILE, JSON.stringify(p)); }
function loadProfile(){ try{ const p=JSON.parse(localStorage.getItem(KEY_PROFILE)||"{}"); els.umur.value=p.u||""; els.jk.value=p.s||""; els.tinggi.value=p.t||""; els.berat.value=p.b||""; els.aktivitas.value=p.a||1.55; }catch{} }
function saveFoods(items){ localStorage.setItem(KEY_FOOD, JSON.stringify(items)); }
function loadFoods(){ try{ return JSON.parse(localStorage.getItem(KEY_FOOD)||"[]"); }catch{ return []; } }
loadProfile();


let foods = loadFoods();
function renderFoods(){
  els.foodBody.innerHTML="";
  let sum={g:0,k:0,p:0,f:0,c:0, vc:0, ca:0, fe:0};
  foods.forEach((it,idx)=>{
    const row=document.createElement("tr");
    const per=FOOD_DB[it.name]; const mul=it.g/100;
    const kcal=(per.kcal*mul), pro=(per.pro*mul), fat=(per.fat*mul), cho=(per.cho*mul), vc=(per.c*mul), ca=(per.ca*mul), fe=(per.fe*mul);
    sum.g+=it.g; sum.k+=kcal; sum.p+=pro; sum.f+=fat; sum.c+=cho; sum.vc+=vc; sum.ca+=ca; sum.fe+=fe;
    row.innerHTML=`
      <td>${it.name}</td>
      <td class="right">${it.g}</td>
      <td class="right">${kcal.toFixed(0)}</td>
      <td class="right">${pro.toFixed(1)}</td>
      <td class="right">${fat.toFixed(1)}</td>
      <td class="right">${cho.toFixed(1)}</td>
      <td class="right">${vc.toFixed(1)}</td>
      <td class="right">${ca.toFixed(0)}</td>
      <td class="right">${fe.toFixed(1)}</td>
      <td class="right"><button class="btn ghost" data-del="${idx}">Hapus</button></td>`;
    els.foodBody.appendChild(row);
  });
  els.tGram.textContent = sum.g.toFixed(0);
  els.tKcal.textContent = sum.k.toFixed(0);
  els.tPro.textContent  = sum.p.toFixed(1);
  els.tFat.textContent  = sum.f.toFixed(1);
  els.tCho.textContent  = sum.c.toFixed(1);
  els.tC.textContent    = sum.vc.toFixed(1);
  els.tCa.textContent   = sum.ca.toFixed(0);
  els.tFe.textContent   = sum.fe.toFixed(1);
  updateTargets(sum);
}
renderFoods();

els.foodBody.addEventListener("click", (e)=>{
  const btn=e.target.closest("button[data-del]"); if(!btn) return;
  const idx=+btn.dataset.del; foods.splice(idx,1); saveFoods(foods); renderFoods();
});
els.btnAdd.addEventListener("click", ()=>{
  const name=els.foodSel.value; const g=+els.gram.value;
  if(!name || !(g>0)) return alert("Pilih makanan dan isi gram dengan benar.");
  foods.push({name, g:Math.round(g)});
  saveFoods(foods); renderFoods();
  els.gram.value="";
});
els.btnExport.addEventListener("click", ()=>{
  const blob = new Blob([JSON.stringify(foods,null,2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a=document.createElement("a"); a.href=url; a.download="asupan_harian.json"; a.click();
  URL.revokeObjectURL(url);
});
els.btnResetFood.addEventListener("click", ()=>{
  if(!confirm("Hapus semua asupan hari ini?")) return;
  foods=[]; saveFoods(foods); renderFoods();
});


function updateTargets(sum){
  const age=+els.umur.value||0, sex=els.jk.value||"", cm=+els.tinggi.value||0, kg=+els.berat.value||0, act=+els.aktivitas.value||1.55;
  if(!(age>0 && (sex==="L"||sex==="P") && cm>0 && kg>0)){
    els.kaloriNeed.textContent="—"; els.proteinNeed.textContent="—"; els.fatNeed.textContent="—"; els.choNeed.textContent="—";
    els.kaloriNow.textContent = (sum.k||0).toFixed(0);
    els.proteinNow.textContent= (sum.p||0).toFixed(1);
    els.fatNow.textContent    = (sum.f||0).toFixed(1);
    els.choNow.textContent    = (sum.c||0).toFixed(1);
    els.pKcal.style.width="0%"; els.pPro.style.width="0%"; els.pFat.style.width="0%"; els.pCho.style.width="0%";
    return;
  }
  const needKcal = tdee(kg, cm, age, sex, act);
  const protPerKg = act>=1.55 ? 1.0 : 0.8;
  const needPro = Math.round(protPerKg * kg);
  const needFat = Math.round(0.25 * needKcal / 9);
  const needCho = Math.round(0.55 * needKcal / 4);

  els.kaloriNeed.textContent = needKcal.toString();
  els.proteinNeed.textContent= needPro.toString();
  els.fatNeed.textContent    = needFat.toString();
  els.choNeed.textContent    = needCho.toString();

  els.kaloriNow.textContent = (sum.k||0).toFixed(0);
  els.proteinNow.textContent= (sum.p||0).toFixed(1);
  els.fatNow.textContent    = (sum.f||0).toFixed(1);
  els.choNow.textContent    = (sum.c||0).toFixed(1);

  els.pKcal.style.width = Math.min(100, (sum.k/needKcal*100)||0).toFixed(0)+"%";
  els.pPro .style.width = Math.min(100, (sum.p/needPro*100)||0).toFixed(0)+"%";
  els.pFat .style.width = Math.min(100, (sum.f/needFat*100)||0).toFixed(0)+"%";
  els.pCho .style.width = Math.min(100, (sum.c/needCho*100)||0).toFixed(0)+"%";
}


function calcAll(){
  const age=+els.umur.value, sex=els.jk.value, cm=+els.tinggi.value, kg=+els.berat.value, act=+els.aktivitas.value;
  if(!(age>=0 && (sex==="L"||sex==="P") && cm>0 && kg>0)) { alert("Isi data diri dengan benar."); return; }
  saveProfile();

  const B = bmi(kg, cm);
  els.imtOut.textContent = B.toFixed(2);
  let status, cat;
  if(age>=19){ status = statusDewasa(B); cat = "Klasifikasi dewasa (WHO)."; els.grafikSection.classList.add("hidden"); }
  else{ status = statusAnak(B, age); cat = "Klasifikasi anak: ambang aproksimasi usia. Untuk akurasi klinis gunakan WHO BMI-for-age (LMS)."; els.grafikSection.classList.remove("hidden"); renderGrowth(age, B); }
  els.statusOut.textContent = status;
  els.statusOut.className = "badge " + status.toLowerCase();
  els.catatanOut.textContent = cat;

  const T = tdee(kg, cm, age, sex, act);
  els.tdeeOut.textContent = T + " kcal/hari";
  els.hasilIMT.classList.remove("hidden");

  renderFoods(); 
}
els.btnHitung.addEventListener("click", calcAll);
els.btnResetData.addEventListener("click", ()=>{
  if(!confirm("Reset data diri?")) return;
  els.umur.value=""; els.jk.value=""; els.tinggi.value=""; els.berat.value=""; els.aktivitas.value="1.55";
  localStorage.removeItem(KEY_PROFILE);
  els.hasilIMT.classList.add("hidden"); els.grafikSection.classList.add("hidden");
});


if(els.umur.value && els.jk.value && els.tinggi.value && els.berat.value){
  calcAll();
}
