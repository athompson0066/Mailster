
import React from 'react';
import type { EmailData } from '../types';
import { useEmailGenerator } from '../hooks/useEmailGenerator';

interface PreviewProps {
  emailData: EmailData;
  previewMode: 'desktop' | 'mobile';
}

const Preview: React.FC<PreviewProps> = ({ emailData, previewMode }) => {
  const { generateEmailHtml } = useEmailGenerator();
  const emailHtml = generateEmailHtml(emailData);

  const isMobile = previewMode === 'mobile';

  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-slate-200 p-4 md:p-8">
      <div className={`transition-all duration-300 ease-in-out ${isMobile ? 'w-[375px] h-[667px]' : 'w-full h-full'}`}>
        <div className={`bg-white rounded-lg shadow-2xl w-full h-full ${isMobile ? 'border-8 border-slate-800' : ''}`}>
          <iframe
            srcDoc={emailHtml}
            title="Email Preview"
            className="w-full h-full border-none"
          />
        </div>
      </div>
    </div>
  );
};

export default Preview;
