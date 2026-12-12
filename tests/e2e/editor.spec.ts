import { test, expect } from '@playwright/test'

test('renders professional A4 sheets and a real version history', async ({ page }) => {
  const errors: string[]=[]; page.on('pageerror',e=>errors.push(e.message))
  await page.goto('/');await expect(page.locator('.document-content')).toBeVisible()
  await expect(page.locator('.paper-sheet')).toHaveCount(3)
  expect(await page.locator('.document-content').evaluate(e=>getComputedStyle(e).fontFamily)).toContain('Source Serif 4')
  await expect(page.locator('.version-item')).toHaveCount(6)
  await expect(page.locator('.document-content img')).toBeVisible()
  expect(errors).toEqual([])
})
test('autosave survives reload and Ctrl+S creates a named checkpoint', async ({ page }) => {
  await page.goto('/');const editor=page.locator('.document-content');await expect(editor).toBeVisible()
  await editor.click();await page.keyboard.press('Control+End');await page.keyboard.type(' Mein dauerhaft gespeicherter Gedanke.')
  await expect(page.locator('.saved-indicator')).toHaveText('Gespeichert')
  await page.reload();await expect(editor).toContainText('Mein dauerhaft gespeicherter Gedanke.')
  await page.keyboard.press('Control+s');await page.getByPlaceholder('z. B. Bereit zur Abgabe').fill('Test-Meilenstein')
  await page.getByRole('button',{name:'Sicherungspunkt anlegen',exact:true}).click()
  await expect(page.locator('.version-item').first()).toContainText('Test-Meilenstein')
  await page.reload();await expect(page.locator('.version-item').first()).toContainText('Test-Meilenstein')
})
test('restoring keeps one document and protects the working draft', async ({ page }) => {
  await page.goto('/');await expect(page.locator('.document-content')).toBeVisible()
  const title=page.getByRole('textbox',{name:'Dokumenttitel'});await title.fill('Entwurf vor Wiederherstellung')
  await page.locator('.version-item').last().click();await expect(page.locator('.diff-text')).toBeVisible()
  await page.getByRole('button',{name:'Diese Version wiederherstellen'}).click()
  await page.getByRole('button',{name:'Sicher wiederherstellen'}).click()
  await expect(title).toHaveValue('Die Alpen im Wandel')
  await expect(page.locator('.recent-doc')).toHaveCount(4)
  await expect(page.locator('.version-item').filter({hasText:'Vor Wiederherstellung'})).toBeVisible()
})
test('templates, formatting, search, JSON and DOCX exports work', async ({ page }) => {
  await page.goto('/');await page.getByRole('button',{name:'Neues Dokument',exact:true}).click()
  await expect(page.locator('.template-card')).toHaveCount(9)
  await page.locator('.template-card').filter({hasText:'Leeres Dokument'}).click()
  const editor=page.locator('.document-content');await editor.click()
  await page.getByRole('button',{name:'Fett (Strg+B)',exact:true}).click()
  await page.keyboard.type('Ein professioneller Anfang');await expect(editor.locator('strong')).toHaveText('Ein professioneller Anfang')
  await page.keyboard.press('Control+f');await page.getByRole('textbox',{name:'Suchbegriff'}).fill('Anfang')
  await page.getByRole('textbox',{name:'Ersetzung',exact:true}).fill('Text');await page.getByRole('button',{name:'Alle ersetzen',exact:true}).click()
  await expect(editor).toContainText('Ein professioneller Text')
  await page.getByRole('button',{name:'Exportieren'}).click()
  const json=page.waitForEvent('download');await page.getByRole('button',{name:/Vellaro-Dokument/}).click();expect((await json).suggestedFilename()).toMatch(/\.json$/)
  await page.getByRole('button',{name:'Exportieren'}).click()
  const docx=page.waitForEvent('download');await page.getByRole('button',{name:/Word-kompatibel/}).click();expect((await docx).suggestedFilename()).toMatch(/\.docx$/)
})

test('portable JSON round trip preserves content and embedded images', async ({ page }) => {
  await page.goto('/');await expect(page.locator('.document-content')).toBeVisible()
  await page.getByRole('button',{name:'Exportieren'}).click()
  const pending=page.waitForEvent('download');await page.getByRole('button',{name:/Vellaro-Dokument/}).click()
  const download=await pending;const path=await download.path();expect(path).toBeTruthy()
  await page.locator('input[type=file]').first().setInputFiles(path!)
  await expect(page.locator('.recent-doc')).toHaveCount(5)
  await expect(page.locator('.document-content')).toContainText('Die Alpen im Wandel')
  expect(await page.locator('.document-content img').evaluate((e:HTMLImageElement)=>e.complete&&e.naturalWidth>0)).toBe(true)
})

