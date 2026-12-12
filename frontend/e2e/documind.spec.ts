import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

test('enterprise workflow: register admin, create project, upload PDF, dashboard charts, AI chat, security center, reports', async ({
  page,
}) => {
  const uniqueEmail = `ent_${Date.now()}@documind.ai`;
  const fixturesDir = path.resolve(process.cwd(), 'e2e/fixtures');
  const pdf1 = path.join(fixturesDir, 'doc_alpha.pdf');
  const pdf2 = path.join(fixturesDir, 'doc_beta.pdf');

  expect(fs.existsSync(pdf1)).toBeTruthy();
  expect(fs.existsSync(pdf2)).toBeTruthy();

  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  // 1. Register on /auth
  await page.goto('/auth');
  await page.getByRole('button', { name: /Create Account/i }).click();
  await page.getByLabel('Full Name').fill('Enterprise Director');
  await page.getByLabel('Email Address').fill(uniqueEmail);
  await page.getByLabel('Password').fill('StrongPass123!');
  await page.getByRole('button', { name: /Create Researcher Account/i }).click();

  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText('Welcome to DocuMind AI')).toBeVisible();

  // 2. Create a Project in Project Analytics
  await page.getByRole('navigation').getByRole('link', { name: 'Project Analytics' }).click();
  await expect(page).toHaveURL(/\/projects/);
  await page.getByRole('button', { name: /New Project/i }).click();
  await page.getByPlaceholder(/Project Name/i).fill('Dubai Marina Tower A');
  await page.getByPlaceholder(/Code/i).fill('DXB-MTR');
  await page.getByRole('button', { name: 'Create Project' }).click();
  await expect(page.getByText(/DXB-MTR · Dubai Marina Tower A/i)).toBeVisible({ timeout: 10_000 });

  // 3. Upload PDFs into Document Intelligence Center
  await page.getByRole('link', { name: 'Document Intelligence' }).click();
  await expect(page).toHaveURL(/\/upload/);
  await page.locator('input[type="file"]').setInputFiles([pdf1, pdf2]);
  await page.getByRole('button', { name: 'Start Ingestion' }).click();
  await expect(page.getByText('Processing Queue')).toBeVisible();
  await expect(page.getByText('Processed', { exact: true })).toHaveCount(2, { timeout: 15_000 });

  // 4. Verify Document Library & Document Details
  await page.getByRole('link', { name: 'Document Library', exact: true }).click();
  await expect(page).toHaveURL(/\/documents/);
  await page.getByRole('link', { name: 'Details' }).first().click();
  await expect(page).toHaveURL(/\/documents\/[0-9a-f-]+/);
  await expect(page.getByText('Extracted Text & Chunks')).toBeVisible();

  // 5. AI Assistant streaming Q&A + citation inspection
  await page.getByRole('link', { name: 'AI Assistant', exact: true }).click();
  await expect(page).toHaveURL(/\/research/);
  await page
    .getByPlaceholder(/Ask a question, follow-up/i)
    .fill('What was the pgvector retrieval latency in Q1 and Q2?');
  await page.getByRole('button', { name: 'Ask' }).click();
  await expect(page.getByText(/Based on the retrieved document evidence/i)).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByText('Source Inspection Panel')).toBeVisible();

  // 6. Security Center live probes (first registered user is admin)
  await page.getByRole('navigation').getByRole('link', { name: 'Security Center', exact: true }).click();
  await expect(page).toHaveURL(/\/security/);
  await expect(page.getByText('Security Intelligence Center')).toBeVisible();
  await page.getByRole('button', { name: /Run Security Verification/i }).click();
  await expect(page.getByText('SEC-AUTH-01')).toBeVisible({ timeout: 15_000 });

  // 7. Audit History & User Management (RBAC routes)
  await page.getByRole('link', { name: 'Audit History', exact: true }).click();
  await expect(page).toHaveURL(/\/audit/);
  await expect(page.getByText('security.run_checks').first()).toBeVisible({ timeout: 10_000 });

  await page.getByRole('link', { name: 'User Management', exact: true }).click();
  await expect(page).toHaveURL(/\/users/);
  await expect(page.getByText(uniqueEmail)).toBeVisible();

  // 8. Reports & Export Center
  await page.getByRole('link', { name: 'Reports', exact: true }).click();
  await expect(page).toHaveURL(/\/reports/);
  await page.getByRole('button', { name: 'Generate Report' }).click();
  await expect(page.getByText(/DocuMind AI Branded Report/i)).toBeVisible({ timeout: 15_000 });

  // 9. Overview Dashboard displays real KPIs & charts
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText('Document Processing Analytics')).toBeVisible();

  expect(consoleErrors).toEqual([]);
});
