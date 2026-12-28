import { it, expect } from 'vitest';
import { samples } from '../scripts/demo.ts';
import { results } from '../src/filters.ts';
import { previewPage } from '../src/preview.ts';

it('sorts only available options by the requested size price across product types', () => {
  const query = new URLSearchParams('type=hoodies&type=zip-hoodies&size=M&sort=high');
  const result = results(samples, query, true);
  expect(result.rows.map((p) => [p.name, p.price])).toEqual([
    ['Sample Mist Zip', '$41.00'],
    ['Sample Mist Pullover', '$33.00'],
    ['Sample Ink Pullover', '$32.00'],
  ]);
  const fragment = previewPage(samples, new URLSearchParams(query.toString() + '&fragment=catalog'));
  expect(fragment).toContain('type=hoodies&amp;type=zip-hoodies&amp;sort=high&amp;size=M&amp;view=sample-mist-zip');
  expect(fragment).not.toContain('<template');
});
it('opens a photo link with the matching angle and a return path to the filtered catalog', () => {
  const html = previewPage(samples, new URLSearchParams('view=sample-ink-zip&photo=2&collection=racing-54'));
  const main = html.split('</main>')[0];
  expect(main).toContain('<title>Sample Ink Zip · Xenon Shop</title>');
  expect(main).toContain('href="/?collection=racing-54#catalog"');
  expect(main).toContain('class="angle" aria-live="polite">Back');
  expect(main).toContain('aria-label="M unavailable" disabled');
  expect(html).toContain('data-product="sample-mist-zip"');
  expect(html).not.toContain('/cart');
});
