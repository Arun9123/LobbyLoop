import type { ItemIconId, RoomConfig } from '../types';

interface InventoryTrayProps {
  room: RoomConfig;
  inventory: string[];
  selectedItem: string | null;
  onSelectItem: (itemId: string | null) => void;
}

function ItemIcon({ icon }: { icon: ItemIconId }) {
  switch (icon) {
    case 'uv-light':
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0">
          <rect x="2" y="7" width="11" height="6" rx="2" fill="#7c3aed" />
          <rect x="13" y="5.5" width="4" height="9" rx="1" fill="#c4b5fd" />
        </svg>
      );
    case 'brass-key':
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0">
          <circle cx="6" cy="10" r="3.5" fill="none" stroke="#d97706" strokeWidth="2" />
          <path d="M9.5 10 H18 M15 10 V13 M17.5 10 V12.5" stroke="#d97706" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'cipher-note':
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0">
          <rect x="4" y="2.5" width="12" height="15" rx="2" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
          <path d="M7 7 H13 M7 10 H13 M7 13 H11" stroke="#92400e" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'vault-blueprint':
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0">
          <rect x="3" y="3" width="14" height="14" rx="2" fill="#1d4ed8" />
          <path d="M6 7 H14 M6 10 H11 M6 13 H14" stroke="#bfdbfe" strokeWidth="1.3" />
        </svg>
      );
    case 'crew-keycard':
    case 'vault-keycard':
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0">
          <rect x="2.5" y="4.5" width="15" height="11" rx="2" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.4" />
          <rect x="5" y="7.5" width="4" height="3" rx="0.5" fill="#fbbf24" />
          <line x1="11" y1="9" x2="15" y2="9" stroke="#38bdf8" strokeWidth="1.4" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0">
          <circle cx="10" cy="10" r="6" fill="#0284c7" />
          <circle cx="10" cy="10" r="2.5" fill="#e0f2fe" />
        </svg>
      );
  }
}

export function InventoryTray({
  room,
  inventory,
  selectedItem,
  onSelectItem,
}: InventoryTrayProps) {
  const activeItem = selectedItem ? room.items[selectedItem] : null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Shared Inventory ({inventory.length})
        </span>
        {activeItem && (
          <button
            type="button"
            onClick={() => onSelectItem(null)}
            className="text-xs font-semibold text-slate-400 hover:text-slate-700"
          >
            Deselect
          </button>
        )}
      </div>

      {inventory.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500">
          No items collected yet. Rotate the room 360° and tap objects to search for clues and tools.
        </p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          {inventory.map((itemId) => {
            const item = room.items[itemId];
            if (!item) return null;
            const isSelected = selectedItem === itemId;
            return (
              <button
                key={itemId}
                type="button"
                onClick={() => onSelectItem(isSelected ? null : itemId)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  isSelected
                    ? 'border-violet-500 bg-violet-50 text-violet-900 shadow-xs ring-1 ring-violet-400'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                <ItemIcon icon={item.icon} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {activeItem && (
        <div className="mt-2.5 rounded-xl border border-violet-200/80 bg-violet-50/70 px-3 py-2 text-xs text-violet-950">
          <span className="font-bold">{activeItem.name}:</span> {activeItem.description}
        </div>
      )}
    </div>
  );
}
