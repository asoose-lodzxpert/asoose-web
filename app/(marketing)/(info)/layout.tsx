/** Company, help and legal pages: plain white reading pages. */
export default function InfoLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col bg-white">{children}</div>;
}
