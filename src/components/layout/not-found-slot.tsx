'use client';

import { createContext, useContext, type ReactNode } from 'react';

const NotFoundContext = createContext<ReactNode>(null);

export function NotFoundProvider({ page, children }: { page: ReactNode; children: ReactNode }) {
  return <NotFoundContext value={page}>{children}</NotFoundContext>;
}

export function NotFoundSlot() {
  return useContext(NotFoundContext);
}
