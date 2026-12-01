import { notFound } from 'next/navigation';

/** Any unknown path inside a locale shows the branded 404. */
export default function CatchAll() {
  notFound();
}
