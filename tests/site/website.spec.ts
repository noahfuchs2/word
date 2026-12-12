import { test, expect } from '@playwright/test'

test('marketing page links to real matching downloads and a usable editor', async ({ page, request }) => {
  const errors: string[]=[]; page.on('pageerror',e=>errors.push(e.message))
  await page.goto('/');await expect(page.getByRole('heading',{level:1})).toContainText('Gute Gedanken.')
  const metadata=await (await request.get('/version.json')).json()
  await expect(page.locator('.release-label')).toContainText(metadata.version)
  await expect(page.locator('.release-label')).toContainText(metadata.commit)
  for (const name of ['Vellaro-Setup-x64.exe','Vellaro-Portable-x64.exe','Vellaro.html','Vellaro-Windows-x64.zip','SHA256SUMS.txt','THIRD_PARTY_NOTICES.txt']) {
    const response=await request.get(`/downloads/${name}`);expect(response.ok()).toBe(true)
    const body=await response.body();expect(body.length).toBeGreaterThan(50)
    if(name.endsWith('.exe')) expect(body.subarray(0,2).toString()).toBe('MZ')
  }
  expect(await page.locator('body').textContent()).not.toContain('{{')
  await page.getByText('Wo bleiben meine Dokumente?',{exact:true}).click()
  await expect(page.locator('details').first()).toHaveAttribute('open','')
  await page.goto('/app/');await expect(page.locator('.document-content')).toBeVisible()
  expect(errors).toEqual([])
})

test('page works on mobile without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});await page.goto('/')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.getByRole('link',{name:'Für Windows ↓',exact:true}).click()
  await expect(page.locator('.download-card')).toBeInViewport()
  await expect(page.getByRole('link',{name:/Für Windows installieren/})).toHaveAttribute('href','downloads/Vellaro-Setup-x64.exe')
})

test('project-relative URLs work under the GitHub Pages repository path', async ({ page }) => {
  await page.route('**/word/**', async route => {
    const url = new URL(route.request().url())
    url.pathname = url.pathname.replace(/^\/word\//, '/')
    const response = await route.fetch({ url: url.toString() })
    await route.fulfill({ response })
  })
  await page.goto('/word/')
  await expect(page.locator('.product-image')).toBeVisible()
  expect(await page.locator('.product-image').evaluate((e:HTMLImageElement)=>e.complete&&e.naturalWidth>0)).toBe(true)
  expect(await page.getByRole('link',{name:/Für Windows installieren/}).evaluate((e:HTMLAnchorElement)=>e.pathname)).toBe('/word/downloads/Vellaro-Setup-x64.exe')
  await page.goto('/word/app/');await expect(page.locator('.document-content')).toBeVisible()
})
