export async function cached<T>(key:string,url:string,parse:(data:unknown)=>T){
 const cache=(caches as CacheStorage & {default:Cache}).default
 const id='https://crema-dashboard.invalid/v1/'+key
 const old=await cache.match(id).then(r=>r?.json() as Promise<{value:T,at:number}>).catch(()=>undefined)
 if(old && Date.now()-old.at<1800000)return {...old,error:false}
 try{
 const r=await fetch(url,{signal:AbortSignal.timeout(7000)})
 if(!r.ok)throw Error(String(r.status))
 const item={value:parse(await r.json()),at:Date.now()}
 await cache.put(id,Response.json(item,{headers:{'Cache-Control':'public,max-age=86400'}})).catch(()=>{})
 return {...item,error:false}
 }catch{return {...(old??{value:null,at:null}),error:true}}
}
