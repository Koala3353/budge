import { useState } from "react";
import Modal from "./Modal.jsx";
import { CATEGORY_COLORS } from "./catColors.js";

/**
 * Add/edit a category. `category` null => add mode.
 * onSave({ id?, name, icon, color }); onDelete(id) only shown in edit mode.
 */
export default function CategoryEditor({ category, canDelete, onSave, onDelete, onClose }) {
  const isEdit = !!category;
  const [name, setName] = useState(category?.name || "");
  const [icon, setIcon] = useState(category?.icon || "💸");
  const [color, setColor] = useState(category?.color || CATEGORY_COLORS[0]);

  const valid = name.trim().length > 0 && icon.trim().length > 0;

  return (
    <Modal title={isEdit ? "Edit category" : "Add category"} onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[0.875rem] text-2xl"
            style={{ backgroundColor: color }}
          >
            {icon || "❔"}
          </span>
          <div className="flex-1">
            <label className="mb-1 block font-semibold">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Groceries"
              className="w-full field px-3 py-2.5"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block font-semibold">
            Emoji
          </label>
          <input
            value={icon}
            onChange={(e) => setIcon([...e.target.value].slice(-2).join(""))}
            placeholder="🍜"
            className="w-24 field px-3 py-2.5 text-center text-2xl"
          />
        </div>

        <div>
          <label className="mb-2 block font-semibold">Color</label>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                aria-label={c}
                className={`h-11 w-11 rounded-[0.875rem] ${
                  color === c ? "ring-[3px] ring-offset-2 ring-gray-900 ring-offset-page dark:ring-white" : ""
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <button
            disabled={!valid}
            onClick={() => onSave({ id: category?.id, name: name.trim(), icon: icon.trim(), color })}
            className={`w-full rounded-2xl py-3.5 text-base font-semibold transition ${
              valid
                ? "btn btn-go"
                : "btn-off"
            }`}
          >
            {isEdit ? "Save changes" : "Add category"}
          </button>
          {isEdit && (
            <button
              disabled={!canDelete}
              onClick={() => onDelete(category.id)}
              className={`w-full rounded-2xl py-3.5 text-base font-semibold transition ${
                canDelete
                  ? "btn btn-danger"
                  : "btn-off"
              }`}
            >
              {canDelete ? "Delete category" : "Can't delete the last category"}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