test('long paragraphs paginate without polluting the saved JSON', async ({ page }) => {
  await page.goto('/');await expect(page.locator('.document-content')).toBeVisible()
  await page.getByRole('button',{name:'Ansicht',exact:true}).click()
  await page.getByRole('button',{name:'JSON bearbeiten',exact:true}).click()
  const field=page.getByRole('textbox',{name:'Dokument-JSON'})
  const snapshot=JSON.parse(await field.inputValue())
  snapshot.content=[{type:'paragraph',content:[{type:'text',text:'Dieser lange Absatz testet den automatischen Seitenumbruch und die professionelle Typografie. '.repeat(110)}]}]
  await field.fill(JSON.stringify(snapshot));await page.getByRole('button',{name:'Prüfen & übernehmen'}).click()
  await expect.poll(()=>page.locator('.paper-sheet').count()).toBeGreaterThan(2)
  await expect(page.locator('.page-spacer').first()).toBeAttached()
  await page.getByRole('button',{name:'JSON bearbeiten',exact:true}).click()
  const saved=JSON.parse(await field.inputValue())
  expect(saved.content).toHaveLength(1)
  expect(JSON.stringify(saved)).not.toContain('page-spacer')
})

test('compact ribbon and sidebar persist, focus restores the previous layout', async ({ page }) => {
  await page.goto('/');await expect(page.locator('.document-content')).toBeVisible()
  const height=await page.locator('.editor-area').evaluate(e=>e.clientHeight)
  await page.getByRole('button',{name:'Menüband einklappen (Strg+F1)',exact:true}).click()
  await expect(page.locator('.toolbar')).toBeHidden()
  expect(await page.locator('.editor-area').evaluate(e=>e.clientHeight)).toBeGreaterThan(height)
  await page.getByRole('button',{name:'Linke Seitenleiste ausblenden',exact:true}).click()
  await expect(page.locator('.sidebar')).toBeHidden()
  await page.reload();await expect(page.locator('.toolbar')).toBeHidden();await expect(page.locator('.sidebar')).toBeHidden()
  await page.getByRole('button',{name:'Fokus',exact:true}).click()
  await expect(page.locator('.ribbon')).toBeHidden();await expect(page.locator('.history-panel')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.locator('.ribbon')).toBeVisible();await expect(page.locator('.history-panel')).toBeVisible()
  await expect(page.locator('.sidebar')).toBeHidden();await expect(page.locator('.toolbar')).toBeHidden()
  await page.keyboard.press('Control+F1');await expect(page.locator('.toolbar')).toBeVisible()
  await page.getByRole('button',{name:'Linke Seitenleiste einblenden',exact:true}).click();await expect(page.locator('.sidebar')).toBeVisible()
})

test('typing batches page layout work without delaying durable saving', async ({ page }) => {
  await page.goto('/');const editor=page.locator('.document-content');await expect(editor).toBeVisible()
  await page.waitForTimeout(250)
  await page.evaluate(()=>{
    const win=window as typeof window & { layoutPasses:number };win.layoutPasses=0
    new MutationObserver(records=>{for(const r of records)if(!(r.oldValue||'').includes('measuring'))win.layoutPasses++}).observe(document.querySelector('.document-content')!.parentElement!,{attributes:true,attributeOldValue:true,attributeFilter:['class']})
  })
  await editor.click();await page.keyboard.press('Control+End')
  const start=Date.now();await page.keyboard.type(' Performance bleibt beim Schreiben wichtig. '.repeat(3))
  await expect(page.locator('.saved-indicator')).toHaveText('Gespeichert');await page.waitForTimeout(200)
  const passes=await page.evaluate(()=>(window as typeof window & {layoutPasses:number}).layoutPasses)
  console.log(`Typing smoke test: ${Date.now()-start}ms, ${passes} page-layout batches for 129 characters`)
  expect(passes).toBeGreaterThan(0)
  expect(passes).toBeLessThan(65)
  await page.reload();await expect(editor).toContainText('Performance bleibt beim Schreiben wichtig.')
})

