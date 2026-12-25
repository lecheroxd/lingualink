/**
 * LinguaLink - browser (UI) tests and screenshot capture.
 *
 * Requirements: Google Chrome installed, backend running on :5000 and frontend on :5173.
 * The script resets the database to the demo data before it starts.
 * Usage:  cd e2e && npm install && npm test
 * Output: console table, e2e/ui-results.json and screenshots in docs/screenshots/.
 */
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP_URL = process.env.APP_URL || 'http://localhost:5173';
const SHOT_DIR = path.join(ROOT, 'docs', 'screenshots');
mkdirSync(SHOT_DIR, { recursive: true });

// Fresh demo data so every run starts from the same state
execFileSync(process.execPath, ['src/db/init.js'], { cwd: path.join(ROOT, 'backend'), stdio: 'inherit' });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1366, height: 820 } });
const page = await context.newPage();
page.setDefaultTimeout(8000);

const results = [];
async function uiTest(id, title, run) {
  try {
    await run();
    results.push({ id, title, result: 'Pass' });
    console.log(`PASS  ${id}  ${title}`);
  } catch (error) {
    results.push({ id, title, result: 'Fail', error: error.message.split('\n')[0] });
    console.log(`FAIL  ${id}  ${title}\n      ${error.message.split('\n')[0]}`);
  }
}

