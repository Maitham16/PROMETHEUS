function Chamber(canvas){
    const T=THREE,E=Prometheus,scene=new T.Scene()
    const cam=new T.PerspectiveCamera(36,1,.05,110)
    const gl=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
    gl.setPixelRatio(Math.min(2,devicePixelRatio))
    scene.background=new T.Color(0x0b1021)
    const sun=new T.DirectionalLight(0xffefd7,2.4)
    sun.position.set(6,9,3)
    scene.add(sun,new T.HemisphereLight(0xe4fdff,0x8991ff,1.92))
    const temp=new T.Object3D(),color=new T.Color()
    const basic=new T.MeshBasicMaterial()
    const gloss=new T.MeshStandardMaterial({roughness:.27,metalness:.22})
    const objects=[]
    function part(shape,count,material=basic){
        const g=new T.InstancedMesh(shape,material,count)
        g.frustumCulled=false
        g.count=0
        objects.push(g)
        scene.add(g)
        return g
    }
    const box=part(new T.BoxGeometry(),280,gloss)
    const ball=new T.SphereGeometry(1,16,12)
    const rod=new T.CylinderGeometry(1,1,1,12)
    const torus=new T.TorusGeometry(1,.12,8,36)
    const points=part(ball,100)
    const lines=part(rod,340)
    const rings=part(torus,70)
    const cage=part(torus,5,gloss)
    const halo=new T.MeshBasicMaterial({transparent:true,opacity:.2,
        blending:T.AdditiveBlending,depthWrite:false})
    const beams=part(rod,130,halo)
    const fog=part(ball,100,halo)
    const gem=part(new T.IcosahedronGeometry(1,0),2,gloss)
    const Y=new T.Vector3(0,1,0)
    function put(g,c,x,y,z,w,h=w,d=w,r=0,a=0,b=0){
        temp.position.set(x,y,z)
        temp.scale.set(w,h,d)
        temp.rotation.set(r,a,b)
        save(g,c)
    }
    function save(g,c){
        temp.updateMatrix()
        g.setColorAt(g.count,color.set(c))
        g.setMatrixAt(g.count++,temp.matrix)
    }
    function line(p,q,c,r,shine=false){
        const v=new T.Vector3().fromArray(q).sub(new T.Vector3().fromArray(p))
        const h=v.length()
        if(h<1e-8)return
        temp.position.fromArray(p.map((x,i)=>(x+q[i])/2))
        temp.quaternion.setFromUnitVectors(Y,v.normalize())
        temp.scale.set(r,h,r)
        save(lines,c)
        if(shine){
            temp.scale.set(r*3.1,h,r*3.1)
            save(beams,c)
        }
    }
    const violet=0xc39aff,cyan=0x40f4fa,gold=0xffbf43
    const grid=0x33486c,frame=0x6989c0
    const safe=p=>p.every(x=>Number.isFinite(x)&&Math.abs(x)<8)
    function platform(){
        put(box,0x1a294b,0,-4.59,0,12.4,.32,10.4)
        put(box,0x17223a,0,-4.91,0,11.8,.34,9.8)
        for(let x=-6;x<=6;x++){
            const c=x===0?frame:grid
            line([x,-4.41,-5],[x,-4.41,5],c,.012)
            line([x,-4.41,-5],[x,5,-5],c,.009)
        }
        for(let z=-5;z<=5;z++)
            line([-6,-4.41,z],[6,-4.41,z],z?grid:frame,.012)
        for(let y=-4;y<=5;y++)
            line([-6,y,-5],[6,y,-5],y?grid:frame,.011)
        for(let i=-30;i<=30;i++)
            put(box,frame,i/5,-4.4,5.08,.015,.04,i%5?.1:.22)
        for(const x of [-6,6]){
            line([x,-4.4,-5],[x,5,-5],frame,.027)
            put(points,cyan,x,5,-5,.083)
            put(box,0x7584b0,x,-4.63,5,.31,.62,.34)
        }
    }
    function specimen(p,t){
        if(!safe(p))return
        put(gem,0xff842d,...p,.266,.266,.266,t*.9,t*.6)
        put(fog,gold,...p,.51)
        put(cage,gold,...p,.387,.387,.387,t*.71,t*.35)
        put(cage,0xffe584,...p,.463,.463,.463,t*.68+1.57,-t*.58)
        if(p[1]>-4.4){
            const q=[p[0],-4.36,p[2]]
            put(rings,gold,...q,.29,.29,.29,Math.PI/2)
            line(p,q,0x95784f,.012)
        }
    }
    function predict(path){
        path.forEach((p,i)=>{
            if(!safe(p))return
            const c=i<2?gold:violet
            const r=i===E.ticks?.18:.105
            put(rings,c,...p,r,r,r)
            put(fog,c,...p,r*1.73)
            if(i<2)put(points,gold,...p,.073)
            if(i&&safe(path[i-1]))line(path[i-1],p,c,.017,true)
        })
    }
    const mix=(p,q,u)=>p.map((x,i)=>x+(q[i]-x)*u)
    function actual(path,t){
        const k=Math.floor(t)
        for(let i=1;i<=k;i++){
            const p=path[i]
            line(path[i-1],p,cyan,.035,true)
            put(points,cyan,...p,.064)
        }
        const p=mix(path[k],path[Math.min(k+1,E.ticks)],t-k)
        line(path[k],p,cyan,.035,true)
        return p
    }
    function error(p,q){
        if(!safe(p)||E.gap(p,q)<.02)return
        for(let j=0;j<20;j++){
            const a=mix(p,q,j/20),b=mix(p,q,(j+.51)/20)
            line(a,b,0xff4864,.033,true)
        }
        put(points,0xff4864,...p,.123)
    }
    function probe(row,t){
        const [p,q]=row.pair
        line(p,q,gold,.044,true)
        put(points,gold,...p,.117)
        put(points,gold,...q,.117)
        line(q,row.answer,cyan,.049,true)
        put(points,cyan,...row.answer,.145)
        put(rings,violet,...row.guess,.235,.235,.235,0,t*.7)
        error(row.guess,row.answer)
    }
    let pose,drag
    function view(k){
        pose={room:[.52,.38,24],front:[0,.04,21],
            above:[.02,1.54,23]}[k].slice()
    }
    view('room')
    function draw(run,shown,t,clock,example){
        for(const g of objects)g.count=0
        platform()
        if(example)probe(example,clock)
        else{
            predict(run.guess)
            const p=shown?actual(run.truth,t):run.pair[1]
            specimen(p,clock)
            if(shown&&t>=E.ticks)error(run.guess.at(-1),p)
        }
        for(const g of objects)if(g.count){
            g.instanceMatrix.needsUpdate=true
            g.instanceColor.needsUpdate=true
        }
        const w=canvas.clientWidth,h=canvas.clientHeight,r=gl.getPixelRatio()
        if(!w||!h)return
        if(Math.abs(w*r-canvas.width)>1||Math.abs(h*r-canvas.height)>1)
            gl.setSize(w,h,false)
        const [x,y,z]=example?mix(example.guess,example.answer,.5):[0,0,0]
        cam.aspect=w/h
        cam.updateProjectionMatrix()
        const [u,v,d]=pose
        const scale=example?Math.max(.24,E.gap(example.guess,example.answer)/6):1
        const dist=d*scale*Math.max(1,1.2/cam.aspect)
        const a=dist*Math.cos(v)
        cam.position.set(x+a*Math.sin(u),y+dist*Math.sin(v),z+a*Math.cos(u))
        cam.lookAt(x,y,z)
        gl.render(scene,cam)
    }
    canvas.onpointerdown=e=>{
        canvas.setPointerCapture(e.pointerId)
        drag={x:e.clientX,y:e.clientY,a:pose[0],b:pose[1]}
    }
    canvas.onpointermove=e=>{
        if(!drag)return
        pose[0]=drag.a-(e.clientX-drag.x)*.007
        pose[1]=Math.min(1.56,Math.max(-.15,drag.b+(e.clientY-drag.y)*.006))
    }
    canvas.onpointerup=canvas.onpointercancel=()=>drag=null
    canvas.onwheel=e=>{
        e.preventDefault()
        pose[2]=Math.min(58,Math.max(6,pose[2]*Math.exp(e.deltaY*.001)))
    }
    return {view,draw}
}
