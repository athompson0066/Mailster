
import React, { useState } from 'react';

interface ExportModalProps {
  htmlContent: string;
  onClose: () => void;
}

const ExportModal: React.FC<ExportModalProps> = ({ htmlContent, onClose }) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedSignature, setCopiedSignature] = useState(false);
  const [formatForWeb, setFormatForWeb] = useState(false);

  // Helper to strip outer HTML/Body tags for web embedding
  const getProcessedHtml = () => {
    if (!formatForWeb) return htmlContent;

    // Extract styles
    const styleMatch = htmlContent.match(/<style>([\s\S]*?)<\/style>/);
    const styleBlock = styleMatch ? `<style>${styleMatch[1]}</style>` : '';

    // Extract body content (inner HTML of body)
    const bodyMatch = htmlContent.match(/<body[^>]*>([\s\S]*?)<\/body>/);
    const bodyContent = bodyMatch ? bodyMatch[1] : htmlContent;

    return `<!-- Styles for Email Template -->
${styleBlock}

<!-- Email Content -->
<div class="email-embed-container">
${bodyContent}
</div>`;
  };

  const finalContent = getProcessedHtml();

  const handleCopyCode = () => {
    navigator.clipboard.writeText(finalContent);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopySignature = async () => {
    try {
        // For signature, we want the body content and styles, but not the outer html/body tags
        const styleMatch = htmlContent.match(/<style>([\s\S]*?)<\/style>/);
        const styleBlock = styleMatch ? `<style>${styleMatch[1]}</style>` : '';
        const bodyMatch = htmlContent.match(/<body[^>]*>([\s\S]*?)<\/body>/);
        const bodyContent = bodyMatch ? bodyMatch[1] : htmlContent;
        
        const signatureHtml = `${styleBlock}\n${bodyContent}`;
        
        const htmlBlob = new Blob([signatureHtml], { type: 'text/html' });
        // Create a plain text fallback that isn't just raw HTML code, but the text content
        const textBlob = new Blob([signatureHtml.replace(/<[^>]*>/g, ' ')], { type: 'text/plain' });

        await navigator.clipboard.write([
            new ClipboardItem({
                'text/html': htmlBlob,
                'text/plain': textBlob
            })
        ]);
        
        setCopiedSignature(true);
        setTimeout(() => setCopiedSignature(false), 2000);
    } catch (err) {
        console.error('Failed to copy signature:', err);
        // Fallback for browsers that don't support ClipboardItem (e.g. Firefox default config)
        // We can't easily do a fallback for "visual" copy without user selection, 
        // but let's try a simple alert or fallback to code copy if desperate.
        alert('Could not copy visual content automatically. Please manually select the preview and copy it, or use Chrome/Edge/Safari.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl h-full max-h-[90vh] flex flex-col md:flex-row overflow-hidden">
        
        {/* Left Side: Options & Code */}
        <div className="w-full md:w-1/2 flex flex-col border-r border-slate-200">
            <div className="flex justify-between items-center p-4 border-b">
            <h2 className="text-xl font-bold text-slate-800">Export HTML</h2>
            <button onClick={onClose} className="text-slate-500 hover:text-slate-800 md:hidden">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
            </div>
            
            <div className="p-4 bg-indigo-50 border-b border-indigo-100">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-indigo-900">Strip Outer Tags (Web/Wordpress)</span>
                    <button
                        role="switch"
                        aria-checked={formatForWeb}
                        onClick={() => setFormatForWeb(!formatForWeb)}
                        className={`relative inline-flex items-center h-6 rounded-full w-11 cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${formatForWeb ? 'bg-indigo-600' : 'bg-slate-300'}`}
                    >
                        <span
                            className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${formatForWeb ? 'translate-x-6' : 'translate-x-1'}`}
                            aria-hidden="true"
                        />
                    </button>
                </div>
                <p className="text-xs text-indigo-700">Use this if you are pasting the code into a website builder.</p>
            </div>

            <div className="flex-1 p-4 overflow-hidden flex flex-col">
            <label className="text-xs font-bold text-slate-500 uppercase mb-2">HTML Source Code</label>
            <textarea
                readOnly
                value={finalContent}
                className="flex-1 w-full p-2 border border-slate-300 rounded-md resize-none font-mono text-xs bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            </div>
            <div className="p-4 border-t">
            <button
                onClick={handleCopyCode}
                className="w-full bg-slate-600 text-white font-bold py-2 px-4 rounded-md hover:bg-slate-700 transition"
            >
                {copiedCode ? 'Copied Code!' : 'Copy HTML Code'}
            </button>
            </div>
        </div>

        {/* Right Side: Signature Preview & Action */}
        <div className="w-full md:w-1/2 flex flex-col bg-slate-50">
            <div className="flex justify-between items-center p-4 border-b bg-white">
                <h2 className="text-xl font-bold text-slate-800">For Email Signatures</h2>
                <button onClick={onClose} className="text-slate-500 hover:text-slate-800 hidden md:block">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
            
            <div className="p-4 flex-1 overflow-y-auto">
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 mb-4">
                    <h3 className="text-sm font-bold text-yellow-800 mb-1">How to use in Gmail/Outlook:</h3>
                    <ol className="list-decimal list-inside text-xs text-yellow-800 space-y-1">
                        <li>Click the <strong>Copy Visual Signature</strong> button below.</li>
                        <li>Go to your email settings (Signature section).</li>
                        <li><strong>Paste (Ctrl+V or Cmd+V)</strong> directly into the signature text box.</li>
                        <li>Do <strong>not</strong> paste the HTML code on the left.</li>
                    </ol>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-2 shadow-sm overflow-hidden min-h-[200px] flex items-center justify-center">
                    {/* We render an iframe here to show exactly what will be copied, basically a mini preview */}
                     <iframe
                        srcDoc={htmlContent}
                        title="Signature Preview"
                        className="w-full h-[300px] border-none pointer-events-none"
                        style={{ transform: 'scale(0.8)', transformOrigin: 'top center' }}
                    />
                </div>
            </div>

            <div className="p-4 border-t bg-white">
                 <button
                    onClick={handleCopySignature}
                    className="w-full bg-indigo-600 text-white font-bold py-3 px-4 rounded-md hover:bg-indigo-700 transition shadow-md flex items-center justify-center"
                >
                    {copiedSignature ? (
                        <>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            Copied Visual! Now Paste in Gmail.
                        </>
                    ) : (
                        <>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M8 2a1 1 0 000 2h2a1 1 0 100-2H8z" />
                                <path d="M3 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v6h-4.586l1.293-1.293a1 1 0 00-1.414-1.414l-3 3a1 1 0 000 1.414l3 3a1 1 0 001.414-1.414L10.414 13H15v3a2 2 0 01-2 2H5a2 2 0 01-2-2V5zM15 11h2a1 1 0 110 2h-2v-2z" />
                            </svg>
                            Copy Visual Signature
                        </>
                    )}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ExportModal;
