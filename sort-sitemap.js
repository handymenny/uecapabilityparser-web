import { readFile, writeFile } from 'node:fs/promises';

const xmlFilePath = process.argv[2];
const xml = await readFile(xmlFilePath, 'utf-8');

const urlPattern = /<url>[\s\S]*?<\/url>/g;
const urls = [...xml.matchAll(urlPattern)].map((match) => ({
  xml: match[0],
  loc: match[0].match(/<loc>([\s\S]*?)<\/loc>/)?.[1].trim() ?? '',
}));

if (urls.length === 0) {
  throw new Error('No URLs found in sitemap');
}

urls.sort((a, b) => a.loc.localeCompare(b.loc));

let index = 0;
const sortedXml = xml.replace(urlPattern, () => urls[index++].xml);
await writeFile(xmlFilePath, sortedXml, 'utf-8');
console.log('Sorted sitemap saved successfully.');
