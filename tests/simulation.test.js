import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaults,calculate,tankPressure,waterAtPressure,step} from '../src/simulation.js';
test('absolute pressure gas law and inverse tank relation',()=>{
 assert.ok(Math.abs(tankPressure(0)-.5)<1e-9);
 const full=waterAtPressure(2.8);assert.ok(full>7&&full<7.3);
 assert.ok(Math.abs(tankPressure(full)-2.8)<1e-9);
});
test('water and salt balances close in production',()=>{
 const s=calculate(defaults);const input=s.permeate+s.concentrate;
 assert.ok(Math.abs(input*defaults.tds-(s.permeate*s.productTds+s.concentrate*s.concentrateTds))<1e-9);
 assert.ok(s.recovery>0&&s.recovery<100);assert.ok(s.permeate>0);
});
test('tank backpressure and cold water reduce permeate',()=>{
 const base=calculate(defaults).permeate;
 assert.ok(calculate({...defaults,tankWater:6}).permeate<base);
 assert.ok(calculate({...defaults,temp:8}).permeate<base);
 assert.ok(calculate({...defaults,tds:1400}).permeate<base);
});
test('dry feed, leakage, power off and full tank cut all actuators',()=>{
 for(const scenario of ['dry','leak','off','full']){
  const s=calculate({...defaults,scenario});assert.equal(s.running,false);assert.equal(s.flushing,false);assert.equal(s.permeate,0);
 }
 assert.equal(calculate({...defaults,feed:.2,scenario:'flush'}).running,false);
});
test('flush bypass increases concentrate and reduces pressure',()=>{
 const a=calculate(defaults),b=calculate({...defaults,scenario:'flush'});
 assert.ok(b.concentrate>a.concentrate);assert.ok(b.membranePressure<a.membranePressure);
});
test('hysteresis retains stop until pressure falls to 2.0 bar',()=>{
 const full=waterAtPressure(2.8);let p={...defaults,scenario:'dispense',tankWater:full,hpsTripped:true};
 assert.equal(calculate(p).running,false);
 p={...p,tankWater:waterAtPressure(2.3)};assert.equal(calculate(p).running,false);
 p={...p,tankWater:waterAtPressure(1.99)};assert.equal(calculate(p).running,true);
});
test('time integration fills and shuts down, then dispensing drains tank',()=>{
 let p={...defaults,tankWater:0};for(let i=0;i<100000;i++)p=step(p,1);
 assert.ok(Math.abs(tankPressure(p.tankWater)-2.8)<1e-6);assert.equal(calculate(p).running,false);
 const before=p.tankWater;p=step({...p,scenario:'dispense'},10);assert.ok(p.tankWater<before);
});