test('view shortcuts toggle panels and fullscreen without altering the document', async ({ page }) => {
  await page.goto('/');const editor=page.locator('.document-content');await expect(editor).toBeVisible()
  const original=(await editor.textContent()) || ''
  await editor.click()
  await page.keyboard.press('Control+Alt+1');await expect(page.locator('.sidebar')).toBeHidden()
  await page.keyboard.press('Control+Alt+1');await expect(page.locator('.sidebar')).toBeVisible()
  await page.keyboard.press('Control+Alt+2');await expect(page.locator('.history-panel')).toHaveCount(0)
  await page.keyboard.press('Control+Alt+2');await expect(page.locator('.history-panel')).toBeVisible()
  await page.keyboard.press('Control+Shift+f');await expect(page.locator('.ribbon')).toBeHidden()
  await page.keyboard.press('Escape');await expect(page.locator('.ribbon')).toBeVisible()
  await page.keyboard.press('F11');await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(true)
  await page.keyboard.press('F11');await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(false)
  await page.getByRole('button',{name:'Ansicht',exact:true}).click()
  await page.getByRole('button',{name:'Tastenkürzel',exact:true}).click()
  await expect(page.getByRole('dialog')).toContainText('Strg+Alt+1')
  await page.keyboard.press('Control+Alt+1');await expect(page.locator('.sidebar')).toBeVisible()
  await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(editor).toHaveText(original)
})

