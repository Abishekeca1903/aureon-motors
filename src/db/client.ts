import {drizzle} from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
export function getDb(){const url=process.env.DATABASE_URL;if(!url)throw new Error('DATABASE_URL is not configured.');const client=postgres(url,{prepare:false,max:1});return drizzle(client,{schema});}
