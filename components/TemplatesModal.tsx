import React, { useState } from 'react';
import type { EmailData, Template } from '../types';

interface TemplatesModalProps {
  onClose: () => void;
  onLoad: (data: EmailData) => void;
  onDelete: (id: number) => void;
  templates: Record<string, Template[]>;
  isLoading: boolean;
}

const CategoryAccordion: React.FC<{
  categoryName: string;
  templates: Template[];
  onLoad: (data: EmailData) => void;
  onDelete: (id: number) => void;
}> = ({ categoryName, templates, onLoad, onDelete }) => {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden border border-slate-200">
      <h2>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex justify-between items-center p-3 font-bold text-md text-left bg-slate-50 hover:bg-slate-100 text-slate-700"
        >
          <span>{categoryName}</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2.5}
            stroke="currentColor"
            className={`w-5 h-5 transition-transform duration-300 text-slate-500 ${isOpen ? 'rotate-180' : ''}`}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
          </svg>
        </button>
      </h2>
      {isOpen && (
        <div className="p-2">
           <ul className="space-y-2">
              {templates.map(template => (
                <li key={template.id} className="flex justify-between items-center p-3 bg-white rounded-lg border border-slate-200">
                  <span className="font-medium text-slate-700 truncate pr-4">{template.name}</span>
                  <div className="space-x-2 flex-shrink-0">
                    <button onClick={() => onLoad(template.data)} className="px-3 py-1 text-sm font-semibold text-indigo-600 bg-indigo-100 rounded-md hover:bg-indigo-200 transition">
                      Load
                    </button>
                    <button onClick={() => onDelete(template.id)} className="px-3 py-1 text-sm font-semibold text-red-600 bg-red-100 rounded-md hover:bg-red-200 transition">
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
        </div>
      )}
    </div>
  );
};


const TemplatesModal: React.FC<TemplatesModalProps> = ({ onClose, onLoad, onDelete, templates, isLoading }) => {
  const categories = Object.keys(templates).sort();

  return (
     <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-labelledby="templates-modal-title">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl h-full max-h-[80vh] flex flex-col">
        <div className="flex justify-between items-center p-4 border-b">
          <h2 id="templates-modal-title" className="text-xl font-bold text-slate-800">My Templates</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-800" aria-label="Close">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="flex-1 p-4 overflow-y-auto bg-slate-50">
          {isLoading ? (
             <div className="flex items-center justify-center h-full">
                <svg className="animate-spin h-8 w-8 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
             </div>
          ) : categories.length > 0 ? (
            <div className="space-y-3">
              {categories.map(categoryName => (
                <CategoryAccordion 
                    key={categoryName}
                    categoryName={categoryName}
                    templates={templates[categoryName]}
                    onLoad={onLoad}
                    onDelete={onDelete}
                />
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
                <div className="text-center">
                    <p className="text-slate-500">You haven't saved any templates yet.</p>
                    <p className="text-sm text-slate-400 mt-1">Click the 'Save' button to create your first template.</p>
                </div>
            </div>
          )}
        </div>
        <div className="p-4 border-t bg-white">
          <button onClick={onClose} className="w-full bg-slate-600 text-white font-bold py-2 px-4 rounded-md hover:bg-slate-700 transition">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default TemplatesModal;
