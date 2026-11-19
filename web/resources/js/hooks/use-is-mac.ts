import { useEffect, useState } from 'react';

/** False on the server and first render (no hydration mismatch), then detected. */
export function useIsMac(): boolean {
    const [isMac, setIsMac] = useState(false);

    useEffect(() => {
        setIsMac(/Mac|iPhone|iPad/.test(navigator.userAgent));
    }, []);

    return isMac;
}
