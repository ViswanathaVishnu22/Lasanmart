import { ReactNode } from "react";
import ScrollToTop from "./ScrollToTop";

interface PageWrapperProps {
  children: ReactNode;
}

export default function PageWrapper({ children }: PageWrapperProps) {
  return (
    <>
      <ScrollToTop />
      {children}
    </>
  );
}
