// The torn edge of the page: paper on one side, the room showing through on the other (src/lib/tear.ts draws it).
// Decoration only: hidden from assistive tech and never in the pointer's way.
import { tear, type Kind } from '@/lib/tear';

const shapes = { top: tear('top'), middle: tear('middle'), bottom: tear('bottom'), across: tear('across') };

export default function Tear({ kind }: { kind: Kind }) {
  const { viewBox, paper, fibres } = shapes[kind];
  return <svg className={`tear tear-${kind}`} viewBox={viewBox} preserveAspectRatio={kind === 'middle' ? 'none' : kind === 'across' ? 'xMinYMin slice' : kind === 'top' ? 'xMinYMax slice' : 'xMinYMin slice'} aria-hidden focusable="false">
    <path className="tear-fibres" d={fibres}/>
    <path className="tear-paper" d={paper}/>
  </svg>;
}
