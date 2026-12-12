import {test,expect} from '@playwright/test'
test('Carta panel',async({page},info)=>{
 await page.goto('/')
 const panel=page.locator('svg')
 await expect(panel).toContainText('주간 예보')
 expect(await panel.boundingBox()).toMatchObject({width:1448,height:1072})
 await panel.screenshot({path:info.outputPath('carta.png')})
 await page.getByLabel('배율').press('ArrowLeft')
 await expect(page.locator('header')).toContainText('95%')
})
