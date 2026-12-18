/* 场景区：本地 Three.js；所有地形、角色与纹理均由代码绘制。 */
(() => {
  WB.World=class {
    constructor(host,onEncounter){
      this.host=host;this.onEncounter=onEncounter;this.paused=true;this.keys={};this.target=null;this.last=performance.now();this.time=0;this.position={x:0,z:22};this.cleared=new Set(WB.store.state.cleared);this.seed=32;
      this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x91b4a0);this.scene.fog=new THREE.FogExp2(0x91b4a0,.006);
      this.camera=new THREE.PerspectiveCamera(48,1,.2,260);
      this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
      this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));this.renderer.outputEncoding=THREE.sRGBEncoding;this.renderer.shadowMap.enabled=false;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=.9;
      host.appendChild(this.renderer.domElement);
      this.scene.add(new THREE.HemisphereLight(0xc2d7d0,0x355631,.75));
      const sun=new THREE.DirectionalLight(0xfff0ce,1.7);sun.position.set(-35,65,-40);sun.castShadow=false;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,near:1,far:180});sun.shadow.bias=-.0005;sun.shadow.normalBias=.04;this.scene.add(sun);
      this.materials={};this.buildTerrain();this.player=this.makePlayer();this.scene.add(this.player);this.softShadow(this.player,0,0,2.2,1.5);
      this.monsters=WB.regions.map(r=>{const group=this.makeMonster(r.color);group.position.set(r.x,0,r.z);group.rotation.y=.4;group.visible=!this.cleared.has(r.id);this.scene.add(group);this.softShadow(group,0,0,4.8,5.5);return {region:r,group};});
      this.ecology=new WB.Ecology(this);
      this.particles=this.makeParticles();this.scene.add(this.particles);
      this.resize();window.addEventListener('resize',()=>this.resize());
      window.addEventListener('keydown',e=>{if(!this.paused&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(e.code)){e.preventDefault();this.keys[e.code]=true;this.target=null;}});
      window.addEventListener('keyup',e=>delete this.keys[e.code]);window.addEventListener('blur',()=>this.clearInput());
      document.addEventListener('visibilitychange',()=>{this.last=performance.now();this.clearInput();});
      this.camera.position.set(0,7.5,34);this.camera.lookAt(0,2,9);this.frame=this.frame.bind(this);requestAnimationFrame(this.frame);
    }
    rand(){this.seed=(this.seed*1664525+1013904223)>>>0;return this.seed/4294967296;}
    mat(color,roughness=1){const key=`${color}-${roughness}`;return this.materials[key]||(this.materials[key]=new THREE.MeshStandardMaterial({color:new THREE.Color(color).convertSRGBToLinear(),roughness,flatShading:true}));}
    mesh(geo,color,parent,x=0,y=0,z=0){const m=new THREE.Mesh(geo,this.mat(color));m.position.set(x,y,z);m.castShadow=false;m.receiveShadow=false;parent.add(m);return m;}
    softShadow(parent,x,z,width,depth){
      if(!this.shadowMaterial){const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),gradient=ctx.createRadialGradient(32,32,4,32,32,31);gradient.addColorStop(0,'rgba(33,29,15,.48)');gradient.addColorStop(.5,'rgba(33,29,15,.27)');gradient.addColorStop(1,'rgba(33,29,15,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);this.shadowMaterial=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,toneMapped:false});this.shadowGeometry=new THREE.PlaneGeometry(1,1);}
      const shadow=new THREE.Mesh(this.shadowGeometry,this.shadowMaterial);shadow.rotation.x=-Math.PI/2;shadow.position.set(x,.025,z);shadow.scale.set(width,depth,1);parent.add(shadow);
    }
    groundTexture(){const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');ctx.fillStyle='#52934a';ctx.fillRect(0,0,512,512);for(let i=0;i<19000;i++){const v=this.rand();ctx.fillStyle=v>.5?'rgba(179,216,113,.14)':'rgba(26,75,46,.12)';ctx.fillRect(this.rand()*512,this.rand()*512,2+this.rand()*9,1+this.rand()*4);}for(let i=0;i<55;i++){let x=this.rand()*512,y=this.rand()*512;ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<4;j++){x+=this.rand()*25-12;y+=this.rand()*20;ctx.lineTo(x,y);}ctx.strokeStyle='#c6df8b20';ctx.stroke();}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(22,22);t.encoding=THREE.sRGBEncoding;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.anisotropy=4;return t;}
    buildTerrain(){
      const ground=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({map:this.groundTexture(),color:0xffffff,roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=false;this.scene.add(ground);
      // Forest creek, winding through the landscape.
      const points=[];for(let z=65;z>=-110;z-=3)points.push(new THREE.Vector3(19+Math.sin(z*.065)*9,.04,z));
      const vertices=[];for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],w=2.2;vertices.push(a.x-w,a.y,a.z,a.x+w,a.y,a.z,b.x-w,b.y,b.z,a.x+w,a.y,a.z,b.x+w,b.y,b.z,b.x-w,b.y,b.z);}
      const riverGeo=new THREE.BufferGeometry();riverGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));riverGeo.computeVertexNormals();this.scene.add(new THREE.Mesh(riverGeo,new THREE.MeshStandardMaterial({color:0x5faaa0,roughness:.35,metalness:.18,side:THREE.DoubleSide})));
      // Layered weathered rock spires around an open, traversable center.
      for(let i=0;i<78;i++){
        const side=i%3;let x,z;if(side===0){x=(this.rand()-.5)*200;z=-80-this.rand()*35;}else{x=(side===1?-1:1)*(52+this.rand()*40);z=(this.rand()-.65)*170;}
        const height=18+this.rand()*47,width=5+this.rand()*10;
        const geo=new THREE.CylinderGeometry(width*.28,width,height,5+Math.floor(this.rand()*3),4);
        const pos=geo.attributes.position;for(let j=0;j<pos.count;j++){const y=pos.getY(j);pos.setX(j,pos.getX(j)+Math.sin(y*.14+i)*width*.26);pos.setZ(j,pos.getZ(j)+Math.cos(y*.1+i)*width*.22);}geo.computeVertexNormals();
        const rock=this.mesh(geo,[0x777562,0x777763,0x88816a,0x686d5f][i%4],this.scene,x,height/2-.5,z);rock.rotation.y=this.rand()*6;rock.castShadow=false;
      }
      for(let i=0;i<180;i++){const x=(this.rand()-.5)*145,z=(this.rand()-.55)*165;if(Math.abs(x)<22&&z>-53&&z<28)continue;const rock=this.mesh(new THREE.DodecahedronGeometry(.5+this.rand()*2,0),[0x77725c,0x85816c,0x666e5c][i%3],this.scene,x,.3,z);rock.scale.set(1.4,.5+this.rand(),1);rock.rotation.y=this.rand()*6;this.softShadow(this.scene,x,z,rock.geometry.parameters.radius*3,rock.geometry.parameters.radius*2.5);}
      // Forest crystals, grass, and traces of an old survey camp.
      for(const [x,z] of [[-17,4],[29,-9],[-26,-34],[5,-53],[36,19],[-32,30],[4,-17]])this.crystals(x,z);
      const grassMat=new THREE.MeshStandardMaterial({color:0x549144,side:THREE.DoubleSide});const grassGeo=new THREE.ConeGeometry(.09,1,3);
      const grass=new THREE.InstancedMesh(grassGeo,grassMat,1500);const dummy=new THREE.Object3D();for(let i=0;i<1500;i++){dummy.position.set((this.rand()-.5)*130,.2,(this.rand()-.5)*150);dummy.rotation.set(this.rand()*.3,this.rand()*6,this.rand()*.5);dummy.scale.setScalar(.5+this.rand());dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);}this.scene.add(grass);
      const camp=new THREE.Group();this.mesh(new THREE.ConeGeometry(2.5,3.8,4),0xaaa280,camp,0,1.8,0).rotation.y=Math.PI/4;this.mesh(new THREE.CylinderGeometry(.07,.08,5),0x544632,camp,0,2.5,0);camp.position.set(-7,0,28);this.scene.add(camp);this.softShadow(camp,0,0,5,4);
      for(let i=0;i<8;i++){const r=this.mesh(new THREE.DodecahedronGeometry(.3),0x6f6b57,this.scene,-2+Math.cos(i)*.8,.15,26+Math.sin(i)*.8);r.scale.y=.6;}
      this.mesh(new THREE.ConeGeometry(.35,1.1,5),0xc38d48,this.scene,-2,.5,26);
    }
    crystals(x,z){const g=new THREE.Group();for(let j=0;j<5;j++){const h=1.4+this.rand()*3;const dx=(this.rand()-.5)*2.5,dz=(this.rand()-.5)*2;this.mesh(new THREE.CylinderGeometry(.3,.5,h,5),0x89877c,g,dx,h/2,dz);this.mesh(new THREE.ConeGeometry(.37,.9,5),0xe1dbc0,g,dx,h+.4,dz);}g.position.set(x,0,z);this.scene.add(g);this.softShadow(g,0,0,4,3);}
    makePlayer(){const g=new THREE.Group();
      this.legL=this.mesh(new THREE.CylinderGeometry(.16,.15,.85,7),0x353c32,g,-.25,.45,0);this.legR=this.mesh(new THREE.CylinderGeometry(.16,.15,.85,7),0x353c32,g,.25,.45,0);
      this.mesh(new THREE.SphereGeometry(.25,8,6),0x30372c,g,-.25,.12,-.12).scale.set(1,.7,1.4);this.mesh(new THREE.SphereGeometry(.25,8,6),0x30372c,g,.25,.12,-.12).scale.set(1,.7,1.4);
      this.mesh(new THREE.ConeGeometry(.85,1.85,7),0x8d4b32,g,0,1.25,.08);
      this.mesh(new THREE.SphereGeometry(.53,12,10),0xa85e3d,g,0,2.5,0);
      this.mesh(new THREE.SphereGeometry(.34,10,8),0xcfab75,g,0,2.45,-.29);
      this.mesh(new THREE.BoxGeometry(.65,.8,.35),0x594b32,g,0,1.65,.46);
      const strap=this.mesh(new THREE.BoxGeometry(.1,1.6,.07),0xc4aa6e,g,.17,1.38,.67);strap.rotation.z=-.45;
      const staff=this.mesh(new THREE.CylinderGeometry(.045,.06,3.1,6),0x706347,g,.8,1.55,0);staff.rotation.z=-.14;
      const ring=this.mesh(new THREE.TorusGeometry(.25,.06,6,12),0xc9b574,g,1.02,3.05,0);ring.rotation.y=.3;
      this.mesh(new THREE.OctahedronGeometry(.12),0xf0d68d,g,1.02,3.05,0);return g;
    }
    makeMonster(color){const g=new THREE.Group();
      const body=this.mesh(new THREE.SphereGeometry(1.4,9,7),color,g,0,1.6,0);body.scale.set(1.25,.65,1.7);
      for(let i=0;i<4;i++){const plate=this.mesh(new THREE.SphereGeometry(1.0,7,5),color,g,0,1.96,.9-i*.55);plate.scale.set(1.5,.5,.55);}
      this.mesh(new THREE.SphereGeometry(.8,8,6),0x4b523a,g,0,1.4,-2);
      for(const x of [-.36,.36]){this.mesh(new THREE.SphereGeometry(.095,8,6),0xf2d98f,g,x,1.55,-2.65);const horn=this.mesh(new THREE.ConeGeometry(.21,1.7,5),0xbdb08b,g,x*1.6,2.2,-2.1);horn.rotation.x=-.55;horn.rotation.z=-x*.5;}
      for(const side of [-1,1])for(let i=0;i<3;i++){const z=-1.15+i*1.1;const upper=this.mesh(new THREE.CylinderGeometry(.15,.2,1.05,5),color,g,side*1.5,1.1,z);upper.rotation.z=side*.6;const lower=this.mesh(new THREE.CylinderGeometry(.11,.08,1.1,5),0x414933,g,side*1.78,.48,z-.15);lower.rotation.x=-.2;this.mesh(new THREE.SphereGeometry(.2,7,5),0xbd9d5c,g,side*1.7,1.05,z);}
      const beacon=this.mesh(new THREE.OctahedronGeometry(.22),0xe6c884,g,0,4.5,0);beacon.name='beacon';g.userData.beacon=beacon;
      const ring=new THREE.Mesh(new THREE.RingGeometry(2.8,2.85,48),new THREE.MeshBasicMaterial({color:0xdcc789,transparent:true,opacity:.35,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.06;g.add(ring);return g;
    }
    makeParticles(){const positions=[];for(let i=0;i<130;i++)positions.push((this.rand()-.5)*100,1+this.rand()*15,(this.rand()-.5)*110);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));return new THREE.Points(geo,new THREE.PointsMaterial({color:0xf0d48c,size:.07,transparent:true,opacity:.7}));}
    resize(){const w=this.host.clientWidth,h=this.host.clientHeight;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h);}
    clearInput(){this.keys={};}
    setPaused(v){this.paused=v;this.clearInput();}
    nearest(){return this.monsters.filter(m=>!this.cleared.has(m.region.id)).sort((a,b)=>this.distance(a.region)-this.distance(b.region))[0];}
    distance(r){return Math.hypot(r.x-this.position.x,r.z-this.position.z);}
    seek(id){const m=id?this.monsters.find(m=>m.region.id===id&&!this.cleared.has(id)):this.nearest();if(m)this.target={x:m.region.x,z:m.region.z};return !!m;}
    rest(){this.position={x:0,z:22};this.target=null;this.clearInput();}
    clearMonster(id){this.cleared.add(id);this.monsters.find(m=>m.region.id===id).group.visible=false;}
    reset(){this.cleared=new Set(WB.store.state.cleared);this.monsters.forEach(m=>m.group.visible=!this.cleared.has(m.region.id));this.rest();}
    frame(now){requestAnimationFrame(this.frame);const dt=Math.min((now-this.last)/1000,.05);this.last=now;if(document.hidden)return;this.time+=dt;
      let moving=false;if(!this.paused){let dx=0,dz=0;if(this.target){dx=this.target.x-this.position.x;dz=this.target.z-this.position.z;}else{dx=Number(!!(this.keys.KeyD||this.keys.ArrowRight))-Number(!!(this.keys.KeyA||this.keys.ArrowLeft));dz=Number(!!(this.keys.KeyS||this.keys.ArrowDown))-Number(!!(this.keys.KeyW||this.keys.ArrowUp));}const length=Math.hypot(dx,dz);if(length>.1){const speed=this.target||this.keys.ShiftLeft||this.keys.ShiftRight?8:5;this.position.x=THREE.MathUtils.clamp(this.position.x+dx/length*dt*speed,-43,43);this.position.z=THREE.MathUtils.clamp(this.position.z+dz/length*dt*speed,-64,36);this.player.rotation.y=Math.atan2(-dx,-dz);moving=true;}
        const m=this.nearest();if(m&&this.distance(m.region)<5){this.target=null;this.paused=true;this.clearInput();this.onEncounter(m.region);}
      }
      this.player.position.set(this.position.x,moving?Math.sin(this.time*13)*.045:0,this.position.z);this.legL.rotation.x=moving?Math.sin(this.time*12)*.5:0;this.legR.rotation.x=-this.legL.rotation.x;
      const narrow=this.camera.aspect<1;const desired=new THREE.Vector3(this.position.x+(narrow?3:1),narrow?9.2:4.9,this.position.z+(narrow?17:17.5));this.camera.position.lerp(desired,1-Math.exp(-dt*4));this.camera.lookAt(this.position.x,narrow?1.5:1,this.position.z-(narrow?3:20));
      this.monsters.forEach((m,i)=>{m.group.position.y=Math.sin(this.time*1.5+i)*.04;m.group.userData.beacon.rotation.y=this.time;m.group.userData.beacon.position.y=4.5+Math.sin(this.time*2)*.2;});this.particles.rotation.y=this.time*.003;
      this.ecology.update(dt,this.paused);
      this.renderer.render(this.scene,this.camera);if(!this.lastMap||now-this.lastMap>130){this.drawMap(document.getElementById('minimap'));this.lastMap=now;}
    }
    drawMap(canvas,large=false){if(!canvas)return;const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);c.fillStyle='#53795b';c.fillRect(0,0,w,h);const pos=(x,z)=>[(x+50)/100*w,(z+72)/112*h];
      c.save();c.globalAlpha=.28;for(let i=0;i<14;i++){c.beginPath();for(let j=0;j<=50;j++){const y=j/50*h,x=i/13*w+Math.sin(j*.15+i)*w*.08;j?c.lineTo(x,y):c.moveTo(x,y);}c.strokeStyle=i%2?'#e0d5b1':'#454d40';c.lineWidth=1;c.stroke();}c.restore();
      c.strokeStyle='#9ccfc2';c.lineWidth=w*.034;c.beginPath();for(let z=40;z>=-72;z-=2){const [x,y]=pos(19+Math.sin(z*.065)*9,z);z===40?c.moveTo(x,y):c.lineTo(x,y);}c.stroke();
      c.strokeStyle='#dfd3a5';c.lineWidth=1;c.setLineDash([3,5]);c.beginPath();[[0,22],...WB.regions.map(r=>[r.x,r.z])].forEach(([x,z],i)=>{const p=pos(x,z);i?c.lineTo(...p):c.moveTo(...p);});c.stroke();c.setLineDash([]);
      for(const r of WB.regions){const [x,y]=pos(r.x,r.z);c.beginPath();c.arc(x,y,large?7:4,0,Math.PI*2);c.fillStyle=this.cleared.has(r.id)?'#c7cfb3':'#e2bd7e';c.fill();c.strokeStyle='#544f3d';c.stroke();if(large){c.fillStyle='#2e3c30';c.font='13px Microsoft YaHei';c.fillText(r.name,x+13,y+4);}}
      const [px,py]=pos(this.position.x,this.position.z);c.save();c.translate(px,py);c.fillStyle='#f9efd3';c.strokeStyle='#514f3e';c.beginPath();c.moveTo(0,-7);c.lineTo(-5,6);c.lineTo(0,3);c.lineTo(5,6);c.closePath();c.fill();c.stroke();c.restore();c.fillStyle='#efe6c8';c.font=`${large?14:10}px Georgia`;c.textAlign='center';c.fillText('N',w/2,large?21:15);c.textAlign='left';
    }
  };
})();
