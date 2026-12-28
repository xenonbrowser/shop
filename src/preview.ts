import type { ServerResponse } from 'node:http';
import { gallery } from './components/catalog.ts';
import { dialogs, productDetail } from './components/product.ts';
import { escape } from './components/ui.ts';
import { results } from './filters.ts';
import { shell } from './page.ts';
import type { DetailProduct } from './products.ts';

// The local demo and protected review share a renderer. The hosted shop stays separate.
export function previewPage(products: DetailProduct[], query = new URLSearchParams(), revision = '') {
  if (!products.length) throw Error('A preview needs at least one product');
  const result = results(products, query, true);
  const grid = gallery(result);
  if (query.get('fragment') === 'catalog') return `<main id="main">${grid}</main>`;
  const selected = products.find((p) => p.slug === query.get('view'));
  const body = selected ? productDetail(selected, products, result.params, query.get('photo')) : grid;
  const templates = products
    .map((item) => `<template data-product="${escape(item.slug)}">${productDetail(item, products)}</template>`)
    .join('');
  const extra =
    dialogs() +
    `<div hidden id="views" data-revision="${escape(revision)}">${selected ? `<template data-catalog>${grid}</template>` : ''}${templates}</div>`;
  return shell(body, 'preview', extra, selected ? selected.name + ' · Xenon Shop' : undefined);
}

export function servePreview(products: DetailProduct[], query: URLSearchParams, res: ServerResponse, revision = '') {
  const html = previewPage(products, query, revision);
  if (revision) res.setHeader('X-Catalog-Revision', revision);
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store' });
  res.end(html);
}
