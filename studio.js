const facets = [...document.querySelectorAll('[data-facet]')];
function selectFacet(selected) {
  for (const button of facets) {
    const active = button === selected;
    button.setAttribute('aria-pressed', active);
    document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
  }
}
if (facets.length) {
  selectFacet(facets[0]);
  facets.forEach(button => button.addEventListener('click', () => selectFacet(button)));
}
const search = document.querySelector('#search');
if (search) {
  const entries = [...document.querySelectorAll('.entry-wrap')];
  const filters = [...document.querySelectorAll('[data-filter]')];
  const requested = new URLSearchParams(location.search).get('category');
  let category = filters.some(b=>b.dataset.filter===requested) ? requested : 'All';
  function filter() {
    const q = search.value.toLowerCase().trim();
    let visible = 0;
    for (const entry of entries) {
      entry.hidden = (category!=='All' && entry.dataset.category!==category) || !entry.dataset.search.includes(q);
      if (!entry.hidden) visible++;
    }
    for (const b of filters) b.setAttribute('aria-pressed',b.dataset.filter===category);
    document.querySelector('#count').textContent=visible+(visible===1?' project':' projects');
    document.querySelector('#empty').hidden=visible!==0;
  }
  filters.forEach(b=>b.addEventListener('click',()=>{category=b.dataset.filter;filter()}));
  search.addEventListener('input',filter);
  document.querySelector('#reset').addEventListener('click',()=>{category='All';search.value='';filter();search.focus()});
  filter();
}
if (document.getElementById('surface')) {
const canvas = document.querySelector("#surface");
const ctx = canvas.getContext("2d");
const vol = document.querySelector("#vol");
const types = Array.from(document.querySelectorAll("[data-kind]"));
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let kind = "call", frame = 0;
function normal(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const tail = Math.exp(-x*x/2) / Math.sqrt(2*Math.PI) * t *
    (0.319381530 + t*(-0.356563782 + t*(1.781477937 + t*(-1.821255978 + t*1.330274429))));
  return x >= 0 ? 1-tail : tail;
}
function model(spot, years, sigma) {
  const strike = 100, rate = 0.04;
  if (years === 0) return Math.max(0, kind === "call" ? spot-strike : strike-spot);
  const scale = sigma*Math.sqrt(years);
  const d1 = (Math.log(spot/strike) + (rate + sigma*sigma/2)*years) / scale;
  const d2 = d1-scale, discounted = strike*Math.exp(-rate*years);
  return kind === "call" ? spot*normal(d1) - discounted*normal(d2) : discounted*normal(-d2) - spot*normal(-d1);
}
function project(x,y,z) {return [77+376*x+153*y,217+94*x-98*y-2.85*z]}
function stroke(points, color, width=1) {
  ctx.beginPath(); points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}
function draw(fraction=1) {
  if (!ctx) return;
  const cssWidth = canvas.getBoundingClientRect().width;
  if (!cssWidth) return;
  const w = Math.round(cssWidth * Math.min(devicePixelRatio || 1, 2)), h = Math.round(w*370/700);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
  ctx.setTransform(w/700,0,0,h/370,0,0); ctx.clearRect(0,0,700,370);
  for (let i=0;i<=10;i++) {
    const u=i/10;
    stroke([project(u,0,0),project(u,1,0)],"#555675",0.75);
    stroke([project(0,u,0),project(1,u,0)],"#416054",0.75);
  }
  const sigma=Number(vol.value)/100;
  function point(x,y) {return project(x,y,model(65+70*x,1.5*y,sigma)*fraction)}
  for(let i=38;i>=0;i--) {
    const y=i/38, line=[];
    for(let j=0;j<=64;j++) line.push(point(j/64,y));
    if(i<38){
      ctx.beginPath(); line.forEach(([px,py],k)=>k?ctx.lineTo(px,py):ctx.moveTo(px,py));
      for(let j=64;j>=0;j--)ctx.lineTo(...point(j/64,(i+1)/38));
      ctx.closePath();ctx.fillStyle="hsl("+Math.round(240+38*y)+" 50% "+Math.round(42+20*y)+"%)";ctx.fill();
    }
    stroke(line,i%4===0 ? "#e6d9ff" : "#b6a6ec",i%4===0?1.3:.75);
  }
  for(let j=0;j<=38;j++) {
    const line=[]; for(let i=0;i<=45;i++) line.push(point(j/38,i/45));
    stroke(line,"rgba(208,202,255,.52)",.85);
  }
  const [x,y] = point(.5,2/3);
  ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fillStyle="#d6ff78";ctx.fill();
  ctx.fillStyle="#dedaf8";ctx.font="14px Consolas, monospace";
  ctx.fillText("65",60,240);ctx.fillText("135",438,334);ctx.fillText("SPOT PRICE",205,306);
  ctx.save();ctx.translate(535,292);ctx.rotate(-.53);ctx.fillText("EXPIRY → 1.5Y",0,0);ctx.restore();
  ctx.fillStyle="#d6ddff";ctx.fillText("MODEL VALUE ↑",18,81);
}
function render(animate=false) {
  document.querySelector("#volval").textContent=vol.value+"%";
  document.querySelector("#price").textContent=model(100,1,Number(vol.value)/100).toFixed(2);
  types.forEach(b=>b.setAttribute("aria-pressed",b.dataset.kind===kind));
  canvas.setAttribute("aria-label","Theoretical "+kind+" value by spot price and time to expiry, at "+vol.value+" percent volatility.");
  cancelAnimationFrame(frame);
  if(!animate || reduced.matches){draw();return}
  const from=performance.now();
  function tick(now){const t=Math.min(1,(now-from)/720);draw(.7+.3*(1-(1-t)**3));if(t<1)frame=requestAnimationFrame(tick)}
  frame=requestAnimationFrame(tick);
}
types.forEach(b=>b.addEventListener("click",()=>{kind=b.dataset.kind;render(true)}));
vol.addEventListener("input",()=>render());
window.addEventListener("resize",()=>render());
render(true);

}

