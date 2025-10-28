import Dexie from 'dexie';

class KVDB extends Dexie {
  kv!: Dexie.Table<{key:string, value:any}, string>
  constructor() {
    super('auditoria_kv_v1');
    this.version(1).stores({ kv: '&key' });
  }
}

const db = new KVDB();

export async function idbSet(key: string, value: any){
  return db.kv.put({key, value});
}

export async function idbGet<T=any>(key: string): Promise<T|undefined>{
  const row = await db.kv.get(key);
  return row?.value as T | undefined;
}

export async function idbDelete(key: string){
  return db.kv.delete(key);
}

export default db;
