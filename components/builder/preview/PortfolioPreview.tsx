
import React, { useState, useEffect, useRef } from 'react';
import type { PortfolioData, Theme } from '../../../types';
import { generatePreviewHtml } from '../../../services/portfolioGenerator';

interface PortfolioPreviewProps {
  data: PortfolioData;
  theme: Theme;
}

const PREVIEW_CONTENT_WIDTH = 1280;

const PortfolioPreview: React.FC<PortfolioPreviewProps> = ({ data, theme }) => {
    const [htmlSrcDoc, setHtmlSrcDoc] = useState('');
    const [containerWidth, setContainerWidth] = useState(0);
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const html = generatePreviewHtml(data, theme);
        setHtmlSrcDoc(html);
    }, [data, theme]);

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const observer = new ResizeObserver(([entry]) => {
            setContainerWidth(entry.contentRect.width);
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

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

    // Cap at 1 so we never zoom in beyond native size on very wide screens.
    // On screens where containerWidth > 1280, show at 1:1 and center.
    const scale = containerWidth > 0
        ? Math.min(containerWidth / PREVIEW_CONTENT_WIDTH, 1)
        : 0;

    // When scale < 1 the iframe is wider than the container in layout space,
    // so we use position:absolute + overflow:hidden to clip it.
    // height: (100/scale)% resolves against the container's flex height:
    //   container_H / scale → after transform:scale(scale) = container_H ✓
    // When scale = 1 no transform is needed; the iframe fits naturally.
    const isScaled = scale > 0 && scale < 1;
    const horizontalOffset = scale > 0 && !isScaled
        ? Math.round((containerWidth - PREVIEW_CONTENT_WIDTH) / 2)
        : 0;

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

            <div
                ref={containerRef}
                style={{ flex: 1, position: 'relative', overflow: 'hidden' }}
            >
                {scale > 0 && (
                    <iframe
                        ref={iframeRef}
                        srcDoc={htmlSrcDoc}
                        title="Portfolio Preview"
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: isScaled ? 0 : `${horizontalOffset}px`,
                            width: `${PREVIEW_CONTENT_WIDTH}px`,
                            height: isScaled ? `${100 / scale}%` : '100%',
                            border: 'none',
                            transformOrigin: 'top left',
                            transform: isScaled ? `scale(${scale})` : 'none',
                        }}
                        sandbox="allow-scripts allow-modals allow-same-origin"
                    />
                )}
            </div>
        </div>
    );
};

export default PortfolioPreview;
