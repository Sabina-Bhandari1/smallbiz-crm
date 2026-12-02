import 'dotenv/config';
import {PrismaClient} from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
const db=new PrismaClient();
const email=process.env.DEMO_EMAIL||'demo@example.com';
const password=process.env.DEMO_PASSWORD;
if(!password||password.length<10) throw new Error('Set DEMO_PASSWORD (at least 10 characters) in server/.env before seeding.');
const read=name=>JSON.parse(fs.readFileSync(new URL('../../data/'+name+'.json',import.meta.url),'utf8'));
try{
 await db.$transaction(async tx=>{
  const existing=await tx.user.findUnique({where:{email}});
  if(existing) throw new Error('Demo account already exists. Choose a new DEMO_EMAIL; existing data will not be overwritten.');
  const owner=await tx.user.create({data:{name:'Synthetic demo',email,passwordHash:await bcrypt.hash(password,12)}});
  const map=new Map();
  for(const {id,...record} of read('customers')){
   const saved=await tx.customer.create({data:{...record,ownerId:owner.id}}); map.set(id,saved.id);
  }
  for(const {id,customerId,expectedCloseDate,...record} of read('opportunities')) await tx.opportunity.create({data:{...record,ownerId:owner.id,customerId:map.get(customerId),expectedCloseDate:new Date(expectedCloseDate+'T12:00:00Z')}});
  for(const {id,customerId,dueDate,...record} of read('tasks')) await tx.task.create({data:{...record,ownerId:owner.id,customerId:map.get(customerId),dueDate:new Date(dueDate+'T12:00:00Z')}});
 },{timeout:60000});
 console.log('Created 100 fictional customers, 150 opportunities and 200 tasks in a new workspace.');
} finally {await db.$disconnect();}
