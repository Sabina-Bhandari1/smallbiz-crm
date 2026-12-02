import fs from 'node:fs';
const out=new URL('../data/',import.meta.url);
fs.mkdirSync(out,{recursive:true});
const date=(offset)=>new Date(Date.UTC(2026,11,1+offset)).toISOString().slice(0,10);
const customerId=i=>'C'+String(i).padStart(3,'0');
const customers=Array.from({length:100},(_,i)=>({id:customerId(i+1),name:'Demo Customer '+String(i+1).padStart(3,'0'),email:'customer'+(i+1)+'@example.com',company:'Fictional Business '+(i%20+1),status:['Active','Lead','Inactive'][i%3],notes:'Synthetic test record'}));
const opportunities=Array.from({length:150},(_,i)=>({id:'S'+String(i+1).padStart(3,'0'),customerId:customerId(i%100+1),title:'Demo opportunity '+(i+1),estimatedValue:(10000+i*1375)/100,status:['New','Contacted','Proposal','Negotiation','Won','Lost'][i%6],expectedCloseDate:date(i%45),notes:'Synthetic test record'}));
const tasks=Array.from({length:200},(_,i)=>({id:'T'+String(i+1).padStart(3,'0'),customerId:customerId(i%100+1),title:'Demo follow-up '+(i+1),dueDate:date(i%31-15),priority:['Low','Medium','High'][i%3],status:['Pending','In Progress','Completed'][i%3],description:'Synthetic test record'}));
const escape=v=>'"'+String(v).replaceAll('"','""')+'"';
for(const [name,rows] of Object.entries({customers,opportunities,tasks})){
 const keys=Object.keys(rows[0]); fs.writeFileSync(new URL(name+'.csv',out),keys.join(',')+'\n'+rows.map(r=>keys.map(k=>escape(r[k])).join(',')).join('\n')+'\n');
 fs.writeFileSync(new URL(name+'.json',out),JSON.stringify(rows,null,2)+'\n');
}
