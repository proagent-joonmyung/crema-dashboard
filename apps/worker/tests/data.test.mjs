import test from 'node:test'
import assert from 'node:assert/strict'
import sample from '../src/sample.json' with {type:'json'}
import {legacy} from '../src/data.ts'
import {layout} from '../src/layout.ts'
import {quote} from '../src/finance.ts'
test('old APK accepts complete and missing data',()=>{
 for(const data of [sample,{...sample,forecast:{value:null,error:true}}]){
 const line=legacy(data)
 assert.equal(line.split('|').length,16)
 assert.ok(line.length<=1600)
 assert.ok(!line.includes('\n'))
 assert.ok(layout(data).every(([, ...coords])=>coords.every(Number.isFinite)))
 }
})
test('previous close ignores gaps and invalid quotes fail',()=>{
 assert.throws(()=>quote({}))
 assert.equal(quote({chart:{result:[{meta:{regularMarketPrice:12,regularMarketTime:2},indicators:{quote:[{close:[8,null,12]}]}}]}}).change,50)
})
