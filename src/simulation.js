// Educational, quasi-steady model. Pressures in bar(g), volumes in L, flows L/min.
// Explicit assumptions are exposed in the interface. This is not a sizing tool.
export const defaults={feed:2.5,temp:25,tds:350,precharge:.5,volume:12,tankWater:4,fouling:0,rejection:98,scenario:'produce'};
export function tankPressure(water,precharge=.5,volume=12){
  return Math.max(precharge,(precharge+1.01325)*volume/Math.max(.1,volume-water)-1.01325);
}
export function waterAtPressure(pressure,precharge=.5,volume=12){
  return Math.max(0,volume*(1-(precharge+1.01325)/(pressure+1.01325)));
}
export function calculate(p){
  const pressure=tankPressure(p.tankWater,p.precharge,p.volume);
  const supply=p.feed>=.3 && p.scenario!=='dry';
  const safety=p.scenario!=='leak'&&p.scenario!=='off';
  const high=p.scenario==='full'||pressure>=2.8-1e-7||(p.hpsTripped&&pressure>2);
  const running=supply&&safety&&!high;
  const flushing=p.scenario==='flush'&&running;
  const dp=.12+p.fouling*.65;
  const membranePressure=running?(flushing?2.2:Math.max(2.4,5.8-dp)):0;
  // NaCl-equivalent dilute solution approximation at 25 C: ~0.00085 bar/ppm.
  const osmotic=.00085*p.tds*(p.temp+273.15)/298.15;
  const ndp=Math.max(0,membranePressure-pressure-osmotic);
  const tcf=Math.exp(2640*(1/298.15-1/(p.temp+273.15)));
  const permeate=running?(flushing?.008:.045*ndp*tcf*(1-p.fouling*.6)):0;
  const concentrate=running?(flushing?.95:.36*Math.sqrt(Math.max(.01,membranePressure)/5.6)):0;
  const demand=p.scenario==='dispense'?Math.min(.75,Math.max(0,(pressure-.2)*.36)):0;
  const recovery=permeate+concentrate>0?permeate/(permeate+concentrate)*100:0;
  const productTds=p.tds*(1-p.rejection/100);
  const concentrateTds=concentrate>0?((permeate+concentrate)*p.tds-permeate*productTds)/concentrate:0;
  return {pressure,supply,safety,high,running,flushing,dp,membranePressure,osmotic,ndp,tcf,permeate,concentrate,demand,recovery,productTds,concentrateTds,tankDelta:permeate-demand};
}
export function step(p,dt){
  const s=calculate(p);let water=p.tankWater+s.tankDelta*dt/60;
  water=Math.max(0,Math.min(waterAtPressure(2.8,p.precharge,p.volume),water));
  const pressure=tankPressure(water,p.precharge,p.volume);
  return {...p,tankWater:water,hpsTripped:pressure>=2.8-1e-7?true:pressure<=2?false:!!p.hpsTripped};
}
