import { test, expect } from '@playwright/test';

async function acceptDialogs(page) {
  const messages = [];
  page.on('dialog', async (dialog) => {
    messages.push(dialog.message());
    await dialog.accept();
  });
  return messages;
}

async function invoiceSearch(request, params) {
  const response = await request.get('/api/invoice/search', { params });
  expect(response.ok()).toBeTruthy();
  return response.json();
}

test('billing saves a customer invoice with a custom date', async ({ page, request }) => {
  const dialogs = await acceptDialogs(page);

  await page.goto('/billing');
  const search = page.locator('#billing-search');
  await expect(search).toBeVisible();
  await search.fill('E2E Billing Paracetamol');

  const row = page.locator('tr', { hasText: 'E2E Billing Paracetamol' }).first();
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: /^Add$/ }).click();

  await page.locator('#customer-name').fill('E2E Billing Customer');

  const dateInput = page.locator('#invoice-date');
  await expect(dateInput).not.toHaveValue('');
  await dateInput.fill('2025-07-15');
  await expect(dateInput).toHaveValue('2025-07-15');

  await page.getByRole('button', { name: 'Review & checkout' }).click();
  await expect(page.locator('#checkout-invoice-date')).toHaveValue('2025-07-15');

  await page.getByRole('button', { name: 'Save & generate PDF' }).click();
  await expect.poll(() => dialogs.includes('Invoice Saved Successfully')).toBe(true);

  const data = await invoiceSearch(request, {
    date: '2025-07-15',
    q: 'E2E Billing Customer',
  });

  expect(data.total).toBe(1);
  expect(data.invoices[0].customerName).toBe('E2E Billing Customer');
  expect(data.invoices[0].date.startsWith('2025-07-15')).toBe(true);
  expect(data.invoices[0].itemCount).toBe(1);
});

test('editing an existing invoice updates its date', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.getByText('Sales & invoices')).toBeVisible();

  await page.getByRole('button', { name: 'All dates' }).click();
  await page.locator('#sales-search').fill('E2E-INV-EDIT');

  const row = page.locator('tr', { hasText: 'E2E-INV-EDIT' }).first();
  await expect(row).toBeVisible();
  await row.locator('button[title="Edit invoice and adjust stock"]').click();

  const dateInput = page.locator('#edit-invoice-date');
  await expect(dateInput).toBeVisible();
  await dateInput.fill('2025-08-20');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(dateInput).toBeHidden();

  const data = await invoiceSearch(request, { q: 'E2E-INV-EDIT' });
  expect(data.total).toBe(1);
  expect(data.invoices[0].date.startsWith('2025-08-20')).toBe(true);
});

test('purchase entry saves a bill', async ({ page, request }) => {
  const dialogs = await acceptDialogs(page);

  await page.goto('/add');
  await expect(page.locator('#purchase-invoice')).toBeVisible();

  await page.locator('#purchase-invoice').fill('E2E-PUR-NEW');
  await page.locator('#purchase-date').fill('2026-11-02');
  await page.locator('#supplier-name').fill('E2E NEW SUPPLIER');
  await page.locator('#supplier-drug').fill('DL-NEW');
  await page.locator('#supplier-contact').fill('9000000002');

  await page.getByLabel('Product name for line 1').fill('E2E Purchase New Medicine');
  await page.getByLabel('Company for line 1').fill('E2E Pharma');
  await page.getByLabel('Batch number for line 1').fill('E2E-PUR-NEW');
  await page.getByLabel('Expiry date for line 1').fill('2028-12-31');
  await page.getByLabel('Quantity for line 1', { exact: true }).fill('4');
  await page.getByLabel('MRP for line 1').fill('25');
  await page.getByLabel('Unit price for line 1').fill('20');
  await page.getByLabel('Discount percentage for line 1').fill('0');
  await page.getByLabel('GST percentage for line 1').fill('12');

  await page.getByRole('button', { name: 'Save purchase' }).click();
  await expect.poll(() => dialogs.includes('Bill added successfully!')).toBe(true);
  await expect(page.locator('#purchase-invoice')).toHaveValue('');

  const response = await request.get('/api/sqlbills/bills', {
    params: { invoice: 'E2E-PUR-NEW', limit: 10 },
  });
  expect(response.ok()).toBeTruthy();
  const data = await response.json();
  expect(data.total).toBe(1);
  expect(data.bills[0].supplierName).toBe('E2E NEW SUPPLIER');
  expect(data.bills[0].products[0].batchNumber).toBe('E2E-PUR-NEW');
});

test('all purchases finds bills by batch number', async ({ page }) => {
  await page.goto('/inventory?tab=all-purchase');

  const batchInput = page.locator('input[aria-label="Search bills by batch number"]');
  await expect(batchInput).toBeVisible();
  await batchInput.fill('E2EBATCH-PUR');

  await expect(page.getByText('1 supplier found')).toBeVisible();
  await page.locator('button', { hasText: 'E2E SUPPLIER' }).first().click();

  await expect(page.getByText('E2E-PUR-1').first()).toBeVisible();

  const billRow = page.locator('tr', { hasText: 'E2E-PUR-1' }).first();
  await billRow.getByRole('button', { name: 'View' }).click();
  await expect(page.getByText('E2EBATCH-PUR').first()).toBeVisible();
});
