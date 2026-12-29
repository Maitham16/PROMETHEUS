const E=Prometheus
const $=id=>document.getElementById(id)
const text=(k,v)=>$(k).textContent=v
const on=(k,v)=>$(k).classList.toggle('on',v)
const chamber=Chamber($('stage'))
const rooms=['Still','East','West','Vortex']
const axes=['X','Y','Z']
let lab=0,test=0,shared=false,run
let count=2,id=0,t,playing,shown,example,last
function runLab(){
    run=E.trial(lab,count,id,test,shared)
    $('count').value=count
    $('object').value=id+1
    hide()
}
function hide(){
    playing=shown=example=false
    t=1
    show()
}
function number(v){
    return v>=1000?v.toExponential(2):v.toFixed(5)
}
const fixed=v=>Math.abs(v)<.0005?'0.000':v.toFixed(3)
const names=()=>shared?['Bias','X₀','Y₀','Z₀','X₁','Y₁','Z₁']:
    ['Bias','First','Second']
function rules(){
    const html=run.weights.map((row,i)=>{
        const a=shared?[row[0],row[i+1],row[i+4]]:row
        return axes[i]+' '+a.map(x=>'<span>'+fixed(x)+'</span>').join('')
    })
    $('formula').innerHTML='<strong>Axis · Bias / First / Second'+
        (shared?' + others':'')+'</strong><br>'+html.join('<br>')
}
function show(){
    for(let i=0;i<4;i++){
        on('lab'+i,lab===i)
        on('test'+i,test===i)
    }
    on('private',!shared)
    on('shared',shared)
    text('total',count)
    text('id',id+1)
    $('one').disabled=count>=E.library.length
    $('focus').disabled=!count
    rules()
    const done=t===E.ticks&&shown
    text('miss',done?number(run.error):'—')
    text('max',done?number(run.max):'—')
    text('tick',Math.floor(t))
    $('time').value=Math.floor(t)
    text('play',playing?'Pause':done?'Replay':'Play')
    text('reveal',done?'Replay':'Release')
    const a=run.log.at(-1)
    text('focus',example?'Mystery object':'Latest probe')
    text('over','Train '+rooms[lab]+'  /  Test '+rooms[test])
    text('title',example?'Probe '+(a.j+1):'Object '+(id+1))
    const outside=run.guess.some(p=>p.some(x=>Math.abs(x)>=8))
    text('status',example?'One tick · Miss '+number(a.error):
        outside?'Forecast off scale · Full error counted':
        shown?'':'Prediction locked · Two known positions')
}
$('focus').onclick=()=>{
    if(example)return hide()
    playing=false
    example=true
    show()
}
for(let i=0;i<4;i++){
    $('lab'+i).onclick=()=>{
        lab=test=i
        runLab()
    }
    $('test'+i).onclick=()=>{
        test=i
        runLab()
    }
}
$('private').onclick=()=>{shared=false;runLab()}
$('shared').onclick=()=>{shared=true;runLab()}
function train(n){
    count=Math.min(E.library.length,Math.max(0,n))
    runLab()
}
$('count').oninput=e=>train(+e.target.value)
$('one').onclick=()=>train(count+1)
$('reset').onclick=()=>train(0)
$('train').onclick=()=>train(12)
$('object').oninput=e=>{
    id=+e.target.value-1
    runLab()
}
function go(u,play=false){
    example=false
    shown=true
    t=Math.min(E.ticks,Math.max(1,u))
    playing=play&&t<E.ticks
    show()
}
function release(){
    last=performance.now()
    go(1,true)
}
$('blind').onclick=hide
$('reveal').onclick=release
$('play').onclick=()=>{
    last=performance.now()
    go(t===E.ticks?1:t,!playing)
}
$('time').oninput=e=>go(+e.target.value)
$('step').onclick=()=>go(Math.floor(t)+1)
$('end').onclick=()=>go(E.ticks)
const views=['room','front','above']
for(const k of views)$(k).onclick=()=>{
    chamber.view(k)
    for(const j of views)on(j,j===k)
}
function popup(subject,body){
    playing=false
    show()
    text('subject',subject)
    $('notes').hidden=!!body
    $('report').innerHTML=body||''
    $('modal').showModal()
}
function table(head,rows,active=-1){
    const labels=head.map(k=>'<th>'+k+'</th>').join('')
    const data=rows.map((row,i)=>{
        const cells=row.map(x=>'<td>'+x+'</td>').join('')
        return '<tr class="'+(i===active?'selected':'')+'">'+cells+'</tr>'
    })
    return '<table><tr>'+labels+'</tr>'+data.join('')+'</table>'
}
$('help').onclick=()=>popup('Inside the chamber')
$('log').onclick=()=>{
    const rows=run.log.map((a,i)=>[i+1,a.j+1,
        a.guess.map(fixed).join(' '),a.answer.map(fixed).join(' '),number(a.error)])
    popup('Probe log',table(['Step','ID','Prediction','Observed','Miss'],rows,count-1))
}
$('weights').onclick=()=>{
    const rows=run.weights.map((a,i)=>[axes[i],...a.map(fixed)])
    const notes='Each row predicts the next reading. Multiply each input by its weight, then add the bias.'
    popup('Learned rules',table(['Axis',...names()],rows)+'<p>'+notes+'</p>')
}
$('batch').onclick=()=>{
    const rows=[]
    let worst=0
    E.unknown.forEach((p,i)=>{
        const v=E.trial(lab,count,i,test,shared)
        worst=Math.max(worst,v.max)
        rows.push([i+1,number(v.error),number(v.max)])
    })
    popup('25 objects · Worst '+number(worst),table(
        ['Object','Final miss','Worst miss'],rows,id))
}
$('csv').onclick=()=>{
    const rows=['lab,test,shared,probes,object,tick,x,y,z,actualX,actualY,actualZ,error']
    run.guess.forEach((p,i)=>{
        const values=[lab,test,+shared,count,id+1,i,...p]
        if(i<=Math.floor(t)&&!example)values.push(...run.truth[i],run.errors[i])
        else values.push('','','','')
        rows.push(values.join())
    })
    const a=document.createElement('a')
    a.download='prometheus-'+(id+1)+'.csv'
    a.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}))
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function frame(now){
    if(playing){
        const dt=Math.max(0,Math.min(100,now-last))
        last=now
        go(t+dt/200,true)
    }
    chamber.draw(run,shown,t,now/1000,example&&run.log.at(-1))
    requestAnimationFrame(frame)
}
$('room').click()
runLab()
requestAnimationFrame(frame)
