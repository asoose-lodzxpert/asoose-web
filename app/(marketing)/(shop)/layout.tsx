/** Shopping pages sit on a soft canvas so white cards stand out from the page. */
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col bg-canvas">{children}</div>;
}
