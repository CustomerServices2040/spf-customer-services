'use strict';
window.Sabla=(()=>{
const tables=['السبلة','الرؤية','الوفاق','البرزة','المشورة','العريش'];
const stages=['التوجيه','التخطيط الأولي','المتغير المفاجئ','الاعتماد','الاستخلاص'];
const minutes=30;
const tasks=[
['نطاق الخدمة','تثبيت المتطلبات والمسؤوليات والمرجعية المعتمدة',[],0],
['التجهيز التقني','حصر الجاهزية وتجهيز بيئة العمل وفق المعلومات الأولية',[],0],
['استمرارية الأعمال','تقييم المخاطر وحماية الخدمات القائمة وتحديد التصعيد',[],0],
['الإجراءات','إجراءات معتمدة ومسار استقبال ومعالجة الطلبات',[1]],
['الاختبار التقني','اختبار الأنظمة والصلاحيات والأمن وفق المتطلبات',[1,2]],
['التأهيل','توجيه الموظفين وفق الإجراءات المعتمدة',[4]],
['التواصل','رسائل موحدة وشروط وقنوات الخدمة',[4]],
['الجاهزية والإسناد','مراجعة الجاهزية التقنية والإجرائية وآلية الدعم والتصعيد',[4,5]],
['أسئلة شائعة موسعة','مسودة إضافية قابلة للتأجيل',[]],
['اختبارات إضافية','بعد التجهيز التقني',[2]],
['مواد تدريبية موسعة','إعداد أولي بعد تحديد النطاق',[1]],
['لوحة متابعة إضافية','بعد الاختبار',[5]]];
const roles=['مالك الخدمة','التقنية','التشغيل وخدمات المتعاملين','الموارد البشرية والتأهيل','التواصل والإعلام','الجودة والمخاطر','التخطيط والتنسيق'];
const scenario='أمامكم خمسة أيام عمل لتدشين خدمة جديدة في صندوق الحماية الاجتماعية. وزعوا الأعمال على أربعة فرق مع استمرار الخدمات القائمة. في الختام، اتفقوا على التدشين أو رفع قرار عدم الجاهزية للميسر مع بيان السبب.';
const emergency='نتيجة ارتفاع الضغط على إحدى الخدمات القائمة، أعيد تخصيص الفريق (د) لضمان استمرارها. أعيدوا التخطيط من بداية المهلة بثلاثة فرق فقط دون تمديد موعد التدشين.';
const origin=window.ARRIVAL_SERVICE_ORIGIN||'https://busola-arrival-e038.onrender.com';
async function api(path,body){const r=await fetch(origin+path,{method:body===undefined?'GET':'POST',cache:'no-store',credentials:'omit',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});const j=await r.json();if(!r.ok)throw Error(typeof j.detail==='string'?j.detail:'تعذر إكمال العملية');return j}
function analyze(matrix){const seen=new Map(),issues=[];matrix.forEach((row,i)=>row.forEach((id,j)=>{if(!id)return;if(seen.has(id))issues.push('تكرر إسناد «'+tasks[id-1][0]+'»');else seen.set(id,i);if(tasks[id-1]?.[3]===0&&i!==0)issues.push(tasks[id-1][0]+' يجب أن تكون في اليوم الأول');}));for(const [id,i] of seen){for(const dep of tasks[id-1]?.[2]||[]){if(!seen.has(dep)||seen.get(dep)>=i)issues.push(tasks[id-1][0]+' تتطلب إكمال '+tasks[dep-1][0]+' في يوم سابق');}}const missing=Array.from({length:8},(_,i)=>i+1).filter(id=>!seen.has(id));return {issues,missing,used:matrix.flat().filter(Boolean).length,critical:8-missing.length};}
function symbol(name,base=''){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),use=document.createElementNS(svg.namespaceURI,'use');
 use.setAttribute('href',base+'symbols.svg#'+name);svg.append(use);svg.setAttribute('class','sabla-symbol');svg.setAttribute('aria-hidden','true');return svg
}
return {symbol,tables,stages,minutes,tasks,roles,scenario,emergency,api,analyze};
})();

