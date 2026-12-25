import { headers } from 'next/headers';
import { preload } from 'react-dom';
import TeaParty from '@/components/TeaParty';
import { firstBook } from '@/lib/server/api';
export default async function Home() {
  // The room photo is a CSS background, found only once the stylesheet is parsed; it is the largest paint on a wide
  // screen, so the first HTML asks for it.
  preload('/room/oak-window.webp', { as: 'image', type: 'image/webp' });
  // No model preload here: a browser without WebGL must not download it. TeapotStage starts it once it knows.
  // The book is in the first HTML, as this visitor may see it, so its pages are readable before any script runs.
  return <TeaParty book={await firstBook(await headers())}/>;
}
