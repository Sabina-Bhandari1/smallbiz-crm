import 'dotenv/config';
import {PrismaClient} from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
const db=new PrismaClient();
const email=(process.env.DEMO_EMAIL||'demo@example.com').trim().toLowerCase();
const ifMissing=process.argv.includes('--if-missing');
const password=process.env.DEMO_PASSWORD;
if(!password||password.length<10) throw new Error('Set DEMO_PASSWORD (at least 10 characters) in the server environment before seeding.');
const read=name=>JSON.parse(fs.readFileSync(new URL('../../data/'+name+'.json',import.meta.url),'utf8'));
try{
 const created = await db.$transaction(async tx=>{
  // Serialize seeding so two deployments cannot create the same workspace.
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(215436150)::text`;
  const existing=await tx.user.findUnique({where:{email}});
  if(existing){
   if(!ifMissing) throw new Error('Demo account already exists. Choose a new DEMO_EMAIL; existing data will not be overwritten.');
   if(!(await bcrypt.compare(password,existing.passwordHash))) throw new Error('DEMO_PASSWORD does not match the existing demo account. Restore its password or choose a new DEMO_EMAIL.');
   return false;
  }
  const owner=await tx.user.create({data:{name:'Synthetic demo',email,passwordHash:await bcrypt.hash(password,12)}});
  const map=new Map();
  for(const {id,...record} of read('customers')){
   const saved=await tx.customer.create({data:{...record,ownerId:owner.id}}); map.set(id,saved.id);
  }
  for(const {id,customerId,expectedCloseDate,...record} of read('opportunities')) await tx.opportunity.create({data:{...record,ownerId:owner.id,customerId:map.get(customerId),expectedCloseDate:new Date(expectedCloseDate+'T12:00:00Z')}});
  for(const {id,customerId,dueDate,...record} of read('tasks')) await tx.task.create({data:{...record,ownerId:owner.id,customerId:map.get(customerId),dueDate:new Date(dueDate+'T12:00:00Z')}});
  return true;
 },{timeout:60000});
 console.log(created
  ? 'Created 100 fictional customers, 150 opportunities and 200 tasks in a new workspace.'
  : 'Synthetic demo workspace already exists.');
} finally {await db.$disconnect();}
