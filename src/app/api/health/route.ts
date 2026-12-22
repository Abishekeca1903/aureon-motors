import {NextResponse} from 'next/server';
export async function GET(){return NextResponse.json({status:'ok',application:'aureon-motors',databaseConfigured:Boolean(process.env.DATABASE_URL),demoAuthEnabled:process.env.DEMO_AUTH_ENABLED==='true'});}