test('small interface text is readable while document metrics stay unchanged', async ({ page }) => {
  await page.goto('/');await expect(page.locator('.document-content')).toBeVisible()
  for (const selector of ['.statusbar','.recent-doc small','.version-item small','.history-bottom p','.canvas-caption']) {
    expect(await page.locator(selector).first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(10)
  }
  await expect(page.locator('.paper-sheet')).toHaveCount(3)
  expect(await page.locator('.document-content').evaluate(e=>getComputedStyle(e).fontSize)).toBe('17.3333px')
})

test('clicking page whitespace after refocusing does not jump or change content', async ({ page }) => {
  await page.goto('/');const editor=page.locator('.document-content');await expect(editor).toBeVisible()
  const original=await editor.textContent()
  await editor.click();await page.keyboard.press('Control+End')
  for (const zoom of [85,100,65]) {
    await page.getByRole('slider',{name:'Zoom',exact:true}).fill(String(zoom))
    await page.waitForTimeout(150)
    const gap=page.locator('.page-spacer').first();await gap.scrollIntoViewIfNeeded()
    await page.getByRole('textbox',{name:'Dokumenttitel'}).focus()
    const area=page.locator('.editor-area'), a=(await area.boundingBox())!, g=(await gap.boundingBox())!
    const top=await area.evaluate(e=>e.scrollTop)
    await page.mouse.click(g.x+g.width/2,Math.min(a.y+a.height-15,Math.max(a.y+15,g.y+g.height/2)))
    await page.waitForTimeout(150)
    expect(Math.abs(await area.evaluate(e=>e.scrollTop)-top)).toBeLessThan(3)
    await expect(editor).toBeFocused()
    expect(await editor.textContent()).toBe(original)
  }
})

test('hover controls have rounded padded hit surfaces', async ({ page }) => {
  await page.goto('/');await expect(page.locator('.document-content')).toBeVisible()
  for (const selector of ['.focus-toggle','.history-toggle','.statusbar button','.ribbon-tabs button','.section-label button','.version-item']) {
    const button=page.locator(selector).first();await button.hover()
    const css=await button.evaluate(e=>{const s=getComputedStyle(e);return {radius:parseFloat(s.borderTopLeftRadius),padding:parseFloat(s.paddingLeft),background:s.backgroundColor}})
    expect(css.radius).toBeGreaterThanOrEqual(5);expect(css.padding).toBeGreaterThanOrEqual(4)
    await expect.poll(() => button.evaluate(e => getComputedStyle(e).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
  }
})

for (const [width,height] of [[1366,768],[1280,720],[1024,640],[820,600],[390,844]]) {
  test(`compact editor is usable at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({width,height});await page.goto('/')
    await expect(page.locator('.document-content')).toBeVisible()
    await expect(page.locator('.sidebar')).toBeHidden();await expect(page.locator('.history-panel')).toHaveCount(0)
    await expect(page.locator('.toolbar')).toBeHidden()
    await expect(page.getByRole('button',{name:'Seitenbreite',exact:true})).toHaveAttribute('aria-pressed','true')
    await expect.poll(()=>page.locator('.editor-area').evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1)
    const area=(await page.locator('.editor-area').boundingBox())!
    expect(area.width).toBeGreaterThan(width*.98);expect(area.height).toBeGreaterThan(height*.75)
    for (const selector of ['.topbar','.statusbar']) expect(await page.locator(selector).evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1)
    const paper=(await page.locator('.scaled-page').boundingBox())!
    expect(paper.x).toBeGreaterThanOrEqual(area.x);expect(paper.x+paper.width).toBeLessThanOrEqual(area.x+area.width)
    await page.getByRole('button',{name:'Linke Seitenleiste einblenden',exact:true}).click()
    await expect(page.getByRole('dialog',{name:'Dokumentnavigation'})).toBeVisible()
    await page.keyboard.press('Escape');await expect(page.locator('.sidebar')).toBeHidden()
    await page.getByRole('button',{name:'Verlauf',exact:true}).click()
    await expect(page.getByRole('dialog',{name:'Versionsverlauf',exact:true})).toBeVisible()
    await page.getByRole('button',{name:'Seitenleiste schließen',exact:true}).click({position:{x:20,y:height/2}})
    await expect(page.locator('.history-panel')).toHaveCount(0)
    await page.getByRole('button',{name:'Einfügen',exact:true}).click();await expect(page.locator('.toolbar')).toBeVisible()
    // Toolbar is horizontally scrollable, not clipped out of the viewport.
    await page.getByRole('button',{name:'Bild',exact:true}).scrollIntoViewIfNeeded();await expect(page.getByRole('button',{name:'Bild',exact:true})).toBeInViewport()
    await page.getByRole('button',{name:'Exportieren',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible()
    const modal=(await page.getByRole('dialog').boundingBox())!;expect(modal.x).toBeGreaterThanOrEqual(0);expect(modal.y).toBeGreaterThanOrEqual(0);expect(modal.y+modal.height).toBeLessThanOrEqual(height)
  })
}

test('resize preserves desktop preferences and manual zoom remains available', async ({ page }) => {
  await page.goto('/');await expect(page.locator('.document-content')).toBeVisible()
  await expect(page.locator('.sidebar')).toBeVisible();await expect(page.locator('.history-panel')).toBeVisible()
  await page.setViewportSize({width:1280,height:720});await expect(page.locator('.sidebar')).toBeHidden()
  await expect(page.getByRole('button',{name:'Seitenbreite',exact:true})).toHaveAttribute('aria-pressed','true')
  await page.getByRole('slider',{name:'Zoom',exact:true}).fill('85')
  await expect(page.getByRole('button',{name:'Seitenbreite',exact:true})).toHaveAttribute('aria-pressed','false')
  await page.setViewportSize({width:1512,height:982});await expect(page.locator('.sidebar')).toBeVisible();await expect(page.locator('.history-panel')).toBeVisible()
  await expect(page.getByRole('textbox',{name:'Dokumenttitel'})).toHaveValue('Die Alpen im Wandel')
})

test('laptop drawers support keyboard focus and creating a document leaves room to type', async ({ page }) => {
  await page.setViewportSize({width:1280,height:720});await page.goto('/');await expect(page.locator('.document-content')).toBeVisible()
  await page.getByRole('button',{name:'Linke Seitenleiste einblenden',exact:true}).click()
  await expect(page.getByRole('button',{name:'Schließen',exact:true})).toBeFocused()
  await page.keyboard.press('Shift+Tab');expect(await page.locator('.sidebar').evaluate(e=>e.contains(document.activeElement))).toBe(true)
  await page.getByRole('button',{name:'Neues Dokument',exact:true}).click()
  await page.locator('.template-card').filter({hasText:'Leeres Dokument'}).click()
  await expect(page.locator('.sidebar')).toBeHidden()
  const editor=page.locator('.document-content');await editor.click()
  await page.keyboard.type('Ein guter Schreibplatz auf dem Laptop.')
  await page.waitForTimeout(100);await page.reload()
  await expect(editor).toContainText('Ein guter Schreibplatz auf dem Laptop.')
  await expect(page.locator('.editor-area')).toBeVisible()
})
