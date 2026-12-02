import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { PrismaClient } from '@prisma/client';
import { z, ZodError } from 'zod';
import { summarise, isDateOnly } from './rules.js';
const db = new PrismaClient();
const app = express();
const hostedDemo = process.env.HOSTED_DEMO === 'true';
if (hostedDemo) app.set('trust proxy', 1);
app.use(helmet());
if (!hostedDemo) {
  app.use(cors({origin:process.env.CLIENT_ORIGIN || 'http://localhost:5173'}));
}
app.use(express.json({limit:'100kb'}));
const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 24) throw new Error('Set a strong JWT_SECRET in the server environment');
const wrap = fn => (req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const tokenFor = user => jwt.sign({sub:user.id},secret,{expiresIn:'8h'});
const auth = wrap(async(req,res,next)=>{
 const token=req.headers.authorization?.replace(/^Bearer /,'');
 if(!token) return res.status(401).json({error:'Please sign in'});
 try { const decoded=jwt.verify(token,secret); req.userId=decoded.sub; next(); }
 catch {res.status(401).json({error:'Session expired'});}
});
const string=z.string().trim();
const optional=string.max(2000).optional().nullable();
const calendarDate=z.string().refine(isDateOnly,'Use a valid YYYY-MM-DD date');
const customerSchema=z.object({name:string.min(1).max(120),email:z.union([z.string().email(),z.literal('')]).optional().nullable(),phone:string.max(40).optional().nullable(),company:string.max(120).optional().nullable(),status:z.enum(['Active','Lead','Inactive']).default('Active'),notes:optional});
const opportunitySchema=z.object({title:string.min(1).max(160),customerId:string.min(1),estimatedValue:z.coerce.number().min(0).max(100000000),status:z.enum(['New','Contacted','Proposal','Negotiation','Won','Lost']).default('New'),expectedCloseDate:z.union([calendarDate,z.literal('')]).optional().nullable(),notes:optional});
const taskSchema=z.object({title:string.min(1).max(160),customerId:z.string().optional().nullable(),description:optional,priority:z.enum(['Low','Medium','High']).default('Medium'),status:z.enum(['Pending','In Progress','Completed']).default('Pending'),dueDate:calendarDate});
const date = value => value ? new Date(value+'T12:00:00.000Z') : null;
app.post('/api/auth/register',rateLimit({windowMs:15*60*1000,limit:15}),wrap(async(req,res)=>{
 if (hostedDemo) return res.status(403).json({error:'Registration is disabled for the tutor demo'});
 const body=z.object({name:string.min(2).max(100),email:z.string().email(),password:z.string().min(10).max(100)}).parse(req.body);
 const email=body.email.toLowerCase();
 if(await db.user.findUnique({where:{email}})) return res.status(409).json({error:'Email already registered'});
 const user=await db.user.create({data:{name:body.name,email,passwordHash:await bcrypt.hash(body.password,12)}});
 res.status(201).json({token:tokenFor(user),user:{id:user.id,name:user.name,email:user.email}});
}));
app.post('/api/auth/login',rateLimit({windowMs:15*60*1000,limit:20}),wrap(async(req,res)=>{
 const body=z.object({email:z.string().email(),password:z.string()}).parse(req.body);
 const user=await db.user.findUnique({where:{email:body.email.toLowerCase()}});
 if(!user || !await bcrypt.compare(body.password,user.passwordHash)) return res.status(401).json({error:'Invalid email or password'});
 res.json({token:tokenFor(user),user:{id:user.id,name:user.name,email:user.email}});
}));
app.get('/api/me',auth,wrap(async(req,res)=>{
 const u=await db.user.findUnique({where:{id:req.userId},select:{id:true,name:true,email:true}});
 if(!u) return res.status(401).json({error:'User not found'});
 res.json(u);
}));
const config={
 customers:{model:'customer',schema:customerSchema,convert: x=>({...x,email:x.email||null})},
 opportunities:{model:'opportunity',schema:opportunitySchema,convert:x=>({...x,estimatedValue:x.estimatedValue,expectedCloseDate:date(x.expectedCloseDate)})},
 tasks:{model:'task',schema:taskSchema,convert:x=>({...x,customerId:x.customerId||null,dueDate:date(x.dueDate)})}
};
for(const [route,c] of Object.entries(config)){
 const model=db[c.model];
 const include=route==='customers'?{}:{include:{customer:{select:{id:true,name:true}}}};
 const checkCustomer=async data=>{
  if(!data.customerId) return true;
  return !!await db.customer.findFirst({where:{id:data.customerId,ownerId:data.ownerId}});
 };
 app.get('/api/'+route,auth,wrap(async(req,res)=>{
  const records=await model.findMany({where:{ownerId:req.userId},orderBy:{createdAt:'desc'},...include});
  res.json(records);
 }));
 app.post('/api/'+route,auth,wrap(async(req,res)=>{
  const data={...c.convert(c.schema.parse(req.body)),ownerId:req.userId};
  if(!await checkCustomer(data)) return res.status(400).json({error:'Invalid customer'});
  res.status(201).json(await model.create({data,...include}));
 }));
 app.put('/api/'+route+'/:id',auth,wrap(async(req,res)=>{
  const existing=await model.findFirst({where:{id:req.params.id,ownerId:req.userId}});
  if(!existing) return res.status(404).json({error:'Record not found'});
  const data={...c.convert(c.schema.parse(req.body)),ownerId:req.userId};
  if(!await checkCustomer(data)) return res.status(400).json({error:'Invalid customer'});
  res.json(await model.update({where:{id:existing.id},data,...include}));
 }));
 app.delete('/api/'+route+'/:id',auth,wrap(async(req,res)=>{
  const existing=await model.findFirst({where:{id:req.params.id,ownerId:req.userId}});
  if(!existing) return res.status(404).json({error:'Record not found'});
  try {await model.delete({where:{id:existing.id}});res.status(204).end();}
  catch(e){if(e.code==='P2003')return res.status(409).json({error:'Customer has linked sales. Remove those opportunities first.'});throw e;}
 }));
}
app.get('/api/summary',auth,wrap(async(req,res)=>{
 const [customers,opportunities,tasks]=await Promise.all([
  db.customer.findMany({where:{ownerId:req.userId}}),
  db.opportunity.findMany({where:{ownerId:req.userId}}),
  db.task.findMany({where:{ownerId:req.userId}})
 ]);
 res.json(summarise(customers,opportunities,tasks));
}));
if (hostedDemo) {
  app.get('/healthz', wrap(async (_req, res) => {
    await db.$queryRaw`SELECT 1`;
    res.json({status:'ok'});
  }));
  app.use('/api', (_req, res) => res.status(404).json({error:'API route not found'}));
  app.use(express.static(fileURLToPath(new URL('../../client/dist/', import.meta.url))));
}
app.use((err,req,res,next)=>{
 if(err instanceof ZodError) return res.status(400).json({error:err.issues.map(i=>`${i.path.join('.')}: ${i.message}`).join('; ')});
 console.error(err);
 res.status(500).json({error:'Server error'});
});
const port = Number(process.env.PORT || 4000);
app.listen(port, '0.0.0.0', () => console.log('CRM API listening on port ' + port));
