const test=require('node:test')
const assert=require('node:assert/strict')
const E=require('./lab.js')
const close=(a,b,tol=1e-4)=>assert.ok(Math.abs(a-b)<tol)
test('Three sensors start with no fitted weights',()=>{
    assert.deepEqual(E.team().weights(),Array(3).fill([0,0,0]))
    assert.deepEqual(E.team(true).weights(),Array(3).fill(Array(7).fill(0)))
})
test('No held-out pair belongs to the probe library',()=>{
    const known=new Set(E.library.map(a=>JSON.stringify(a)))
    assert.equal(known.size,32)
    assert.equal(E.unknown.length,25)
    for(const a of E.unknown)assert.ok(!known.has(JSON.stringify(a)))
})
test('Each probe asks for only one new sample and the library is not reused',()=>{
    const a=E.team()
    let calls=0
    const watch=(pair,t)=>{
        assert.equal(t,2)
        assert.ok(E.library.includes(pair))
        calls++
        return E.chamber().watch(pair,t)
    }
    for(let i=0;i<32;i++)a.probe(watch)
    assert.equal(calls,32)
    assert.equal(new Set(a.used).size,32)
    assert.equal(a.probe(watch),undefined)
    assert.deepEqual(a.used.slice(0,4),[13,17,11,14])
})
test('An observation reduces uncertainty about its own inputs',()=>{
    const a=E.agent(0),p=E.library[1]
    const before=a.doubt(p)
    a.learn(p,[1,0,0])
    assert.ok(a.doubt(p)<before)
    close(a.guess(p),1)
})
test('After four experiments Still recovers the vertical recurrence',()=>{
    const r=E.trial(0,4)
    for(const [i,n] of [-.055,-1,2].entries())close(r.weights[1][i],n,.001)
    close(r.error,.00261,.00001)
    assert.ok(E.trial(0,3).error>3)
})
test('The forecast uses a copy of the input and receives no further observations',()=>{
    const a=E.team()
    for(let j=0;j<12;j++)a.probe(E.chamber().watch)
    const p=E.unknown[0],before=JSON.stringify(p)
    const forecast=a.forecast(p)
    assert.equal(forecast.length,19)
    assert.deepEqual(forecast.slice(0,2),p)
    assert.notEqual(forecast[0],p[0])
    assert.equal(JSON.stringify(p),before)
})
test('Switching only the test chamber preserves both the prediction and fitted model',()=>{
    const a=E.trial(1,12),b=E.trial(1,12,0,2)
    assert.deepEqual(a.weights,b.weights)
    assert.deepEqual(a.guess,b.guess)
    assert.ok(b.error>4)
    assert.ok(a.error<.001)
})
test('All 25 independent starting pairs in each uncoupled room stay within tolerance',()=>{
    for(let k=0;k<3;k++)for(let j=0;j<25;j++)assert.ok(E.trial(k,12,j).max<.001)
})
test('Sharing inputs resolves a coupling that independent learners cannot see',()=>{
    assert.ok(E.trial(3,32).error>5)
    const q=E.trial(3,12,0,3,true)
    close(q.weights[0][3],-.14)
    close(q.weights[0][6],.14)
    for(let j=0;j<25;j++)assert.ok(E.trial(3,12,j,3,true).max<.0003)
})
test('All available budgets return finite paths including large off-scale forecasts',()=>{
    for(const shared of [false,true])for(let n=0;n<=32;n++){
        const a=E.trial(3,n,0,3,shared)
        assert.ok(a.guess.flat().every(Number.isFinite))
        assert.ok(a.max>=a.error)
    }
})
