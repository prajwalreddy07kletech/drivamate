import { useEffect, useState } from 'react';

export function useDbSync() {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const handler = () => setVersion((v) => v + 1);
    window.addEventListener('drivemate:db-updated', handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener('drivemate:db-updated', handler);
      window.removeEventListener('storage', handler);
    };
  }, []);

  return version;
}
