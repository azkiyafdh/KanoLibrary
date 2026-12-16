import React from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface ConfirmDialogProps {
  open: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel,
  danger = true,
  onConfirm,
  onCancel,
}) => {
  const { t } = useLanguage();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C2118]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-md border border-[#DFD4B8] bg-[#FCF9F0] p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <h3
            id="confirm-dialog-title"
            className="font-serif text-lg font-semibold text-[#3D2E22]"
          >
            {title || t.common.confirmDeleteTitle}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t.common.close}
            className="p-1 text-[#7C6857] hover:text-[#3D2E22] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-3 text-sm text-[#5A4636] leading-relaxed">{message}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-[#5A4636] border border-[#DFD4B8] rounded-md hover:bg-[#EFE5C8] transition-colors whitespace-nowrap"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium text-[#FCF9F0] rounded-md transition-colors whitespace-nowrap ${
              danger
                ? 'bg-[#9E3B2E] hover:bg-[#822E23]'
                : 'bg-[#668B4A] hover:bg-[#52733A]'
            }`}
          >
            {confirmLabel || t.common.confirm}
          </button>
        </div>
      </div>
    </div>
  );
};
