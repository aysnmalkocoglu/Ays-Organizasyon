import { createContext, useContext, type ReactNode } from 'react';

const GuestViewContext = createContext(false);

export function GuestViewProvider({ children }: { children: ReactNode }) {
  return <GuestViewContext.Provider value={true}>{children}</GuestViewContext.Provider>;
}

export function useIsGuestView(): boolean {
  return useContext(GuestViewContext);
}
