(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const roadSelect = document.getElementById('roadSelect');
  const vehicleSelect = document.getElementById('vehicleSelect');
  const distanceValue = document.getElementById('distanceValue');
  const coinValue = document.getElementById('coinValue');
  const bestValue = document.getElementById('bestValue');
  const fuelBar = document.getElementById('fuelBar');
  const roadNameLabel = document.getElementById('roadNameLabel');
  const messageOverlay = document.getElementById('messageOverlay');

  const W = 960;
  const H = 540;
  const roads = [
    {name:'GREEN HILLS', sky:['#91b9bf','#d3d9b7'], far:'#78999a', near:'#526f57', ground:'#756d4c', top:'#8e9a5d', amp:48, freq:.006, rough:.45, detail:'grass'},
    {name:'THAR DESERT', sky:['#c58f63','#f0c38c'], far:'#b88965', near:'#9e704f', ground:'#a96f42', top:'#d4a15d', amp:31, freq:.0052, rough:.28, detail:'desert'},
    {name:'ROCKY MOUNTAINS', sky:['#8299a5','#c4c2ae'], far:'#71818a', near:'#58666d', ground:'#665e55', top:'#a49a83', amp:67, freq:.0072, rough:.9, detail:'rock'},
    {name:'SNOW PEAKS', sky:['#80a8c0','#d7e4e8'], far:'#8ca9b5', near:'#67838d', ground:'#6e838a', top:'#e0e6e2', amp:57, freq:.0063, rough:.55, detail:'snow'},
    {name:'FOREST TRAILS', sky:['#809f93','#c3c9a4'], far:'#587c66', near:'#385f4b', ground:'#514d3c', top:'#77875a', amp:52, freq:.007, rough:.75, detail:'forest'},
    {name:'GRAND CANYON', sky:['#b88e78','#e4c19a'], far:'#a66f55', near:'#91583f', ground:'#80523d', top:'#c08a5e', amp:73, freq:.0058, rough:.72, detail:'canyon'},
    {name:'VOLCANIC VALLEY', sky:['#5d626b','#ad7662'], far:'#57545b', near:'#38383f', ground:'#37343a', top:'#68545a', amp:63, freq:.0068, rough:1, detail:'volcanic'}
  ];
  const vehicles = [
    {name:'OFF-ROAD PICKUP',cost:0,power:.105,speed:8.2,radius:19,color:'#c8793e',roof:'#e6b16f',mass:1},
    {name:'4×4 JEEP',cost:500,power:.115,speed:8.5,radius:18,color:'#748b58',roof:'#a7b68a',mass:.95},
    {name:'MONSTER TRUCK',cost:1200,power:.13,speed:7.4,radius:27,color:'#a34e42',roof:'#d88d6e',mass:1.25},
    {name:'DIRT BIKE',cost:700,power:.12,speed:9.8,radius:14,color:'#d7a22f',roof:'#f2d47d',mass:.65},
    {name:'RALLY BUGGY',cost:1000,power:.14,speed:10.2,radius:17,color:'#c7c7bd',roof:'#e7dfc9',mass:.8},
    {name:'OFF-ROAD SUV',cost:1500,power:.11,speed:8.0,radius:20,color:'#536c82',roof:'#9fb1be',mass:1.1},
    {name:'TROPHY TRUCK',cost:2000,power:.15,speed:11.1,radius:21,color:'#c25f36',roof:'#efb46e',mass:.9},
    {name:'HEAVY TRUCK',cost:2500,power:.09,speed:6.7,radius:23,color:'#68747a',roof:'#b5bdba',mass:1.45},
    {name:'QUAD BIKE',cost:900,power:.105,speed:9.3,radius:14,color:'#a5a642',roof:'#d9d78a',mass:.7},
    {name:'RALLY CAR',cost:1800,power:.145,speed:10.8,radius:17,color:'#b94d50',roof:'#e9a2a0',mass:.82}
  ];

  const saved = loadSave();
  let roadIndex = 0;
  let vehicleIndex = saved.vehicle || 0;
  let totalCoins = saved.coins || 0;
  let bestDistance = saved.best || 0;
  let runCoins = 0;
  let fuel = 100;
  let distance = 0;
  let gameOver = false;
  let lastTime = 0;
  let cameraX = 0;
  let frame = 0;
  const input = {accelerate:false,brake:false};
  let car = {};

  function loadSave() {
    try {
      const value = JSON.parse(localStorage.getItem('terrainx-save') || '{}');
      return {
        coins: Number.isFinite(value.coins) ? Math.max(0, value.coins) : 0,
        best: Number.isFinite(value.best) ? Math.max(0, value.best) : 0,
        vehicle: Number.isInteger(value.vehicle) ? Math.max(0, Math.min(9, value.vehicle)) : 0,
        unlocked: Array.isArray(value.unlocked) ? value.unlocked.filter(n => Number.isInteger(n) && n >= 0 && n < 10) : [0]
      };
    } catch (_) {
      return {coins:0,best:0,vehicle:0,unlocked:[0]};
    }
  }

  let unlocked = saved.unlocked.includes(0) ? saved.unlocked : [0, ...saved.unlocked];
  function save() {
    try {
      localStorage.setItem('terrainx-save', JSON.stringify({coins:totalCoins,best:bestDistance,vehicle:vehicleIndex,unlocked}));
    } catch (_) { /* Storage can be unavailable in private browsing. */ }
  }

  function hash(n) {
    const x = Math.sin(n * 127.1 + roadIndex * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function terrainHeight(x) {
    const r = roads[roadIndex];
    const f = r.freq;
    let y = 408 + Math.sin(x*f)*r.amp + Math.sin(x*f*2.17+1.4)*r.amp*.34 + Math.sin(x*f*4.3+2.1)*r.amp*.12;
    if (r.detail === 'desert') {
      y = 414 + Math.sin(x*.0037)*13 + Math.sin(x*.0071+1.2)*26 + Math.sin(x*.013+2)*7;
    } else if (r.detail === 'rock' || r.detail === 'volcanic' || r.detail === 'canyon') {
      y += Math.sin(x*.021)*r.amp*.11 + Math.sin(x*.034+1)*r.amp*.055;
    } else {
      y += Math.sin(x*.023)*r.amp*.07;
    }
    return Math.max(275, Math.min(488, y));
  }

  function terrainSlope(x) {
    return (terrainHeight(x + 4) - terrainHeight(x - 4)) / 8;
  }

  function currentVehicle() { return vehicles[vehicleIndex]; }
  function resetCar() {
    const startX = 90;
    const base = terrainHeight(startX);
    car = {x:startX,y:base-67,vx:0,vy:0,angle:Math.atan(terrainSlope(startX)),av:0,grounded:false};
    cameraX = 0;
    fuel = 100;
    distance = 0;
    runCoins = 0;
    gameOver = false;
    messageOverlay.hidden = true;
    updateHud();
  }

  function restartRun() {
    if (runCoins > 0) {
      totalCoins += runCoins;
      runCoins = 0;
    }
    save();
    collected = new Set();
    resetCar();
    lastTime = performance.now();
  }

  function updateHud() {
    distanceValue.innerHTML = Math.floor(distance) + ' <small>m</small>';
    coinValue.textContent = String(totalCoins + runCoins);
    bestValue.innerHTML = Math.floor(bestDistance) + ' <small>m</small>';
    fuelBar.style.width = fuel + '%';
    fuelBar.style.background = fuel < 25 ? 'linear-gradient(90deg,#cb5b48,#e29b55)' : 'linear-gradient(90deg,#8bc77c,#d8d16c)';
  }

  function chooseVehicle(index) {
    const spec = vehicles[index];
    if (!unlocked.includes(index)) {
      if (totalCoins < spec.cost) {
        vehicleSelect.value = String(vehicleIndex);
        showToast('Need ' + spec.cost + ' coins to unlock ' + spec.name + '.');
        return;
      }
      totalCoins -= spec.cost;
      unlocked.push(index);
      applyVehicleOptions();
      showToast(spec.name + ' unlocked!');
    }
    vehicleIndex = index;
    vehicleSelect.value = String(index);
    save();
    restartRun();
  }

  let toastTimer = 0;
  function showToast(message) {
    let toast = document.getElementById('gameToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'gameToast';
      toast.className = 'game-toast';
      document.querySelector('.game-frame').appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2200);
  }

  function drawBackground() {
    const r = roads[roadIndex];
    const gradient = ctx.createLinearGradient(0,0,0,H);
    gradient.addColorStop(0,r.sky[0]);
    gradient.addColorStop(1,r.sky[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,W,H);

    const sunX = 760 - cameraX*.025 % 150;
    ctx.fillStyle = '#fff0ce';
    ctx.globalAlpha = .7;
    ctx.beginPath(); ctx.arc(sunX,105,34,0,Math.PI*2); ctx.fill();
    ctx.globalAlpha = 1;

    drawMountainLayer(r.far, 0.12, 275, 80, 0);
    drawMountainLayer(r.near, 0.24, 330, 65, 1);

    if (r.detail === 'desert') {
      drawDesertDunes();
    }
  }

  function drawMountainLayer(color, parallax, baseline, height, seed) {
    ctx.beginPath();
    ctx.moveTo(0,H);
    for (let x=0;x<=W+20;x+=20) {
      const world = (x + cameraX*parallax);
      const n = Math.sin(world*.003 + seed)*height*.42 + Math.sin(world*.008+seed*3)*height*.18 + hash(Math.floor(world/95)+seed)*height*.4;
      ctx.lineTo(x,baseline-n);
    }
    ctx.lineTo(W,H);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawDesertDunes() {
    ctx.save();
    ctx.globalAlpha = .32;
    ctx.fillStyle = '#f5d39c';
    ctx.beginPath();
    ctx.moveTo(0,390);
    for (let x=0;x<=W+10;x+=10) {
      const world=x+cameraX*.38;
      ctx.lineTo(x,360+Math.sin(world*.004)*15+Math.sin(world*.009+1)*8);
    }
    ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();
    ctx.restore();
  }

  function drawTerrain() {
    const r = roads[roadIndex];
    ctx.beginPath();
    ctx.moveTo(0,H);
    for (let sx=0;sx<=W+8;sx+=4) {
      const wx=sx+cameraX;
      ctx.lineTo(sx,terrainHeight(wx));
    }
    ctx.lineTo(W,H);
    ctx.closePath();
    const groundGradient=ctx.createLinearGradient(0,360,0,H);
    groundGradient.addColorStop(0,r.top);
    groundGradient.addColorStop(1,r.ground);
    ctx.fillStyle=groundGradient;
    ctx.fill();

    ctx.beginPath();
    for (let sx=0;sx<=W+8;sx+=4) {
      const sy=terrainHeight(sx+cameraX);
      if (sx===0) ctx.moveTo(sx,sy); else ctx.lineTo(sx,sy);
    }
    ctx.strokeStyle=roadIndex===3?'#f3f5ee':'#e5c18a';
    ctx.lineWidth=4;ctx.stroke();
    ctx.strokeStyle='#342e29';ctx.lineWidth=1;ctx.globalAlpha=.28;ctx.stroke();ctx.globalAlpha=1;

    for (let i=0;i<75;i++) {
      const wx=Math.floor((cameraX/95)+i)*95;
      const sx=wx*1.0-cameraX;
      if (sx<0||sx>W) continue;
      const sy=terrainHeight(wx)+10+hash(wx+roadIndex)*45;
      ctx.fillStyle=roadIndex===1?'#6e482e55':'#29342f55';
      ctx.fillRect(sx,sy,2+hash(wx+4)*4,1.5);
    }
  }

  function drawDecorations() {
    const type=roads[roadIndex].detail;
    const first=Math.floor(cameraX/230)-1;
    const last=Math.ceil((cameraX+W)/230)+1;
    for(let i=first;i<=last;i++){
      const wx=i*230+hash(i+roadIndex*11)*90;
      const sx=wx-cameraX;
      const ground=terrainHeight(wx);
      if(type==='desert'){
        drawCactus(sx,ground,hash(i+5));
        if(i%5===0) drawDesertRock(sx+72,terrainHeight(wx+72));
      }else if(type==='forest'){
        drawPine(sx,ground,hash(i+3));
      }else if(type==='snow'){
        drawPine(sx,ground,hash(i+3),true);
      }else if(type==='grass'){
        drawBush(sx,ground);
      }else if(type==='rock'||type==='canyon'||type==='volcanic'){
        drawDesertRock(sx,ground,hash(i+5),type);
      }
    }
  }

  function drawCactus(x,y,seed) {
    const h=25+seed*24;
    ctx.save();ctx.translate(x,y);
    ctx.strokeStyle='#526b43';ctx.lineWidth=7;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-h);ctx.moveTo(0,-h*.55);ctx.lineTo(-10,-h*.55);ctx.lineTo(-10,-h*.78);ctx.moveTo(0,-h*.42);ctx.lineTo(10,-h*.42);ctx.lineTo(10,-h*.65);ctx.stroke();
    ctx.strokeStyle='#8ba36b';ctx.lineWidth=1.2;ctx.stroke();
    ctx.restore();
  }
  function drawDesertRock(x,y,seed,type) {
    const size=9+seed*15;
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle=type==='volcanic'?'#37343a':type==='canyon'?'#9b5940':'#816b5a';
    ctx.beginPath();ctx.moveTo(-size,0);ctx.lineTo(-size*.65,-size*.7);ctx.lineTo(0,-size);ctx.lineTo(size*.75,-size*.55);ctx.lineTo(size,0);ctx.closePath();ctx.fill();
    ctx.restore();
  }
  function drawPine(x,y,seed,snow=false) {
    const h=36+seed*22;
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle='#554c3c';ctx.fillRect(-2,-13,4,13);
    ctx.fillStyle=snow?'#476e79':'#2f5b48';
    for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(0,-h+j*12);ctx.lineTo(-13+j*2,-h+20+j*12);ctx.lineTo(13-j*2,-h+20+j*12);ctx.closePath();ctx.fill();}
    if(snow){ctx.strokeStyle='#e5eeee';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-h+2);ctx.lineTo(-8,-h+17);ctx.moveTo(0,-h+2);ctx.lineTo(8,-h+17);ctx.stroke();}
    ctx.restore();
  }
  function drawBush(x,y) {
    ctx.save();ctx.translate(x,y);ctx.fillStyle='#476347';ctx.beginPath();ctx.arc(0,-8,12,Math.PI,0);ctx.arc(10,-5,8,Math.PI,0);ctx.fill();ctx.restore();
  }

  function pickupPosition(kind, n) {
    const x = kind==='coin' ? 300+n*285 : 900+n*1180;
    return {x,y:terrainHeight(x)-(kind==='coin'?52:66)};
  }
  function drawPickups() {
    const firstCoin=Math.max(0,Math.floor((cameraX-300)/285));
    for(let i=firstCoin;i<firstCoin+6;i++){
      const p=pickupPosition('coin',i);
      if(p.x<cameraX-20||p.x>cameraX+W+20) continue;
      ctx.save();ctx.translate(p.x-cameraX,p.y);
      ctx.fillStyle='#f8c84f';ctx.strokeStyle='#9a6825';ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle='#fff0a5';ctx.fillRect(-2,-5,3,10);ctx.restore();
    }
    const firstFuel=Math.max(0,Math.floor((cameraX-900)/1180));
    for(let i=0;i<firstFuel+3;i++){
      const p=pickupPosition('fuel',i);
      if(p.x<cameraX-20||p.x>cameraX+W+20) continue;
      ctx.save();ctx.translate(p.x-cameraX,p.y);
      ctx.fillStyle='#d55b49';ctx.strokeStyle='#f5d8bd';ctx.lineWidth=1.5;
      ctx.fillRect(-8,-11,16,21);ctx.strokeRect(-8,-11,16,21);
      ctx.fillStyle='#f7f1dd';ctx.fillRect(-3,-7,6,12);ctx.restore();
    }
  }

  function wheelWorld(offsetX,offsetY) {
    const c=Math.cos(car.angle),s=Math.sin(car.angle);
    return {x:car.x+c*offsetX-s*offsetY,y:car.y+s*offsetX+c*offsetY};
  }

  function update(dt) {
    if(gameOver) return;
    const v=currentVehicle();
    const step=Math.min(dt,2.2);
    const throttle=input.accelerate?1:0;
    const brake=input.brake?1:0;
    car.vy += .47*step;
    car.vx += terrainSlope(car.x)*.055*step;
    if(throttle && fuel>0) {
      car.vx += v.power*step;
      fuel -= .018*step;
    }
    if(brake) car.vx *= Math.pow(.91,step);
    car.vx *= Math.pow(.997,step);
    car.vx=Math.max(-2.2,Math.min(v.speed,car.vx));
    car.x += car.vx*step;
    car.y += car.vy*step;
    car.angle += car.av*step;

    let touching=0;
    const wheelRadius=v.radius;
    const suspension=[{x:-34,y:18},{x:34,y:18}];
    for(const point of suspension){
      const w=wheelWorld(point.x,point.y);
      const penetration=w.y+wheelRadius-terrainHeight(w.x);
      if(penetration>0){
        touching++;
        car.vy -= Math.min(9,penetration*.22)*step/v.mass;
        car.vy -= car.vy*.13*step;
        car.av -= penetration*point.x*.000012*step/v.mass;
        car.av *= Math.pow(.985,step);
        car.vy = Math.max(-8, Math.min(1.2, car.vy));
      }
    }
    car.grounded=touching>0;
    if(car.grounded){
      car.vy=Math.min(car.vy,1.7);
      car.av*=Math.pow(.82,step);
      if(Math.abs(car.vx)<.08 && !throttle) car.vx=0;
      if(throttle) car.av += (input.brake?-.0008:.0008)*step;
    }else{
      if(throttle) car.av -= .0010*step;
      if(brake) car.av += .0010*step;
      car.av*=Math.pow(.997,step);
    }
    car.angle=Math.max(-.85,Math.min(.85,car.angle));
    if(car.y>H+180){fuel=0;}
    distance=Math.max(distance,(car.x-90)/10);
    if(distance>bestDistance){
      bestDistance=Math.floor(distance);
      if(bestDistance % 10 === 0) save();
    }

    collectPickups();
    if(fuel<=0){
      fuel=0;gameOver=true;
      totalCoins+=runCoins;runCoins=0;save();
      messageOverlay.hidden=false;
    }
    updateHud();
    cameraX += (car.x-260-cameraX)*.09*step;
  }

  function collectPickups() {
    const coinIndex=Math.floor((car.x-300)/285);
    for(let n=Math.max(0,coinIndex-1);n<=coinIndex+1;n++){
      const p=pickupPosition('coin',n);
      const key='c'+n;
      if(!collected.has(key)&&Math.hypot(car.x-p.x,car.y-p.y)<38){collected.add(key);runCoins++;updateHud();}
    }
    const fuelIndex=Math.floor((car.x-900)/1180);
    for(let n=Math.max(0,fuelIndex-1);n<=fuelIndex+1;n++){
      const p=pickupPosition('fuel',n);
      const key='f'+n;
      if(!collected.has(key)&&Math.hypot(car.x-p.x,car.y-p.y)<42){collected.add(key);fuel=Math.min(100,fuel+32);updateHud();}
    }
  }
  let collected=new Set();

  function drawWheel(x,y,r) {
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle='#202629';ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#687277';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='#aab2af';ctx.beginPath();ctx.arc(0,0,r*.48,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#404a4c';ctx.beginPath();ctx.arc(0,0,r*.19,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#d7ded7';ctx.lineWidth=1.5;
    for(let i=0;i<6;i++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.moveTo(r*.23,0);ctx.lineTo(r*.43,0);ctx.stroke();}
    ctx.restore();
  }

  function drawBike(v) {
    const sx=car.x-cameraX, sy=car.y;
    ctx.save();ctx.translate(sx,sy);ctx.rotate(car.angle);
    ctx.strokeStyle='#282f30';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(-33,18);ctx.lineTo(-9,-2);ctx.lineTo(31,18);ctx.lineTo(5,4);ctx.lineTo(-33,18);ctx.stroke();
    ctx.fillStyle=v.color;ctx.beginPath();ctx.moveTo(-13,-4);ctx.lineTo(3,-16);ctx.lineTo(19,-10);ctx.lineTo(12,-1);ctx.lineTo(-8,2);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#303a3a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(20,-8);ctx.lineTo(29,-18);ctx.lineTo(39,-17);ctx.moveTo(-12,-4);ctx.lineTo(-23,-17);ctx.lineTo(-34,-17);ctx.stroke();
    ctx.strokeStyle='#253033';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-4,-10);ctx.lineTo(4,-26);ctx.lineTo(17,-26);ctx.stroke();
    ctx.fillStyle='#293a40';ctx.beginPath();ctx.arc(19,-31,8,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#d6d9d2';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(4,-24);ctx.lineTo(13,-13);ctx.lineTo(22,-8);ctx.stroke();
    drawWheel(-34,18,v.radius);drawWheel(34,18,v.radius);
    ctx.restore();
  }

  function drawQuad(v) {
    const sx=car.x-cameraX, sy=car.y;
    ctx.save();ctx.translate(sx,sy);ctx.rotate(car.angle);
    drawWheel(-34,18,v.radius);drawWheel(34,18,v.radius);
    ctx.fillStyle=v.color;ctx.strokeStyle='#293133';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(-42,1);ctx.lineTo(-35,-13);ctx.lineTo(-17,-18);ctx.lineTo(-8,-27);ctx.lineTo(17,-25);ctx.lineTo(29,-14);ctx.lineTo(42,-10);ctx.lineTo(44,2);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle=v.roof;ctx.fillRect(-12,-24,27,6);
    ctx.strokeStyle='#313b3d';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(18,-21);ctx.lineTo(28,-34);ctx.lineTo(38,-34);ctx.stroke();
    ctx.fillStyle='#31383a';ctx.beginPath();ctx.arc(0,-31,7,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }

  function drawVehicle() {
    const v=currentVehicle();
    if(vehicleIndex===3){drawBike(v);return;}
    if(vehicleIndex===8){drawQuad(v);return;}
    const sx=car.x-cameraX, sy=car.y;
    const isMonster=vehicleIndex===2;
    const isHeavy=vehicleIndex===7;
    const isBuggy=vehicleIndex===4;
    const isRally=vehicleIndex===9;
    const isSuv=vehicleIndex===5;
    const wheelX=isHeavy?42:34;
    ctx.save();ctx.translate(sx,sy);ctx.rotate(car.angle);
    const rearX=-wheelX,frontX=wheelX,wheelY=18;
    ctx.strokeStyle='#373b3a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(rearX,wheelY-8);ctx.lineTo(rearX,wheelY);ctx.moveTo(frontX,wheelY-8);ctx.lineTo(frontX,wheelY);ctx.stroke();

    ctx.fillStyle=v.color;ctx.strokeStyle='#242b2b';ctx.lineWidth=2;
    ctx.beginPath();
    if(isHeavy){
      ctx.moveTo(-64,3);ctx.lineTo(-64,-23);ctx.lineTo(-35,-25);ctx.lineTo(-21,-46);ctx.lineTo(18,-46);ctx.lineTo(34,-22);ctx.lineTo(57,-18);ctx.lineTo(60,3);
    }else if(isBuggy){
      ctx.moveTo(-48,3);ctx.lineTo(-43,-13);ctx.lineTo(-17,-24);ctx.lineTo(16,-28);ctx.lineTo(40,-14);ctx.lineTo(49,-9);ctx.lineTo(48,3);
    }else if(isRally){
      ctx.moveTo(-49,3);ctx.lineTo(-45,-13);ctx.lineTo(-25,-22);ctx.lineTo(-9,-35);ctx.lineTo(23,-33);ctx.lineTo(39,-17);ctx.lineTo(50,-12);ctx.lineTo(48,3);
    }else if(isSuv){
      ctx.moveTo(-53,3);ctx.lineTo(-49,-19);ctx.lineTo(-28,-29);ctx.lineTo(-18,-44);ctx.lineTo(22,-44);ctx.lineTo(39,-26);ctx.lineTo(52,-18);ctx.lineTo(53,3);
    }else{
      ctx.moveTo(-49,3);ctx.lineTo(-44,-17);ctx.lineTo(-25,-25);ctx.lineTo(-10,-43);ctx.lineTo(20,-42);ctx.lineTo(36,-23);ctx.lineTo(48,-17);ctx.lineTo(49,3);
    }
    ctx.closePath();ctx.fill();ctx.stroke();

    ctx.fillStyle=v.roof;
    ctx.beginPath();
    if(isHeavy){
      ctx.moveTo(-18,-43);ctx.lineTo(-12,-55);ctx.lineTo(17,-55);ctx.lineTo(28,-25);ctx.lineTo(-24,-25);ctx.closePath();
    }else if(isBuggy){
      ctx.moveTo(-13,-25);ctx.lineTo(-4,-43);ctx.lineTo(17,-41);ctx.lineTo(29,-20);ctx.lineTo(-18,-20);ctx.closePath();
    }else if(isRally){
      ctx.moveTo(-10,-33);ctx.lineTo(-3,-42);ctx.lineTo(16,-40);ctx.lineTo(27,-22);ctx.lineTo(-20,-22);ctx.closePath();
    }else{
      ctx.moveTo(-16,-39);ctx.lineTo(-7,-51);ctx.lineTo(17,-49);ctx.lineTo(29,-25);ctx.lineTo(-22,-25);ctx.closePath();
    }
    ctx.fill();ctx.stroke();

    ctx.fillStyle='#263b42';
    ctx.beginPath();ctx.moveTo(-8,-46);ctx.lineTo(-1,-48);ctx.lineTo(-1,-28);ctx.lineTo(-22,-28);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(3,-47);ctx.lineTo(15,-46);ctx.lineTo(24,-28);ctx.lineTo(3,-28);ctx.closePath();ctx.fill();
    ctx.fillStyle='#f4d99d';ctx.fillRect(isHeavy?49:-47,-13,isHeavy?7:8,5);
    ctx.fillStyle='#4c5556';ctx.fillRect(isHeavy?-60:-47,-12,7,12);
    ctx.strokeStyle='#e0b77b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(isHeavy?-60:-45,5);ctx.lineTo(isHeavy?58:46,5);ctx.stroke();
    drawWheel(rearX,wheelY,v.radius);drawWheel(frontX,wheelY,v.radius);
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0,0,W,H);
    drawBackground();
    drawTerrain();
    drawDecorations();
    drawPickups();
    drawVehicle();
    if(roadIndex===1) drawTharLabel();
  }

  function drawTharLabel() {
    ctx.save();
    ctx.fillStyle='#fff0d2aa';
    ctx.font='900 13px system-ui';
    ctx.textAlign='right';
    ctx.fillText('THAR DESERT',W-25,118);
    ctx.restore();
  }

  function loop(time) {
    if(!lastTime) lastTime=time;
    const dt=(time-lastTime)/16.6667;
    lastTime=time;
    update(dt);
    render();
    frame++;
    requestAnimationFrame(loop);
  }

  function selectRoad(index) {
    if (runCoins > 0) {
      totalCoins += runCoins;
      runCoins = 0;
      save();
    }
    roadIndex=index;
    roadNameLabel.textContent=roads[index].name;
    collected=new Set();
    resetCar();
  }

  roadSelect.addEventListener('change',()=>selectRoad(Number(roadSelect.value)));
  vehicleSelect.addEventListener('change',()=>chooseVehicle(Number(vehicleSelect.value)));
  document.getElementById('restartButton').addEventListener('click',restartRun);
  document.getElementById('retryButton').addEventListener('click',()=>{collected=new Set();restartRun();});

  window.addEventListener('keydown',event=>{
    if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown',' '].includes(event.key)) event.preventDefault();
    if(event.key==='ArrowRight'||event.key==='ArrowUp'||event.key.toLowerCase()==='d') input.accelerate=true;
    if(event.key==='ArrowLeft'||event.key==='ArrowDown'||event.key.toLowerCase()==='a') input.brake=true;
  },{passive:false});
  window.addEventListener('keyup',event=>{
    if(event.key==='ArrowRight'||event.key==='ArrowUp'||event.key.toLowerCase()==='d') input.accelerate=false;
    if(event.key==='ArrowLeft'||event.key==='ArrowDown'||event.key.toLowerCase()==='a') input.brake=false;
  });
  window.addEventListener('blur',()=>{input.accelerate=false;input.brake=false;});
  window.addEventListener('pagehide',save);

  document.querySelectorAll('[data-control]').forEach(button=>{
    const control=button.dataset.control;
    const press=event=>{event.preventDefault();input[control]=true;button.classList.add('pressed');};
    const release=event=>{event.preventDefault();input[control]=false;button.classList.remove('pressed');};
    button.addEventListener('pointerdown',press);
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('pointerleave',release);
    button.addEventListener('contextmenu',event=>event.preventDefault());
  });

  function resizeCanvas() {
    const dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(W*dpr);
    canvas.height=Math.round(H*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  window.addEventListener('resize',resizeCanvas);
  resizeCanvas();

  function applyVehicleOptions() {
    Array.from(vehicleSelect.options).forEach((option,index)=>{
      const spec=vehicles[index];
      if(!spec) return;
      option.textContent=(String(index+1).padStart(2,'0'))+' · '+spec.name+(unlocked.includes(index)?' — OWNED':' — '+spec.cost+' COINS');
    });
    vehicleSelect.value=String(vehicleIndex);
  }

  applyVehicleOptions();
  roadNameLabel.textContent=roads[roadIndex].name;
  resetCar();
  updateHud();
  if('serviceWorker' in navigator && location.protocol.startsWith('http')){
    window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
  }
  requestAnimationFrame(loop);
})();