/** Takes a screenshot once loading spinners and toast messages have disappeared. */
async function shot(name) {
  await page.waitForLoadState('networkidle');
  await page.locator('.ant-spin-spinning').first().waitFor({ state: 'hidden' }).catch(() => null);
  await page.locator('.ant-message-notice').first().waitFor({ state: 'hidden', timeout: 5000 }).catch(() => null);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`) });
}
const expectVisible = (locator) => locator.first().waitFor({ state: 'visible' });

/** Opens an Ant Design <Select> and picks the option with the given text. */
async function chooseOption(selectLocator, optionText) {
  await selectLocator.click();
  const option = page.locator(`.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option[title="${optionText}"]`).last();
  await option.waitFor({ state: 'visible' });
  await page.waitForTimeout(350); // let the opening animation finish
  await option.click();
  await page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)').last().waitFor({ state: 'hidden' });
}

async function login(email, password = 'Password@123') {
  await page.goto(`${APP_URL}/login`);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
}

async function logout() {
  await page.getByTestId('user-menu').hover();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await page.waitForURL('**/login');
}

/* ------------------------------ Regular user ------------------------------ */

await uiTest('UI-01', 'Login page rejects a wrong password with an error message', async () => {
  await page.goto(`${APP_URL}/login`);
  await shot('01-login');
  await login('youssef@example.com', 'WrongPass1');
  await expectVisible(page.getByTestId('login-error').getByText('Invalid email or password'));
});

await uiTest('UI-02', 'Registration form validates input and creates an account', async () => {
  await page.goto(`${APP_URL}/register`);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expectVisible(page.getByText('Select your native language'));
  await page.getByLabel('Display name').fill('Amina Benali');
  await page.getByLabel('Country').fill('Morocco');
  await page.getByLabel('Email').fill('amina@example.com');
  await page.getByLabel('Password', { exact: true }).fill('Learning2026');
  await page.getByLabel('Confirm password').fill('Learning2026');
  await chooseOption(page.getByLabel('I speak natively'), 'Arabic');
  await chooseOption(page.getByLabel('I want to learn'), 'English');
  await chooseOption(page.getByLabel('My current level'), 'A2 - Elementary');
  await shot('02-register');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL('**/dashboard');
  await expectVisible(page.getByText(/^Good (morning|afternoon|evening), Amina/));
  await logout();
});

await uiTest('UI-03', 'User logs in and sees dashboard statistics and suggestions', async () => {
  await login('youssef@example.com');
  await page.waitForURL('**/dashboard');
  await expectVisible(page.getByText('Exchange partners'));
  await expectVisible(page.getByTestId('partner-card'));
  await shot('03-dashboard');
});

await uiTest('UI-04', 'Partner search lists compatible partners and filters by language', async () => {
  await page.getByRole('menuitem', { name: 'Find partners' }).click();
  await page.waitForURL('**/discover');
  await expectVisible(page.getByTestId('partner-card'));
  await shot('04-discover');
  await chooseOption(page.getByTestId('language-filter'), 'Chinese (Mandarin)');
  await page.waitForFunction(() => document.querySelector('.result-count')?.textContent.startsWith('1 partner'));
  await expectVisible(page.getByTestId('partner-card').getByText('Li Wei'));
});

await uiTest('UI-05', 'User sends a partner request with an introduction message', async () => {
  await page.goto(`${APP_URL}/discover`);
  const johnCard = page.getByTestId('partner-card').filter({ hasText: 'John Miller' });
  await johnCard.getByRole('button', { name: 'Connect' }).click();
  await page.getByPlaceholder('Hi! I can help you').fill('Hi John! Arabic for English?');
  await shot('05-connect-modal');
  await page.getByRole('button', { name: 'Send request' }).click();
  await expectVisible(johnCard.getByText('Request sent'));
});

await uiTest('UI-06', 'User opens a public profile with compatibility details', async () => {
  await page.goto(`${APP_URL}/discover`);
  await page.getByTestId('partner-card').filter({ hasText: 'Anna Schmidt' }).getByRole('button', { name: 'View profile' }).click();
  await expectVisible(page.getByText('Compatibility with you'));
  await expectVisible(page.getByText('Learns your language'));
  await shot('06-user-profile');
});

await uiTest('UI-07', 'User accepts a received partner request', async () => {
  await page.getByRole('menuitem', { name: 'Connections' }).click();
  const request = page.getByTestId('connection-item').filter({ hasText: 'Li Wei' });
  await expectVisible(request);
  await shot('07-connections');
  await request.getByRole('button', { name: 'Accept' }).click();
  await expectVisible(page.getByText('You are now partners with Li Wei'));
  await page.getByRole('tab', { name: /Partners/ }).click();
  await expectVisible(page.getByTestId('connection-item').filter({ hasText: 'Li Wei' }));
});

await uiTest('UI-08', 'Partners exchange messages in the chat', async () => {
  await page.getByRole('menuitem', { name: 'Messages' }).click();
  await page.locator('.conversation').filter({ hasText: 'Emily Carter' }).click();
  await expectVisible(page.getByTestId('chat-message').filter({ hasText: 'Perfect! See you on Saturday.' }));
  await page.getByLabel('Message', { exact: true }).fill('Great! I will bring some English questions about my project.');
  await page.getByRole('button', { name: 'Send' }).click();
  await expectVisible(page.getByTestId('chat-message').filter({ hasText: 'I will bring some English questions' }));
  await shot('08-messages');
});

await uiTest('UI-09', 'User adds a learning language to the profile', async () => {
  await page.getByRole('menuitem', { name: 'My profile' }).click();
  const addForm = page.locator('.add-language-form');
  await chooseOption(addForm.locator('.ant-select').nth(0), 'French');
  await chooseOption(addForm.locator('.ant-select').nth(2), 'A1 - Beginner');
  await addForm.getByRole('button', { name: 'Add' }).click();
  await expectVisible(page.getByRole('cell', { name: 'French' }));
  await shot('09-my-profile');
});

await uiTest('UI-10', 'A regular user cannot open administrator pages', async () => {
  await page.goto(`${APP_URL}/admin/users`);
  await page.waitForURL('**/dashboard');
});

await uiTest('UI-11', 'Logout ends the session and protects private pages', async () => {
  await logout();
  await page.goto(`${APP_URL}/messages`);
  await page.waitForURL('**/login');
});

/* ------------------------------ Administrator ----------------------------- */

await uiTest('UI-12', 'Administrator sees the platform overview with the language chart', async () => {
  await login('admin@lingualink.com', 'Admin@123');
  await page.waitForURL('**/admin');
  await expectVisible(page.getByText('Most popular languages'));
  await expectVisible(page.getByRole('img', { name: 'Users per language' }));
  await shot('10-admin-overview');
});

await uiTest('UI-13', 'Administrator searches users and blocks an account', async () => {
  await page.getByRole('menuitem', { name: 'Users' }).click();
  await page.getByLabel('Search users').fill('hana');
  const row = page.locator('tr').filter({ hasText: 'Hana Kim' });
  await expectVisible(row);
  await row.getByRole('button', { name: 'Block' }).click();
  await page.locator('.ant-popconfirm').getByRole('button', { name: 'OK' }).click();
  await expectVisible(row.getByText('blocked'));
  await page.getByLabel('Search users').fill('');
  await page.waitForTimeout(800);
  await shot('11-admin-users');
});

await uiTest('UI-14', 'Administrator adds a language to the catalogue', async () => {
  await page.getByRole('menuitem', { name: 'Languages' }).click();
  await page.getByRole('button', { name: 'Add language' }).click();
  await page.getByLabel('ISO code').fill('nl');
  await page.getByRole('textbox', { name: 'Name' }).fill('Dutch');
  await page.getByRole('button', { name: 'Save' }).click();
  await expectVisible(page.getByRole('cell', { name: 'Dutch', exact: true }));
  await shot('12-admin-languages');
});

await uiTest('UI-15', 'Administrator resolves an open report with a note', async () => {
  await page.getByRole('menuitem', { name: 'Reports' }).click();
  const row = page.locator('tr').filter({ hasText: 'harassment' }).or(page.locator('tr').filter({ hasText: 'Harassment' }));
  await expectVisible(row);
  await shot('13-admin-reports');
  await row.first().getByRole('button', { name: 'Resolve' }).click();
  await page.getByPlaceholder('e.g. User warned by email').fill('Account already blocked.');
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expectVisible(page.getByText('Report resolved'));
  await logout();
});

await uiTest('UI-16', 'Pages fit a 1280px wide screen without horizontal scrolling', async () => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await login('youssef@example.com');
  await page.waitForURL('**/dashboard');
  for (const route of ['/dashboard', '/discover', '/connections', '/messages', '/profile']) {
    await page.goto(APP_URL + route);
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 0) throw new Error(`${route} overflows by ${overflow}px`);
  }
});

await uiTest('UI-17', 'Layout adapts to a mobile screen (menu in a drawer)', async () => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${APP_URL}/discover`);
  await expectVisible(page.getByRole('button', { name: 'Open menu' }));
  await expectVisible(page.getByTestId('partner-card'));
  await shot('14-mobile-discover');
});

