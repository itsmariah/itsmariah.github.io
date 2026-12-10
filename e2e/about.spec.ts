import { test, expect } from './fixtures';

test.describe('sobre e currículo', () => {
  for (const { label, target } of [
    { label: 'Projetos', target: 'projetos' },
    { label: 'Certificados', target: 'certificados' },
    { label: 'Tecnologias', target: 'skills' },
  ]) {
    test(`o contador de ${label.toLowerCase()} leva à seção`, async ({ page }) => {
      await page.goto('/');
      await page.locator('.stats').getByRole('link', { name: new RegExp(`\\d+ ${label}`) }).click();
      await expect(page).toHaveURL(new RegExp(`#${target}$`));
      await expect(page.locator(`#${target}`)).toBeInViewport();
    });
  }

  test('o botão do currículo baixa o PDF do idioma do site', async ({ page }) => {
    await page.goto('/');
    const cv = page.getByRole('link', { name: 'Baixar CV' });
    await expect(cv).toHaveAttribute('href', '/assets/curriculo/Curriculo_Maria_Mariah.pdf');

    await page.getByRole('group', { name: 'Idioma' }).getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Download CV' })).toHaveAttribute('href', '/assets/curriculo/Resume_Maria_Mariah.pdf');

    for (const file of ['Curriculo_Maria_Mariah.pdf', 'Resume_Maria_Mariah.pdf']) {
      // O preview responde 200 com o index.html para arquivos que não existem: confere o tipo
      const response = await page.request.get(`/assets/curriculo/${file}`);
      expect(response.headers()['content-type'], file).toContain('application/pdf');
    }
  });
});
