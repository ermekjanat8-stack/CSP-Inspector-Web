import {report} from '../analyzer.mjs';
import {infer} from '../ml-core.mjs';
import model from '../ml/model.json' with { type: 'json' };

export function browserAudit({mode,policy,reportOnly,enforced,observation}) {
 if(mode!=='text' && mode!=='headers') throw Error('Проверка URL требует локального Node.js-сервера. Здесь доступен аудит текста CSP.');
 const result=mode==='headers'?report(enforced,observation):report(reportOnly?[]:[policy],reportOnly?[policy]:[]);
 const counts=new Map(); return {...result,mlInfo:{version:model.version,algorithm:'Логистическая регрессия · 23 признака',evaluation:model.evaluation},policies:result.policies.map(p=>{
  const key=p.mode+":"+p.raw; const count=counts.get(key)||0; counts.set(key,count+1); const id=key+":"+count; const ml=infer(model,p.raw);
  const ruleClass=p.findings.some(f=>f.level==='high')?'high':p.findings.some(f=>['medium','low'].includes(f.level))?'review':'lower';
  return {...p,id,ml:{...ml,ruleClass,disagrees:ml.status==='ok'&&ml.class!==ruleClass}};
 })};
}



