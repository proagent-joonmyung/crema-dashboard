import {createFileRoute} from '@tanstack/react-router'
import {useEffect,useState} from 'react'
import {layout} from '../layout'
import {kst,type Data} from '../data'
import sample from '../sample.json'
import './style.css'
export const Route=createFileRoute('/')({component:Preview})
function Preview(){
 const [source,setSource]=useState('sample'),[zoom,setZoom]=useState(100),[time,setTime]=useState(0)
 const [data,setData]=useState<Data>(sample),[status,setStatus]=useState('')
 useEffect(()=>{
 const tick=()=>setTime(Date.now())
 tick()
 const timer=setInterval(tick,60000)
 return ()=>clearInterval(timer)
 },[])
 useEffect(()=>{
 const ctl=new AbortController()
 if(source==='sample'){setData(sample);setStatus('');return}
 const load=async()=>{
 setStatus('불러오는 중')
 try{
 const r=await fetch('/api/v1/dashboard?city='+source,{signal:ctl.signal})
 if(!r.ok)throw Error()
 setData(await r.json());setStatus('')
 }catch{if(!ctl.signal.aborted)setStatus('연결 실패 · 이전 화면')}
 }
 load();const timer=setInterval(load,1800000)
 return ()=>{ctl.abort();clearInterval(timer)}
 },[source])
 const t=source==='sample'?sample.forecast.at:time
 const labels:Record<string,string>={$device:'Wi-Fi   —      배터리   —      화면 유지   —',$date:new Date(kst(t)).toLocaleDateString('ko-KR',{timeZone:'UTC',dateStyle:'full'}),$clock:kst(t).slice(11,16)}
 return <><header><strong>Carta Desk</strong><select aria-label="데이터" value={source} onChange={e=>setSource(e.target.value)}><option value="sample">저장된 샘플</option><option value="seoul">실시간 서울</option><option value="goyang">실시간 고양</option></select><input aria-label="배율" type="range" min="40" max="150" step="5" value={zoom} onChange={e=>setZoom(+e.target.value)}/>{zoom}% <a href="/download">APK 다운로드</a><span role="status">{status}</span></header>
 <main style={{width:zoom+'%',maxWidth:1448*zoom/100}}>
 <svg viewBox="0 0 1448 1072" aria-label="카르타 흑백 미리보기">{layout(data,t).map(([s,x,y,u,v],i)=>!s?<line key={i} x1={x} y1={y} x2={u} y2={v} stroke="black" strokeWidth={2.5}/>:s==='@'?<circle key={i} cx={x} cy={y} r={u} stroke="black" strokeWidth={3} fill="white"/>:<text key={i} x={x} y={y} fontSize={u} fontWeight={u>=30?700:500}>{labels[s]??s}</text>)}</svg>
 </main></>
}