/* ------------- Edit and delete flows (full CRUD loop for both roles) ------------- */

await uiTest('UI-18', 'User edits and then deletes an own chat message', async () => {
  await page.setViewportSize({ width: 1366, height: 820 });
  await page.goto(`${APP_URL}/messages`);
  await page.locator('.conversation').filter({ hasText: 'Emily Carter' }).click();
  const mine = page.getByTestId('chat-message').filter({ hasText: 'I will bring some English questions' });
  await expectVisible(mine);
  await mine.locator('xpath=..').getByRole('button', { name: 'Message options' }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await page.getByLabel('Message', { exact: true }).fill('Great! I will bring my English questions on Saturday.');
  await page.getByRole('button', { name: 'Save' }).click();
  const edited = page.getByTestId('chat-message').filter({ hasText: 'my English questions on Saturday' });
  await expectVisible(edited.getByText('edited'));

  await edited.locator('xpath=..').getByRole('button', { name: 'Message options' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.locator('.ant-modal-confirm').getByRole('button', { name: 'Delete' }).click();
  await edited.first().waitFor({ state: 'detached' });
});

await uiTest('UI-19', 'User changes a language level and removes the language', async () => {
  await page.goto(`${APP_URL}/profile`);
  await expectVisible(page.getByRole('cell', { name: 'French', exact: true }));
  await chooseOption(page.getByLabel('Level for French').first(), 'B1');
  await expectVisible(page.getByText('Level updated'));
  await page.getByRole('button', { name: 'Remove French' }).click();
  await page.locator('.ant-popconfirm').getByRole('button', { name: 'OK' }).click();
  await page.getByRole('cell', { name: 'French', exact: true }).first().waitFor({ state: 'detached' });
});

await uiTest('UI-20', 'A wrong current password shows an error and keeps the user logged in', async () => {
  await page.getByLabel('Current password').fill('NotMyPassword1');
  await page.getByLabel('New password').fill('NewPassword1');
  await page.getByRole('button', { name: 'Update password' }).click();
  await expectVisible(page.getByText('Current password is incorrect'));
  await page.waitForTimeout(500);
  if (!page.url().endsWith('/profile')) throw new Error(`user was sent to ${page.url()}`);
  await expectVisible(page.getByRole('cell', { name: 'Arabic' }));
});

await uiTest('UI-21', 'A search without results shows an empty state instead of a blank page', async () => {
  await page.goto(`${APP_URL}/discover`);
  await page.getByLabel('Search partners').fill('zzzz-no-such-partner');
  await page.getByLabel('Search partners').press('Enter');
  await expectVisible(page.getByText('No partner matches these filters'));
  await shot('15-empty-state');
  await logout();
});

await uiTest('UI-22', 'Administrator edits and then deletes a language', async () => {
  await login('admin@lingualink.com', 'Admin@123');
  await page.waitForURL('**/admin');
  await page.getByRole('menuitem', { name: 'Languages' }).click();
  const row = page.locator('tr').filter({ has: page.getByRole('cell', { name: 'Dutch', exact: true }) });
  await expectVisible(row);
  await row.getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Dutch (Nederlands)');
  await page.getByRole('button', { name: 'Save' }).click();
  const renamed = page.locator('tr').filter({ has: page.getByRole('cell', { name: 'Dutch (Nederlands)', exact: true }) });
  await expectVisible(renamed);
  await renamed.getByRole('button', { name: 'Delete' }).click();
  await page.locator('.ant-popconfirm').getByRole('button', { name: 'OK' }).click();
  await expectVisible(page.getByText('Dutch (Nederlands) deleted'));
  await renamed.first().waitFor({ state: 'detached' });
});

await uiTest('UI-23', 'Administrator unblocks the account blocked in UI-13', async () => {
  await page.getByRole('menuitem', { name: 'Users' }).click();
  await page.getByLabel('Search users').fill('hana');
  const row = page.locator('tr').filter({ hasText: 'Hana Kim' });
  await expectVisible(row.getByText('blocked'));
  await row.getByRole('button', { name: 'Unblock' }).click();
  await expectVisible(row.getByText('active'));
  await logout();
});

/* ------------------------- Homepage and live updates ------------------------- */

await uiTest('UI-24', 'Visitor homepage shows the live numbers from the database and leads to sign-up', async () => {
  const stats = await (await fetch(`${APP_URL}/api/public/stats`)).json();
  await page.goto(`${APP_URL}/`);
  await expectVisible(page.getByRole('heading', { name: /to a new language partner/ }));
  // The animated counter ends on the value returned by the API
  const learners = page.locator('.home-stat').filter({ hasText: 'active learners' }).locator('strong');
  await page.waitForFunction(
    ([element, expected]) => element.textContent === expected,
    [await learners.elementHandle(), String(stats.data.totals.learners)],
  );
  await expectVisible(page.locator('.lang-bar').first());
  await shot('17-homepage');
  await page.getByRole('link', { name: /Find my partner/ }).click();
  await page.waitForURL('**/register');
});

await uiTest('UI-25', 'A new message from a partner appears as a menu badge and a notification without reloading', async () => {
  await login('youssef@example.com');
  await page.waitForURL('**/dashboard');
  await expectVisible(page.getByText('Exchange tip'));
  // Emily (accepted partner, connection 1) sends a message through the API
  const auth = await (await fetch(`${APP_URL}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'emily@example.com', password: 'Password@123' }),
  })).json();
  const sent = await fetch(`${APP_URL}/api/connections/1/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.data.token}` },
    body: JSON.stringify({ content: 'Live notification test message' }),
  });
  if (sent.status !== 201) throw new Error(`message not sent (HTTP ${sent.status})`);
  // The layout polls every 15 s: wait up to 20 s for the notification
  const notice = page.locator('.ant-notification-notice').filter({ hasText: 'New message' });
  await notice.waitFor({ state: 'visible', timeout: 20000 });
  const badge = page.getByRole('menuitem', { name: /Messages/ }).locator('.ant-badge-count');
  await expectVisible(badge);
  // The dashboard card is refreshed too (no page reload)
  const unreadCard = page.locator('.stat-card').filter({ hasText: 'Unread messages' }).locator('.ant-statistic-content-value');
  await page.waitForFunction(([card, badgeEl]) => card.textContent.trim() === badgeEl.textContent.trim(),
    [await unreadCard.elementHandle(), await badge.elementHandle()]);
  if (!/^\(\d+\) LinguaLink/.test(await page.title())) throw new Error(`tab title not updated: ${await page.title()}`);
  await page.screenshot({ path: path.join(SHOT_DIR, '18-live-notification.png') });
  await notice.getByRole('button', { name: 'Open messages' }).click();
  await page.waitForURL('**/messages');
  await logout();
});

await browser.close();

writeFileSync(path.join(ROOT, 'e2e', 'ui-results.json'), JSON.stringify({ runAt: new Date().toISOString(), results }, null, 2));
const failed = results.filter((item) => item.result === 'Fail').length;
console.log(`\n${results.length - failed}/${results.length} UI tests passed.`);
process.exit(failed ? 1 : 0);
