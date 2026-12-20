import { LOGOS } from './logos';
// The tradition's emblem, animated with CSS (see .lg-* in index.css).
export default function FaithLogo({ slug, className = '', main, accent }) {
  let html = LOGOS[slug];
  if (!html) return null;
  if (main) html = html.replaceAll('#fff', main);
  if (accent) html = html.replaceAll('#FFD166', accent);
  return <svg viewBox="0 0 100 100" className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
}
