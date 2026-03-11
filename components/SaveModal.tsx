import React, { useState, useEffect } from 'react';
import type { Template } from '../types';

interface SaveModalProps {
  onClose: () => void;
  onSave: (details: { name: string; category: string }) => void;
  templates: Record<string, Template[]>;
}

const SaveModal: React.FC<SaveModalProps> = ({ onClose, onSave, templates }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [isOverwriting, setIsOverwriting] = useState(false);

  const existingCategories = Object.keys(templates);

  useEffect(() => {
    const checkOverwrite = () => {
      if (!name.trim() || !category.trim()) {
        return false;
      }
      const categoryTemplates = templates[category.trim()];
      return categoryTemplates?.some(t => t.name.toLowerCase() === name.trim().toLowerCase()) || false;
    };
    setIsOverwriting(checkOverwrite());
  }, [name, category, templates]);

  const handleSave = () => {
    if (name.trim() && category.trim()) {
      onSave({ name: name.trim(), category: category.trim() });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
        handleSave();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-labelledby="save-modal-title">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div className="flex justify-between items-center p-4 border-b">
          <h2 id="save-modal-title" className="text-xl font-bold text-slate-800">Save Template</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-800" aria-label="Close">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label htmlFor="template-name" className="block text-sm font-medium text-slate-700">Template Name</label>
            <input
              id="template-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={handleKeyDown}
              className="mt-1 w-full p-2 border border-slate-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="e.g., Summer Sale Newsletter"
              autoFocus
            />
          </div>
           <div>
            <label htmlFor="template-category" className="block text-sm font-medium text-slate-700">Category</label>
             <input
              id="template-category"
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              onKeyDown={handleKeyDown}
              className="mt-1 w-full p-2 border border-slate-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="e.g., Promotions, Announcements"
              list="category-suggestions"
            />
            {existingCategories.length > 0 && (
                <datalist id="category-suggestions">
                    {existingCategories.map(cat => <option key={cat} value={cat} />)}
                </datalist>
            )}
          </div>
          {isOverwriting && (
            <p className="text-sm text-amber-600" role="alert">A template with this name already exists in this category. Saving will overwrite it.</p>
          )}
        </div>
        <div className="flex justify-end p-4 border-t bg-slate-50 rounded-b-lg space-x-2">
          <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!name.trim() || !category.trim()}
            className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isOverwriting ? 'Overwrite' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SaveModal;
