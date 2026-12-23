/** Reusable bottom-sheet modal. */
export default function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center">
      <button
        aria-label="Close"
        onClick={onClose}
        className="scrim-enter absolute inset-0 bg-black/50"
      />
      <div
        className="sheet sheet-enter relative w-full max-w-md
                   p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] max-h-[85vh] overflow-y-auto"
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-edge" />
        {title && (
          <h3 className="mb-4 text-[22px] font-semibold">{title}</h3>
        )}
        {children}
      </div>
    </div>
  );
}
