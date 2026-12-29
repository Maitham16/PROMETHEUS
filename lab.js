const Prometheus=(()=>{
    const list=(n,f)=>Array.from({length:n},(_,i)=>f(i))
    const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
    const gap=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
    const ticks=18
    function chamber(room=0){
        const air=[1,.94,.94,.94][room]
        const push=[[0,-.055,0],[.016,-.055,.009],[-.016,-.055,-.009],[0,-.055,0]][room]
        function watch(pair,steps){
            const path=pair.map(p=>p.slice())
            for(let t=2;t<=steps;t++){
                const a=path[t-2],b=path[t-1]
                const next=b.map((x,i)=>x+air*(x-a[i])+push[i])
                if(room===3){
                    next[0]+=(b[2]-a[2])*.14
                    next[2]-=(b[0]-a[0])*.14
                }
                path.push(next)
            }
            return path
        }
        return {watch}
    }
    const start=(a,v)=>[a,a.map((x,i)=>x+v[i])]
    const library=list(32,j=>{
        const w=i=>Math.sin((j+2)*i*.735)
        const a=[3*w(3),1.2+w(7),1.6*w(8)]
        return start(a,[.28*w(2),.12+.25*w(5),.18*w(11)])
    })
    const unknown=list(25,j=>start(
        [-4+j%5*.28,1.8-Math.floor(j/5)*.24,-1.7+j%3*.45],
        [.43-j%3*.052,.26+j%4*.04,.14+(j%5)*.013]))
    function agent(axis,shared=false){
        const dim=shared?7:3
        let w=Array(dim).fill(0)
        const memory=list(dim,i=>list(dim,j=>i===j?1e6:0))
        const read=pair=>shared?[1,...pair[0],...pair[1]]:
            [1,pair[0][axis],pair[1][axis]]
        const product=x=>memory.map(row=>dot(row,x))
        const guess=pair=>dot(w,read(pair))
        function doubt(pair){
            const x=read(pair)
            return dot(x,product(x))
        }
        function learn(pair,answer){
            const x=read(pair),p=product(x)
            const gain=p.map(v=>v/(1+dot(x,p)))
            const error=answer[axis]-guess(pair)
            w=w.map((a,i)=>a+gain[i]*error)
            for(let i=0;i<dim;i++)for(let j=0;j<dim;j++)
                memory[i][j]-=gain[i]*p[j]
        }
        return {guess,learn,doubt,weights:()=>w.slice()}
    }
    function team(shared=false){
        const agents=list(3,i=>agent(i,shared)),used=[]
        function pick(){
            let score=-Infinity,winner
            library.forEach((pair,j)=>{
                if(used.includes(j))return
                const value=agents.reduce((s,a)=>s+a.doubt(pair),0)
                if(value>score){
                    score=value
                    winner=j
                }
            })
            return winner
        }
        function probe(watch){
            const j=pick()
            if(j===undefined)return
            const pair=library[j]
            const guess=agents.map(a=>a.guess(pair))
            const answer=watch(pair,2)[2]
            agents.forEach(a=>a.learn(pair,answer))
            used.push(j)
            return {j,pair,guess,answer,error:gap(guess,answer)}
        }
        function forecast(pair){
            const path=pair.map(p=>p.slice())
            while(path.length<=ticks){
                const last=path.slice(-2)
                path.push(agents.map(a=>a.guess(last)))
            }
            return path
        }
        return {probe,forecast,weights:()=>agents.map(a=>a.weights()),used}
    }
    function trial(room=0,count=6,id=0,test=room,shared=false){
        const lab=chamber(room),crew=team(shared)
        const log=list(count,()=>crew.probe(lab.watch))
        const pair=unknown[id]
        const guess=crew.forecast(pair)
        const truth=chamber(test).watch(pair,ticks)
        const errors=truth.map((p,t)=>gap(p,guess[t]))
        return {pair,guess,truth,errors,log,weights:crew.weights(),
            error:errors.at(-1),max:Math.max(...errors)}
    }
    return {start,chamber,ticks,library,unknown,agent,team,trial,gap,dot}
})()
if(typeof module!=='undefined')module.exports=Prometheus
