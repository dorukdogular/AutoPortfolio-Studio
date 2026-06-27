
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
        // ResizeObserver fires once on observe (gives initial size) then on every resize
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

    const scale = containerWidth > 0 ? containerWidth / PREVIEW_CONTENT_WIDTH : 0;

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
            {/*
              Container is position:relative + overflow:hidden so the
              1280-px-wide iframe is clipped to the visible area.
              The iframe is position:absolute so it doesn't affect flex sizing.
              height: (100/scale)% resolves against the container's definite
              flex height, giving: container_H / scale px, which after
              transform:scale(scale) becomes exactly container_H visually.
            */}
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
                            left: 0,
                            width: `${PREVIEW_CONTENT_WIDTH}px`,
                            height: `${100 / scale}%`,
                            border: 'none',
                            transformOrigin: 'top left',
                            transform: `scale(${scale})`,
                        }}
                        sandbox="allow-scripts allow-modals allow-same-origin"
                    />
                )}
            </div>
        </div>
    );
};

export default PortfolioPreview;
