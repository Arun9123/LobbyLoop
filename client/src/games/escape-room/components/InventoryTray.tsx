import type { RoomConfig } from '../types';

interface InventoryTrayProps {
  room: RoomConfig;
  inventory: string[];
  selectedItem: string | null;
  onSelectItem: (itemId: string | null) => void;
}

export function InventoryTray({
  room,
  inventory,
  selectedItem,
  onSelectItem,
}: InventoryTrayProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Shared Inventory ({inventory.length})
        </span>
        {selectedItem && (
          <span className="text-xs font-medium text-purple-700">
            Selected: {room.items[selectedItem]?.name} — tap a target hotspot
          </span>
        )}
      </div>

      {inventory.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500">
          No items collected yet. Rotate the room and tap hotspots to search for clues and tools.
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
                title={item.description}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  isSelected
                    ? 'border-purple-500 bg-purple-100 text-purple-800'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
