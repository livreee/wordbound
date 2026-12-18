/* 丛林生态：独立的程序化植被与环境动物，无外部模型依赖。 */
(() => {
  WB.Ecology = class {
    constructor(world) {
      this.world = world;
      this.group = new THREE.Group();
      this.group.name = '丛林生态';
      world.scene.add(this.group);
      this.seed = 20261123;
      this.clock = 0;
      this.animals = [];
      this.batches = {};
      this.stats = { trees:0, shrubs:0, grass:0, reeds:0, flowers:0, deer:0, rabbits:0, birds:0 };
      this.buildPlants();
      this.buildAnimals();
    }
    random() {
      this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
      return this.seed / 4294967296;
    }
    riverX(z) { return 19 + Math.sin(z * .065) * 9; }
    routeDistance(x,z) {
      const points = [{x:0,z:22}, ...WB.regions];
      let min = Infinity;
      for (let i=1;i<points.length;i++) {
        const a=points[i-1], b=points[i], dx=b.x-a.x, dz=b.z-a.z;
        const t=THREE.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);
        min=Math.min(min,Math.hypot(x-a.x-t*dx,z-a.z-t*dz));
      }
      return min;
    }
    clearForPlant(x,z,large=false) {
      return Math.abs(x-this.riverX(z))>3.3 && this.routeDistance(x,z)>(large?4.7:2.1)
        && WB.regions.every(r=>Math.hypot(x-r.x,z-r.z)>(large?7:5.5))
        && Math.hypot(x,z-22)>6 && Math.hypot(x+7,z-28)>4;
    }
    addInstance(key,geometry,color,x,y,z,sx=1,sy=sx,sz=sx,rotation=0) {
      if (!this.batches[key]) this.batches[key]={geometry,color,transforms:[]};
      this.batches[key].transforms.push({x,y,z,sx,sy,sz,rotation});
    }
    flush() {
      const dummy=new THREE.Object3D();
      for (const [name,batch] of Object.entries(this.batches)) {
        const mesh=new THREE.InstancedMesh(batch.geometry,this.world.mat(batch.color),batch.transforms.length);
        mesh.name=name;
        for (let i=0;i<batch.transforms.length;i++) {
          const t=batch.transforms[i];
          dummy.position.set(t.x,t.y,t.z);dummy.rotation.set(0,t.rotation,0);dummy.scale.set(t.sx,t.sy,t.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate=true;
        this.group.add(mesh);
      }
      this.batches={};
    }
    buildPlants() {
      const trunk=new THREE.CylinderGeometry(.12,.22,1,5);
      const branch=new THREE.CylinderGeometry(.055,.13,1,5);
      const foliage=new THREE.IcosahedronGeometry(1,0);
      const blade=new THREE.ConeGeometry(.14,1,3);
      const stem=new THREE.CylinderGeometry(.024,.035,1,4);
      const flower=new THREE.IcosahedronGeometry(.1,0);
      const conifer=new THREE.ConeGeometry(1,2.1,6);
      const reedHead=new THREE.CylinderGeometry(.075,.06,.32,5);
      // 矮金合欢树冠及柏树，林地集中于侧坡与溪流两岸。
      const trees=[[-13,13],[-22,2],[-20,-15],[8,3],[34,8],[35,-15],[-30,-39],[0,-37],[28,-50]];
      for(let i=0;i<120&&trees.length<43;i++) {
        const x=this.random()*94-47,z=this.random()*106-70;
        if(this.clearForPlant(x,z,true)&&trees.every(([a,b])=>Math.hypot(x-a,z-b)>6))trees.push([x,z]);
      }
      trees.forEach(([x,z],i)=>{
        if(!this.clearForPlant(x,z,true))return;
        const height=3.8+this.random()*3.1,scale=1.15+this.random()*.75;
        this.addInstance('树干',trunk,0x6b6241,x,height/2,z,scale,height,scale);
        if(i%4===0) {
          for(let j=0;j<3;j++)this.addInstance('柏树',conifer,0x31754b,x,height*.75+j*.8,z,scale*(1.25-j*.22),scale,scale*(1.25-j*.22));
        }else {
          for(let j=0;j<3;j++) {
            const angle=j*2.1+i,dx=Math.cos(angle)*scale*.9,dz=Math.sin(angle)*scale*.9;
            this.addInstance('枝干',branch,0x6b6241,x+dx*.65,height*.8,z+dz*.65,.8,height*.45,.8);
            this.addInstance('树冠'+i%3,foliage,[0x4d9c58,0x77ad58,0x378053][i%3],x+dx,height+.2+j*.16,z+dz,scale*1.65,scale*.62,scale*1.35,angle);
          }
        }
        this.stats.trees++;
      });
      for(let i=0;i<220;i++) {
        const x=this.random()*91-45,z=this.random()*104-69;
        if(!this.clearForPlant(x,z))continue;
        const size=.45+this.random()*.8;
        for(let j=0;j<3;j++)this.addInstance('灌木'+i%3,foliage,[0x57934e,0x3d7c4e,0x87aa58][i%3],x+(j-1)*size*.55,size*.45,z+Math.sin(j)*size*.4,size*.8,size*.65,size*.8);
        this.stats.shrubs++;
      }
      // 成簇野草与野花；主路径保留低矮的绿色草坪。
      for(let i=0;i<780;i++) {
        const x=this.random()*98-49,z=this.random()*114-73;
        if(!this.clearForPlant(x,z))continue;
        for(let j=0;j<7;j++) {
          const dx=x+(this.random()-.5)*1.6,dz=z+(this.random()-.5)*1.6,h=.45+this.random()*.8;
          this.addInstance('野草'+i%3,blade,[0x6baa4f,0x8ab95b,0x498a48][i%3],dx,h/2,dz,.85,h,.85,this.random()*6.28);this.stats.grass++;
        }
        if(i%3===0)for(let j=0;j<3;j++) {
          const dx=x+this.random()-.5,dz=z+this.random()-.5,h=.4+this.random()*.25;
          this.addInstance('花茎',stem,0x6b8051,dx,h/2,dz,1,h,1);
          this.addInstance('野花'+i%2,flower,i%2?0xd2b86d:0xd9cfaa,dx,h,dz,1.2,.6,1.2);
          this.stats.flowers++;
        }
      }
      for(let i=0;i<290;i++) {
        const z=this.random()*110-65,x=this.riverX(z)+(i%2?1:-1)*(2.7+this.random()*1.9);
        if(this.routeDistance(x,z)<3||WB.regions.some(r=>Math.hypot(x-r.x,z-r.z)<6))continue;
        const h=.7+this.random()*.8;
        this.addInstance('芦苇茎',stem,0x8b8e53,x,h/2,z,1,h,1);
        this.addInstance('芦苇穗',reedHead,0xb9a47a,x,h,z,1,1,1);
        this.addInstance('芦苇叶',blade,0x83935e,x+.1,h*.27,z,.75,h*.6,.75);
        this.stats.reeds++;
      }
      this.flush();
    }
    part(parent,geometry,color,x,y,z,sx=1,sy=sx,sz=sx) {
      const mesh=this.world.mesh(geometry,color,parent,x,y,z);mesh.scale.set(sx,sy,sz);return mesh;
    }
    deer(x,z,index) {
      const g=new THREE.Group(),fur=index%2?0xa49167:0xb39e76;
      const body=new THREE.IcosahedronGeometry(1,1),leg=new THREE.CylinderGeometry(.065,.045,.8,5);
      this.part(g,body,fur,0,1.1,0,.4,.45,.8);
      this.part(g,body,fur,0,1.55,-.55,.22,.56,.23);
      this.part(g,body,fur,0,1.99,-.7,.23,.23,.35);
      this.part(g,body,0x59533f,0,1.94,-1,.13,.1,.1);
      for(const side of [-1,1]) {
        const ear=this.part(g,new THREE.ConeGeometry(.13,.4,4),fur,side*.23,2.22,-.62);ear.rotation.z=side*-.55;
        this.part(g,new THREE.SphereGeometry(.038,5,4),0x282e23,side*.2,2.04,-.84);
        if(index%2===0){const horn=this.part(g,new THREE.CylinderGeometry(.025,.05,.62,5),0x807052,side*.12,2.45,-.53);horn.rotation.z=-side*.3;}
      }
      const legs=[];for(const side of [-1,1])for(const end of [-1,1])legs.push(this.part(g,leg,0x6d6049,side*.25,.45,end*.47));
      this.part(g,body,0xe3d7b6,0,1.25,.8,.17,.15,.2);
      g.position.set(x,0,z);this.group.add(g);this.animals.push({group:g,kind:'deer',x,z,index,legs,radius:1.7,speed:.18});this.stats.deer++;
    }
    rabbit(x,z,index) {
      const g=new THREE.Group(),fur=index%2?0xc7c0a6:0x9e9b81,sphere=new THREE.IcosahedronGeometry(1,1);
      this.part(g,sphere,fur,0,.32,0,.27,.3,.4);
      this.part(g,sphere,fur,0,.56,-.29,.22,.22,.24);
      for(const side of [-1,1]) {
        const ear=this.part(g,sphere,fur,side*.11,.94,-.22,.07,.32,.07);ear.rotation.z=-side*.2;
        this.part(g,sphere,0x454c38,side*.17,.6,-.43,.027,.027,.027);
        this.part(g,sphere,fur,side*.2,.12,.14,.14,.11,.23);
      }
      this.part(g,sphere,0xe0d8c1,0,.4,.4,.12,.12,.12);
      g.position.set(x,0,z);this.group.add(g);this.animals.push({group:g,kind:'rabbit',x,z,index,radius:1.1,speed:.3});this.stats.rabbits++;
    }
    bird(x,z,index) {
      const g=new THREE.Group(),body=new THREE.ConeGeometry(.12,.7,5);
      this.part(g,body,0x535f49,0,0,0).rotation.x=-Math.PI/2;
      const wings=[];
      for(const side of [-1,1]) {
        const pivot=new THREE.Group();g.add(pivot);
        const wing=this.part(pivot,new THREE.ConeGeometry(.2,.95,3),0x6e785c,side*.45,0,0);
        wing.rotation.z=-side*Math.PI/2;wing.scale.z=.3;wings.push(pivot);
      }
      this.group.add(g);this.animals.push({group:g,kind:'bird',x,z,index,wings,radius:8+index,speed:.12});this.stats.birds++;
    }
    buildAnimals() {
      [[-10,7],[-13,5],[6,-11],[9,-12],[-29,-39],[31,-30]].forEach(([x,z],i)=>this.deer(x,z,i));
      [[5,13],[8,14],[-14,16],[-19,-9],[3,-27],[33,3],[-27,-51],[5,-56]].forEach(([x,z],i)=>this.rabbit(x,z,i));
      [[-10,-13],[8,-30],[25,-42],[-25,-45],[0,-60]].forEach(([x,z],i)=>this.bird(x,z,i));
    }
    update(dt,paused) {
      if(paused)return;
      this.clock+=dt;
      for(const a of this.animals) {
        const phase=this.clock*a.speed+a.index*1.7;
        a.group.position.x=a.x+Math.sin(phase)*a.radius;
        a.group.position.z=a.z+Math.cos(phase)*a.radius*.6;
        a.group.rotation.y=Math.atan2(-Math.cos(phase),Math.sin(phase)*.6);
        if(a.kind==='bird') {
          a.group.position.y=9+a.index*.85+Math.sin(phase*2)*.6;
          a.wings.forEach((w,i)=>w.rotation.z=Math.sin(this.clock*5+a.index)*.35*(i?1:-1));
        }else if(a.kind==='rabbit') {
          a.group.position.y=Math.max(0,Math.sin(this.clock*4+a.index))*.14;
        }else {
          a.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(this.clock*2+a.index+(i%3?Math.PI:0))*.2);
        }
      }
    }
  };
})();
