import {layout} from "./layout.ts"
import {dashboard,legacy} from "./data.ts"
import {weather} from "./weather.ts"
import {finance} from "./finance.ts"
const city=(q?:string)=>q==="goyang"?"고양":"서울"
import start from '@tanstack/react-start/server-entry'
import {Hono} from 'hono'
const app=new Hono()
app.get('/health',c=>c.json({ok:true}))
app.get("/api/v1/dashboard",async c=>c.json(await dashboard(city(c.req.query("city")))))
app.get("/api/v1/weather",async c=>c.json(await weather(city(c.req.query("city")))))
app.get("/api/v1/finance",async c=>c.json(await finance()))
app.get("/data",async c=>c.text(legacy(await dashboard(city(c.req.query("city"))))))
app.get("/api/v1/screen",async c=>c.json(layout(await dashboard(city(c.req.query("city"))))))
app.all('*',c=>start.fetch(c.req.raw))
export default app
