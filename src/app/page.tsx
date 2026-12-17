import { headers } from 'next/headers';
import { preload } from 'react-dom';
import TeaParty from '@/components/TeaParty';
import { firstBook } from '@/lib/server/api';
export default async function Home() {
  // Start the model with the HTML rather than after three.js has loaded. Low priority so it never delays the page's own JS.
  preload('/models/teapot.glb', { as: 'fetch', crossOrigin: 'anonymous', fetchPriority: 'low' });
  // The book is in the first HTML, as this visitor may see it, so its pages are readable before any script runs.
  return <TeaParty book={await firstBook(await headers())}/>;
}
