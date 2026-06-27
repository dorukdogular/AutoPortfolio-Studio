
import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { PortfolioData, Theme } from '../../../types';
import { generatePreviewHtml } from '../../../services/portfolioGenerator';

interface PortfolioPreviewProps {
  data: PortfolioData;
  theme: Theme;
}

const PREVIEW_CONTENT_WIDTH = 1280;

const PortfolioPreview: React.FC<PortfolioPreviewProps> = ({ data, theme }) => {
    const [htmlSrcDoc, setHtmlSrcDoc] = useState('');
    const [scale, setScale] = useState(1);
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const html = generatePreviewHtml(data, theme);
        setHtmlSrcDoc(html);
    }, [data, theme]);

    const updateScale = useCallback(() => {
        if (containerRef.current) {
            const containerWidth = containerRef.current.offsetWidth;
            setScale(containerWidth / PREVIEW_CONTENT_WIDTH);
        }
    }, []);

    useEffect(() => {
        updateScale();
        const observer = new ResizeObserver(updateScale);
        if (containerRef.current) {
            observer.observe(containerRef.current);
        }
        return () => observer.disconnect();
    }, [updateScale]);

    useEffect(() => {
        const handleMessage = (e: MessageEvent) => {
            if (e.data && e.data.type === 'print-portfolio') {
                const iframe = iframeRef.current;
                if (iframe && iframe.contentWindow) {
                    try {
                        iframe.contentWindow.focus();
                        iframe.contentWindow.print();
                    } catch (err) {
                        console.error('Iframe print failed, falling back to window print:', err);
                        window.print();
                    }
                }
            }
        };
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, []);

    return (
        <div className="w-full h-full bg-gray-800 rounded-lg shadow-lg overflow-hidden flex flex-col">
            <div className="bg-gray-700 px-4 py-2 flex items-center flex-shrink-0">
                <div className="flex space-x-1.5">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                </div>
                <div className="flex-grow text-center text-sm text-gray-300">
                    Live Preview
                </div>
            </div>
            <div ref={containerRef} className="relative flex-1 overflow-hidden">
                <iframe
                    ref={iframeRef}
                    srcDoc={htmlSrcDoc}
                    title="Portfolio Preview"
                    style={{
                        width: `${PREVIEW_CONTENT_WIDTH}px`,
                        height: `${scale > 0 ? Math.round(100 / scale) : 100}%`,
                        border: 'none',
                        transformOrigin: 'top left',
                        transform: `scale(${scale})`,
                    }}
                    sandbox="allow-scripts allow-modals allow-same-origin"
                />
            </div>
        </div>
    );
};

export default PortfolioPreview;
