'use client';

import {useEffect, useState} from 'react';

/** True when the viewport is at or below the given max-width (default phone). */
export function useNarrowScreen(query = '(max-width: 639px)') {
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    const apply = () => setNarrow(media.matches);
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [query]);

  return narrow;
}
