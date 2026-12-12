import { test, expect } from '@playwright/test'

const simulateDesktop = async (page: import('@playwright/test').Page) => {
  await page.addInitScript(() => {
    const calls: string[]=[]
    let maximized=false
    Object.assign(window,{nativeCalls:calls,vellaroDesktop:{command:async(action:string)=>{
      calls.push(action)
      if(action==='maximize') maximized=!maximized
      if(action==='ready'||action==='maximize') window.dispatchEvent(new CustomEvent('vellaro-window-state',{detail:{maximized}}))
    }}})
  })
}
const calls = (page: import('@playwright/test').Page) => page.evaluate(()=>(window as unknown as {nativeCalls:string[]}).nativeCalls)

test('native controls are absent from ordinary browser and offline UI', async ({page})=>{
  await page.goto('/');await expect(page.locator('.document-content')).toBeVisible()
  await expect(page.getByRole('group',{name:'Fenstersteuerung'})).toHaveCount(0)
  await expect(page.locator('.native-resize-edge')).toHaveCount(0)
})

test('desktop buttons send fixed window actions and reflect native maximize state', async ({page})=>{
  await simulateDesktop(page);await page.goto('/');await expect(page.locator('.document-content')).toBeVisible()
  await page.getByRole('button',{name:'Fenster minimieren',exact:true}).click()
  await page.getByRole('button',{name:'Fenster maximieren',exact:true}).click()
  await expect(page.getByRole('button',{name:'Fenster wiederherstellen',exact:true})).toBeVisible()
  await expect(page.locator('.native-resize-edge')).toHaveCount(0)
  await page.getByRole('button',{name:'Fenster wiederherstellen',exact:true}).click()
  await expect(page.locator('.native-resize-edge')).toHaveCount(8)
  await page.getByRole('button',{name:'Fenster schließen',exact:true}).click()
  await expect.poll(()=>calls(page)).toContain('close')
  expect(await calls(page)).toEqual(expect.arrayContaining(['ready','minimize','maximize','close']))
})

test('native close waits for saving and editing controls never start window dragging', async ({page})=>{
  await simulateDesktop(page);await page.goto('/');await expect(page.locator('.document-content')).toBeVisible()
  await page.getByRole('textbox',{name:'Dokumenttitel'}).fill('Sicherer Fensterabschluss')
  await page.evaluate(()=>window.dispatchEvent(new Event('vellaro-close-request')))
  await expect.poll(()=>calls(page)).toContain('close')
  expect(await calls(page)).not.toContain('drag')
  await page.reload();await expect(page.getByRole('textbox',{name:'Dokumenttitel'})).toHaveValue('Sicherer Fensterabschluss')
})

test('native close can be cancelled when persistent storage is unavailable', async ({page})=>{
  await simulateDesktop(page)
  await page.addInitScript(()=>{Object.defineProperty(window,'indexedDB',{get(){throw new Error('Test storage unavailable')}})})
  await page.goto('/');await expect(page.locator('.save-warning')).toBeVisible()
  page.once('dialog',dialog=>dialog.dismiss())
  await page.getByRole('button',{name:'Fenster schließen',exact:true}).click()
  await page.waitForTimeout(100)
  expect(await calls(page)).not.toContain('close')
  await expect(page.locator('.document-content')).toBeVisible()
})

for(const width of [1280,640]) test(`native integrated titlebar fits at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:720});await simulateDesktop(page);await page.goto('/')
  await expect(page.getByRole('group',{name:'Fenstersteuerung'})).toBeVisible()
  expect(await page.locator('.topbar').evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1)
  for(const label of ['Fenster minimieren','Fenster maximieren','Fenster schließen']) await expect(page.getByRole('button',{name:label,exact:true})).toBeInViewport()
})

for (const width of [1427, 1512, 1920, 1280]) test(`native layout stays aligned through maximize and restore at ${width}px`, async ({page}) => {
  await page.setViewportSize({width,height:955})
  await simulateDesktop(page); await page.goto('/')
  await expect(page.locator('.document-content')).toBeVisible()
  const aligned = async () => {
    const workspace = (await page.locator('.workspace').boundingBox())!
    const topbar = (await page.locator('.topbar').boundingBox())!
    const editor = (await page.locator('.editor-area').boundingBox())!
    expect(workspace.y).toBe(0)
    expect(workspace.height).toBe(955)
    expect(topbar.y).toBe(0)
    expect(workspace.width).toBeGreaterThan(width * .5)
    expect(editor.height).toBeGreaterThan(600)
    expect(editor.x).toBe(workspace.x)
    for (const selector of ['.sidebar', '.history-panel']) {
      const panel = page.locator(selector)
      if (await panel.isVisible()) {
        const box = (await panel.boundingBox())!
        expect(box.y).toBe(0)
        expect(box.height).toBe(955)
        if (selector === '.sidebar') expect(box.x).toBe(0)
        else expect(box.x + box.width).toBeCloseTo(width, 0)
      }
    }
  }
  await aligned()
  await page.getByRole('button',{name:'Fenster maximieren',exact:true}).click()
  await aligned()
  await page.getByRole('button',{name:'Fenster wiederherstellen',exact:true}).click()
  await aligned()
  // The native edge overlay must not intercept clicks in the editor.
  await page.locator('.document-content').click()
  await page.keyboard.press('Control+End')
  await page.keyboard.type('Layout bleibt bedienbar')
  await expect(page.locator('.document-content')).toContainText('Layout bleibt bedienbar')
})
