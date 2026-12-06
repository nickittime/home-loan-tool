'use client';

import type { ReactNode } from 'react';
import { useResource } from '@/lib/hooks';
import { Button, LoadError, Loading } from '../ui';

/** Loads one admin resource and handles its loading, error and refresh states. */
export function ResourceView<T>({ load, children }: {
  load: () => Promise<T>;
  children: (data: T, reload: () => void) => ReactNode;
}) {
  const { data, loading, error, reload } = useResource(load);
  return (
    <>
      {error && <LoadError message={error} onRetry={reload} />}
      {!data && loading && <Loading />}
      {data && (
        <>
          <Button variant="link" busy={loading} onClick={reload}>Refresh</Button>
          {children(data, reload)}
        </>
      )}
    </>
  );
}
