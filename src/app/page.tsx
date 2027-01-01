import { headers } from 'next/headers';
import TeaParty from '@/components/TeaParty';
import { firstBook } from '@/lib/server/api';
export default async function Home() {
  // No model preload here: a browser without WebGL must not download it. TeapotStage starts it once it knows.
  // The book is in the first HTML, as this visitor may see it, so its pages are readable before any script runs.
  return <TeaParty book={await firstBook(await headers())}/>;
}
