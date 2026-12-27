// Mobile and desktop share the same tree, but only the desktop sidebar is always visible.
async function openNodeMap(page) {
    if (page.viewportSize().width <= 900 && !await page.locator('dialog.tree-section[open]').count()) {
        await page.getByRole('button', {name: /^Open node map,/}).click();
        await page.locator('dialog.tree-section[open]').waitFor();
    }
}

async function closeNodeMap(page) {
    if (page.viewportSize().width <= 900) {
        await page.getByRole('button', {name: 'Close node map'}).click();
        await page.locator('dialog.tree-section').waitFor({state: 'detached'});
    }
}

async function selectNode(page, name, method = 'click') {
    await openNodeMap(page);
    const button = page.locator('.resource-tree').getByRole('button', {name: new RegExp('^' + name + '(,|$)')});
    if (method === 'tap') await button.tap();
    else await button.click();
    if (page.viewportSize().width <= 900) await page.locator('dialog.tree-section').waitFor({state:'detached'});
}

module.exports = {openNodeMap, closeNodeMap, selectNode};
