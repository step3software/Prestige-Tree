async function hold(page, target, paused = false) {
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    const session = await page.context().newCDPSession(page);
    const dialog = page.locator('dialog.detail-help');
    try {
        await session.send('Input.dispatchTouchEvent', {type:'touchStart',
            touchPoints:[{x:box.x + box.width / 2, y:box.y + box.height / 2}]});
        if (paused) await page.clock.runFor(460);
        await dialog.waitFor({state:'visible', timeout:3000});
    } finally {
        await session.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
        await session.detach();
    }
    return dialog;
}

module.exports = {hold};
