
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
    const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const html = generatePreviewHtml(data, theme);
        setHtmlSrcDoc(html);
    }, [data, theme]);

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const observer = new ResizeObserver(entries => {
            const { width, height } = entries[0].contentRect;
            setContainerSize({ width, height });
        });
        observer.observe(el);
        // Seed initial size
        setContainerSize({ width: el.offsetWidth, height: el.offsetHeight });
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

    const scale = containerSize.width > 0 ? containerSize.width / PREVIEW_CONTENT_WIDTH : 1;
    // Compute the iframe's intrinsic height so that after scaling it exactly fills the container
    const iframeHeight = scale > 0 && containerSize.height > 0
        ? Math.round(containerSize.height / scale)
        : 900;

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
            {/* overflow:hidden clips the 1280px iframe; position:absolute removes it from flow */}
            <div ref={containerRef} style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
                <iframe
                    ref={iframeRef}
                    srcDoc={htmlSrcDoc}
                    title="Portfolio Preview"
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: `${PREVIEW_CONTENT_WIDTH}px`,
                        height: `${iframeHeight}px`,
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
