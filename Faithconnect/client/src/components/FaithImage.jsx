import { useState } from 'react';
// Shows an image if the file exists; otherwise renders nothing so the themed background shows through.
export default function FaithImage({ src, alt = '', className = '' }) {
  const [bad, setBad] = useState(false);
  if (!src || bad) return null;
  return <img src={src} alt={alt} loading="lazy" onError={() => setBad(true)} className={className} />;
}
